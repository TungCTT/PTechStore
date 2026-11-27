import json
import math
from pathlib import Path
import re
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from sklearn.metrics import f1_score
import torch
import torch.nn as nn

from data_utils import (
    FAST_PATH_LABELS,
    LABEL_TO_IDX,
    VI_STOPWORDS,
    Vocabulary,
    normalize_text,
    tokenize_words,
)

REFUND_REASON_CUE_RE = re.compile(
    r"\b(vì|do|bị lỗi|lỗi|hỏng|hư|sọc|vỡ|bể|móp|sai|nhầm|không lên|chập|nóng|treo)\b",
    re.IGNORECASE,
)


def fit_temperature(
    val_logits: torch.Tensor,
    val_targets: torch.Tensor,
    max_iter: int = 80,
) -> float:
    """
    Hieu chuan xac suat dau ra Sigmoid tren tap validation bang Temperature Scaling.
    """
    log_temp = nn.Parameter(torch.zeros(1))
    optimizer = torch.optim.LBFGS([log_temp], lr=0.05, max_iter=max_iter)
    bce = nn.BCEWithLogitsLoss()

    def _closure() -> torch.Tensor:
        optimizer.zero_grad()
        temp = torch.exp(log_temp).clamp(min=0.2, max=5.0)
        loss = bce(val_logits / temp, val_targets)
        loss.backward()
        return loss

    optimizer.step(_closure)
    calibrated_temp = float(torch.exp(log_temp).clamp(min=0.2, max=5.0).item())
    return calibrated_temp


