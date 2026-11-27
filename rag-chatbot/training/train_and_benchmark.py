import argparse
import copy
import inspect
import json
from pathlib import Path
import random
import shutil
import sys
from typing import Any, Dict, List, Tuple

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader

sys.path.insert(0, str(Path(__file__).resolve().parent))

from build_dataset import build_all_datasets  # noqa: E402
from data_utils import (  # noqa: E402
    FAST_PATH_LABELS,
    Vocabulary,
    build_torch_datasets,
    load_jsonl,
)
from models import BiLSTMIntentModel, PhoBERTIntentModel, TextCNNIntentModel  # noqa: E402
from ood_calibration import (  # noqa: E402
    benchmark_onnx_model,
    compute_centroids_and_thresholds,
    fit_temperature,
)


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def _collect_outputs(
    model: nn.Module,
    loader: DataLoader,
    device: torch.device,
    is_phobert: bool,
) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    model.eval()
    all_logits: List[torch.Tensor] = []
    all_embs: List[torch.Tensor] = []
    all_targets: List[torch.Tensor] = []

    with torch.no_grad():
        for batch in loader:
            input_ids = batch["input_ids"].to(device)
            targets = batch["targets"].to(device)
            if is_phobert:
                attention_mask = batch["attention_mask"].to(device)
                logits, embs = model(input_ids, attention_mask)
            else:
                logits, embs = model(input_ids)

            all_logits.append(logits.cpu())
            all_embs.append(embs.cpu())
            all_targets.append(targets.cpu())

    return (
        torch.cat(all_logits, dim=0),
        torch.cat(all_embs, dim=0),
        torch.cat(all_targets, dim=0),
    )


def _train_model(
    model: nn.Module,
    train_loader: DataLoader,
    val_loader: DataLoader,
    device: torch.device,
    epochs: int,
    lr: float,
    is_phobert: bool,
) -> nn.Module:
    criterion = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-2)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(epochs, 1))

    best_val_loss = float("inf")
    best_state = copy.deepcopy(model.state_dict())

    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for batch in train_loader:
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            targets = batch["targets"].to(device)

            if is_phobert:
                attention_mask = batch["attention_mask"].to(device)
                logits, _ = model(input_ids, attention_mask)
            else:
                logits, _ = model(input_ids)

            loss = criterion(logits, targets)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            total_loss += float(loss.item()) * input_ids.size(0)

        scheduler.step()
        train_loss = total_loss / max(len(train_loader.dataset), 1)

        val_logits, _, val_targets = _collect_outputs(model, val_loader, device, is_phobert)
        val_loss = float(criterion(val_logits, val_targets).item())
        print(f"  Epoch {epoch:02d}/{epochs:02d} | train_loss={train_loss:.4f} | val_loss={val_loss:.4f}")

        if val_loss < best_val_loss:
            best_val_loss = val_loss
            best_state = copy.deepcopy(model.state_dict())

    model.load_state_dict(best_state)
    return model


def _export_to_onnx(
    model: nn.Module,
    artifact_dir: Path,
    max_len: int,
    is_phobert: bool,
    quantize_int8: bool = False,
) -> None:
    model.eval()
    model_cpu = model.to(torch.device("cpu"))
    onnx_path = artifact_dir / "model.onnx"

    export_kwargs: Dict[str, Any] = {"opset_version": 17}
    if "dynamo" in inspect.signature(torch.onnx.export).parameters:
        export_kwargs["dynamo"] = False

    if is_phobert:
        dummy_ids = torch.ones((1, max_len), dtype=torch.long)
        dummy_mask = torch.ones((1, max_len), dtype=torch.long)
        torch.onnx.export(
            model_cpu,
            (dummy_ids, dummy_mask),
            str(onnx_path),
            input_names=["input_ids", "attention_mask"],
            output_names=["logits", "sentence_embedding"],
            dynamic_axes={
                "input_ids": {0: "batch_size", 1: "seq_len"},
                "attention_mask": {0: "batch_size", 1: "seq_len"},
                "logits": {0: "batch_size"},
                "sentence_embedding": {0: "batch_size"},
            },
            **export_kwargs,
        )
        if quantize_int8:
            try:
                from onnxruntime.quantization import QuantType, quantize_dynamic

                q_path = artifact_dir / "model.int8.onnx"
                quantize_dynamic(
                    model_input=str(onnx_path),
                    model_output=str(q_path),
                    weight_type=QuantType.QInt8,
                )
                shutil.move(str(q_path), str(onnx_path))
                print("  Quantized PhoBERT ONNX model to INT8.")
            except Exception as exc:
                print(f"  INT8 quantization skipped ({exc}), keeping FP32 ONNX.")
    else:
        dummy_ids = torch.ones((1, max_len), dtype=torch.long)
        torch.onnx.export(
            model_cpu,
            (dummy_ids,),
            str(onnx_path),
            input_names=["input_ids"],
            output_names=["logits", "sentence_embedding"],
            dynamic_axes={
                "input_ids": {0: "batch_size", 1: "seq_len"},
                "logits": {0: "batch_size"},
                "sentence_embedding": {0: "batch_size"},
            },
            **export_kwargs,
        )