def _l2_normalize_np(arr: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms = np.maximum(norms, 1e-12)
    return arr / norms


def compute_centroids_and_thresholds(
    train_embs: np.ndarray,
    train_targets: np.ndarray,
    val_embs: np.ndarray,
    val_targets: np.ndarray,
    percentile: float = 95.0,
) -> Tuple[Dict[str, List[float]], Dict[str, float]]:
    """
    Tinh tam cum (L2-normalized centroid) cua tung lop tren tap train
    va nguong khoang cach cosine an toan (percentile tren tap val).
    """
    train_norm = _l2_normalize_np(train_embs)
    val_norm = _l2_normalize_np(val_embs)

    centroids: Dict[str, List[float]] = {}
    thresholds: Dict[str, float] = {}

    for idx, label in enumerate(FAST_PATH_LABELS):
        pos_train = train_norm[train_targets[:, idx] > 0.5]
        if len(pos_train) == 0:
            continue
        centroid = pos_train.mean(axis=0)
        centroid_norm = centroid / max(float(np.linalg.norm(centroid)), 1e-12)
        centroids[label] = [float(x) for x in centroid_norm.tolist()]

        pos_val = val_norm[val_targets[:, idx] > 0.5]
        ref_vecs = pos_val if len(pos_val) >= 5 else pos_train
        dists = 1.0 - np.dot(ref_vecs, centroid_norm)
        thresh = float(np.percentile(dists, percentile))
        # Cong them bien an toan nho de tranh false reject tren cau dung chuan
        thresholds[label] = min(0.95, max(0.08, thresh * 1.15))

    return centroids, thresholds


def _sigmoid_list(logits: List[float], temp: float) -> List[float]:
    t = max(temp, 1e-3)
    probs: List[float] = []
    for x in logits:
        z = x / t
        if z >= 0:
            probs.append(1.0 / (1.0 + math.exp(-z)))
        else:
            ez = math.exp(z)
            probs.append(ez / (1.0 + ez))
    return probs


def _cosine_distance_list(vec_a: List[float], vec_b: List[float]) -> float:
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    na = math.sqrt(sum(a * a for a in vec_a))
    nb = math.sqrt(sum(b * b for b in vec_b))
    if na == 0.0 or nb == 0.0:
        return 1.0
    return 1.0 - (dot / (na * nb))


class OnnxBenchRunner:
    def __init__(self, artifact_dir: Path) -> None:
        import onnxruntime as ort

        self.artifact_dir = artifact_dir
        with (artifact_dir / "metadata.json").open("r", encoding="utf-8") as f:
            self.meta = json.load(f)

        self.model_type = self.meta["model_type"]
        self.labels = self.meta["labels"]
        self.temperature = float(self.meta["temperature"])
        self.max_len = int(self.meta["max_len"])
        self.centroids: Dict[str, List[float]] = self.meta.get("centroids") or {}
        self.centroid_thresholds: Dict[str, float] = {
            k: float(v) for k, v in (self.meta.get("centroid_thresholds") or {}).items()
        }

        self.vocab: Optional[Vocabulary] = None
        self.tokenizer: Any = None
        if self.model_type in ("textcnn", "bilstm"):
            self.vocab = Vocabulary.load(artifact_dir / "vocab.json")
        else:
            from transformers import AutoTokenizer
            self.tokenizer = AutoTokenizer.from_pretrained(str(artifact_dir / "tokenizer"))

        sess_opts = ort.SessionOptions()
        sess_opts.intra_op_num_threads = 2
        sess_opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(
            str(artifact_dir / "model.onnx"),
            sess_options=sess_opts,
            providers=["CPUExecutionProvider"],
        )

    def predict_one(
        self,
        text: str,
        max_words: int = 18,
        max_chars: int = 110,
        short_chitchat_max_words: int = 7,
        conf_threshold: float = 0.85,
        second_class_max: float = 0.40,
        max_oov_ratio: float = 0.25,
        use_centroid_ood: bool = True,
    ) -> Tuple[bool, str, float]:
        """
        Tra ve (accepted_fast_path, raw_top_label, latency_ms).
        Mo phong chinh xac toan bo guardrail nhu production `LocalIntentRouter`.
        """
        t0 = time.perf_counter()
        msg = (text or "").strip()
        tokens = tokenize_words(msg)
        word_count = len(tokens)

        if self.model_type in ("textcnn", "bilstm") and self.vocab is not None:
            ids = self.vocab.encode(msg, max_len=self.max_len)
            input_ids = np.array([ids], dtype=np.int64)
            outputs = self.session.run(None, {"input_ids": input_ids})
        else:
            seg = normalize_text(msg)
            try:
                from pyvi import ViTokenizer
                seg = ViTokenizer.tokenize(seg)
            except ImportError:
                pass
            enc = self.tokenizer(
                seg,
                padding="max_length",
                truncation=True,
                max_length=self.max_len,
                return_tensors="np",
            )
            outputs = self.session.run(
                None,
                {
                    "input_ids": enc["input_ids"].astype(np.int64),
                    "attention_mask": enc["attention_mask"].astype(np.int64),
                },
            )

        logits = outputs[0][0].tolist()
        emb = outputs[1][0].tolist() if len(outputs) > 1 else []
        probs = _sigmoid_list(logits, self.temperature)
        best_idx = max(range(len(probs)), key=lambda i: probs[i])
        pred_label = self.labels[best_idx]
        max_prob = probs[best_idx]

        # Ap dung day du cac OOD gate
        accepted = True
        if word_count > max_words or len(msg) > max_chars:
            accepted = False
        elif self.model_type in ("textcnn", "bilstm") and self.vocab is not None:
            content_tokens = [
                tok for tok in tokens
                if tok not in VI_STOPWORDS and not tok.isdigit() and tok != "__order_code__"
            ]
            if content_tokens:
                oov_count = sum(1 for tok in content_tokens if tok not in self.vocab.token_to_id)
                if (oov_count / len(content_tokens)) > max_oov_ratio or (len(content_tokens) >= 2 and oov_count >= 2):
                    accepted = False

        if accepted and max_prob < conf_threshold:
            accepted = False
        if accepted and sum(1 for p in probs if p > second_class_max) >= 2:
            accepted = False
        if accepted and use_centroid_ood and pred_label in self.centroids and emb:
            dist = _cosine_distance_list(emb, self.centroids[pred_label])
            max_dist = self.centroid_thresholds.get(pred_label)
            if max_dist is not None and dist > max_dist:
                accepted = False
        if accepted and pred_label == "short_chitchat" and word_count > short_chitchat_max_words:
            accepted = False
        if accepted and pred_label == "refund_request" and REFUND_REASON_CUE_RE.search(msg):
            accepted = False

        latency_ms = (time.perf_counter() - t0) * 1000.0
        return accepted, pred_label, latency_ms


def benchmark_onnx_model(
    artifact_dir: Path,
    test_clean: List[Dict[str, Any]],
    test_noisy: List[Dict[str, Any]],
    test_ood_hard: List[Dict[str, Any]],
) -> Dict[str, Any]:
    runner = OnnxBenchRunner(artifact_dir)

    # Warmup
    for row in test_clean[:5]:
        runner.predict_one(row["text"])

    latencies: List[float] = []

    def _eval_in_domain(rows: List[Dict[str, Any]]) -> Tuple[float, float, int, int]:
        y_true: List[int] = []
        y_pred: List[int] = []
        fp_total = 0
        fp_correct = 0

        for row in rows:
            accepted, pred_label, lat = runner.predict_one(row["text"])
            latencies.append(lat)
            y_true.append(LABEL_TO_IDX[row["label"]])
            y_pred.append(LABEL_TO_IDX[pred_label])
            if accepted:
                fp_total += 1
                if pred_label == row["label"]:
                    fp_correct += 1

        macro_f1 = float(f1_score(y_true, y_pred, average="macro"))
        coverage = fp_total / max(len(rows), 1)
        return macro_f1, coverage, fp_correct, fp_total

    f1_clean, cov_clean, clean_ok, clean_acc = _eval_in_domain(test_clean)
    f1_noisy, cov_noisy, noisy_ok, noisy_acc = _eval_in_domain(test_noisy)

    ood_false_accepts = 0
    for row in test_ood_hard:
        accepted, _, lat = runner.predict_one(row["text"])
        latencies.append(lat)
        if accepted:
            ood_false_accepts += 1

    total_accepted = clean_acc + noisy_acc + ood_false_accepts
    total_correct_fp = clean_ok + noisy_ok
    fast_path_precision = total_correct_fp / max(total_accepted, 1) if total_accepted > 0 else 1.0
    ood_far = ood_false_accepts / max(len(test_ood_hard), 1)

    onnx_size_mb = (artifact_dir / "model.onnx").stat().st_size / (1024 * 1024)
    p50_ms = float(np.percentile(latencies, 50)) if latencies else 0.0
    p95_ms = float(np.percentile(latencies, 95)) if latencies else 0.0

    return {
        "model_type": runner.model_type,
        "in_domain_macro_f1_clean": round(f1_clean, 4),
        "in_domain_macro_f1_noisy": round(f1_noisy, 4),
        "fast_path_precision": round(fast_path_precision, 4),
        "ood_false_acceptance_rate": round(ood_far, 4),
        "fast_path_coverage_clean": round(cov_clean, 4),
        "fast_path_coverage_noisy": round(cov_noisy, 4),
        "latency_p50_ms": round(p50_ms, 2),
        "latency_p95_ms": round(p95_ms, 2),
        "model_size_mb": round(onnx_size_mb, 2),
    }