def train_and_export_one(
    model_type: str,
    train_rows: List[Dict[str, Any]],
    val_rows: List[Dict[str, Any]],
    output_root: Path,
    args: argparse.Namespace,
    device: torch.device,
) -> Path:
    WordIntentDataset, PhoBERTIntentDataset = build_torch_datasets()
    artifact_dir = output_root / model_type
    artifact_dir.mkdir(parents=True, exist_ok=True)
    is_phobert = model_type == "phobert"

    print(f"\n=== Training model: {model_type.upper()} (device={device}) ===")

    if is_phobert:
        from transformers import AutoTokenizer

        max_len = 64
        tokenizer = AutoTokenizer.from_pretrained("vinai/phobert-base-v2")
        tokenizer.save_pretrained(str(artifact_dir / "tokenizer"))
        train_ds = PhoBERTIntentDataset(train_rows, tokenizer, max_len=max_len)
        val_ds = PhoBERTIntentDataset(val_rows, tokenizer, max_len=max_len)
        model: nn.Module = PhoBERTIntentModel(
            pretrained_name="vinai/phobert-base-v2",
            num_classes=len(FAST_PATH_LABELS),
        ).to(device)
        epochs = args.phobert_epochs
        lr = args.phobert_lr
    else:
        max_len = 32
        vocab = Vocabulary.build([r["text"] for r in train_rows], min_freq=1)
        vocab.save(artifact_dir / "vocab.json")
        train_ds = WordIntentDataset(train_rows, vocab, max_len=max_len)
        val_ds = WordIntentDataset(val_rows, vocab, max_len=max_len)
        if model_type == "textcnn":
            model = TextCNNIntentModel(vocab_size=len(vocab), num_classes=len(FAST_PATH_LABELS)).to(device)
        else:
            model = BiLSTMIntentModel(vocab_size=len(vocab), num_classes=len(FAST_PATH_LABELS)).to(device)
        epochs = args.epochs
        lr = args.lr

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False)

    model = _train_model(model, train_loader, val_loader, device, epochs, lr, is_phobert)

    # Calibrate Temperature Scaling & OOD Centroids
    train_eval_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=False)
    train_logits, train_embs, train_targets = _collect_outputs(model, train_eval_loader, device, is_phobert)
    val_logits, val_embs, val_targets = _collect_outputs(model, val_loader, device, is_phobert)

    temperature = fit_temperature(val_logits, val_targets)
    centroids, centroid_thresholds = compute_centroids_and_thresholds(
        train_embs.numpy(),
        train_targets.numpy(),
        val_embs.numpy(),
        val_targets.numpy(),
        percentile=95.0,
    )
    print(f"  Calibrated temperature={temperature:.3f}, centroids={len(centroids)} classes")

    _export_to_onnx(
        model,
        artifact_dir,
        max_len=max_len,
        is_phobert=is_phobert,
        quantize_int8=args.quantize_phobert if is_phobert else False,
    )

    metadata = {
        "model_type": model_type,
        "labels": FAST_PATH_LABELS,
        "temperature": temperature,
        "max_len": max_len,
        "centroids": centroids,
        "centroid_thresholds": centroid_thresholds,
    }
    with (artifact_dir / "metadata.json").open("w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)

    return artifact_dir


def format_markdown_report(results: List[Dict[str, Any]]) -> str:
    headers = [
        "Model",
        "F1 Clean",
        "F1 Noisy",
        "Fast-Path Precision",
        "OOD FAR (lower=better)",
        "Coverage Clean",
        "Coverage Noisy",
        "Latency p50 (ms)",
        "Latency p95 (ms)",
        "ONNX Size (MB)",
    ]
    lines = [
        "# Benchmark Local DL Intent Router (TextCNN vs BiLSTM vs PhoBERT-base-v2)",
        "",
        "| " + " | ".join(headers) + " |",
        "|" + "|".join(["---"] * len(headers)) + "|",
    ]
    for r in results:
        lines.append(
            "| {model_type} | {in_domain_macro_f1_clean:.4f} | {in_domain_macro_f1_noisy:.4f} | "
            "{fast_path_precision:.4f} | {ood_false_acceptance_rate:.4f} | "
            "{fast_path_coverage_clean:.4f} | {fast_path_coverage_noisy:.4f} | "
            "{latency_p50_ms:.2f} | {latency_p95_ms:.2f} | {model_size_mb:.2f} |".format(**r)
        )
    return "\n".join(lines) + "\n"


def main() -> None:
    rag_root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description="Train & ONNX benchmark TextCNN, BiLSTM, PhoBERT-base-v2.")
    parser.add_argument(
        "--models",
        nargs="+",
        default=["textcnn", "bilstm", "phobert"],
        choices=["textcnn", "bilstm", "phobert"],
    )
    parser.add_argument("--data-dir", type=Path, default=Path(__file__).resolve().parent / "data")
    parser.add_argument("--output-dir", type=Path, default=rag_root / "artifacts" / "intent_router")
    parser.add_argument("--epochs", type=int, default=18)
    parser.add_argument("--phobert-epochs", type=int, default=5)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=1e-3)
    parser.add_argument("--phobert-lr", type=float, default=2e-5)
    parser.add_argument("--device", type=str, default="auto")
    parser.add_argument("--quantize-phobert", action="store_true", default=True)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    set_seed(args.seed)

    if args.device == "auto":
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(args.device)

    if not (args.data_dir / "train.jsonl").exists():
        print("Dataset not found; generating dataset automatically...")
        build_all_datasets(args.data_dir, seed=args.seed)

    train_rows = load_jsonl(args.data_dir / "train.jsonl")
    val_rows = load_jsonl(args.data_dir / "val.jsonl")
    test_clean = load_jsonl(args.data_dir / "test_clean.jsonl")
    test_noisy = load_jsonl(args.data_dir / "test_noisy.jsonl")
    test_ood_hard = load_jsonl(args.data_dir / "test_ood_hard.jsonl")

    benchmark_results: List[Dict[str, Any]] = []
    for m_type in args.models:
        artifact_dir = train_and_export_one(m_type, train_rows, val_rows, args.output_dir, args, device)
        metrics = benchmark_onnx_model(artifact_dir, test_clean, test_noisy, test_ood_hard)
        benchmark_results.append(metrics)

    report_md = format_markdown_report(benchmark_results)
    print("\n" + report_md)

    args.output_dir.mkdir(parents=True, exist_ok=True)
    with (args.output_dir / "benchmark_results.json").open("w", encoding="utf-8") as f:
        json.dump(benchmark_results, f, ensure_ascii=False, indent=2)
    with (args.output_dir / "benchmark_report.md").open("w", encoding="utf-8") as f:
        f.write(report_md)
    print(f"Saved benchmark artifacts and report to: {args.output_dir}")


if __name__ == "__main__":
    main()
