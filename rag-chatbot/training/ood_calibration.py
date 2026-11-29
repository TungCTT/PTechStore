from collections import Counter
from dataclasses import dataclass
import json
import math
from pathlib import Path
import re
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from sklearn.metrics import confusion_matrix, f1_score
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


@dataclass
class BenchPrediction:
    accepted: bool
    pred_label: str
    max_prob: float
    oov_ratio: float
    centroid_distance: Optional[float]
    reject_reason: Optional[str]
    latency_ms: float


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
    return float(torch.exp(log_temp).clamp(min=0.2, max=5.0).item())


def _l2_normalize_np(arr: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms = np.maximum(norms, 1e-12)
    return arr / norms


def compute_centroids_and_thresholds(
    train_embs: np.ndarray,
    train_targets: np.ndarray,
    val_embs: np.ndarray,
    val_targets: np.ndarray,
    percentile: float = 98.0,
) -> Tuple[Dict[str, List[float]], Dict[str, float]]:
    """
    Tinh tam cum (L2-normalized centroid) cua tung lop tren tap train
    va nguong khoang cach cosine an toan (percentile tren tap val * bien an toan).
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
        thresholds[label] = min(0.95, max(0.25, thresh * 1.45))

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
        conf_threshold: float = 0.80,
        second_class_max: float = 0.40,
        max_oov_ratio: float = 0.35,
        use_centroid_ood: bool = True,
    ) -> BenchPrediction:
        """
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

        oov_ratio = 0.0
        oov_count = 0
        content_len = 0
        if self.model_type in ("textcnn", "bilstm") and self.vocab is not None:
            oov_ratio, oov_count, content_len = self.vocab.oov_stats(msg)

        centroid_dist: Optional[float] = None
        if pred_label in self.centroids and emb:
            centroid_dist = _cosine_distance_list(emb, self.centroids[pred_label])

        reject_reason: Optional[str] = None
        if word_count > max_words or len(msg) > max_chars:
            reject_reason = "message_too_long"
        elif self.model_type in ("textcnn", "bilstm") and self.vocab is not None and (
            oov_ratio > max_oov_ratio or oov_count >= 3 or (content_len <= 4 and oov_count >= 2)
        ):
            reject_reason = "oov_content_unseen"
        elif max_prob < conf_threshold:
            reject_reason = "low_confidence_ood"
        elif sum(1 for p in probs if p > second_class_max) >= 2:
            reject_reason = "ambiguous_multi_intent"
        elif (
            use_centroid_ood
            and centroid_dist is not None
            and pred_label in self.centroid_thresholds
            and centroid_dist > self.centroid_thresholds[pred_label]
        ):
            reject_reason = "centroid_ood_distance"
        elif pred_label == "short_chitchat" and word_count > short_chitchat_max_words:
            reject_reason = "chitchat_too_long"
        elif pred_label == "refund_request" and REFUND_REASON_CUE_RE.search(msg):
            reject_reason = "refund_has_reason_slot"

        latency_ms = (time.perf_counter() - t0) * 1000.0
        return BenchPrediction(
            accepted=reject_reason is None,
            pred_label=pred_label,
            max_prob=max_prob,
            oov_ratio=oov_ratio,
            centroid_distance=centroid_dist,
            reject_reason=reject_reason,
            latency_ms=latency_ms,
        )


def benchmark_onnx_model(
    artifact_dir: Path,
    test_clean: List[Dict[str, Any]],
    test_noisy: List[Dict[str, Any]],
    test_ood_hard: List[Dict[str, Any]],
) -> Dict[str, Any]:
    runner = OnnxBenchRunner(artifact_dir)

    for row in test_clean[:5]:
        runner.predict_one(row["text"])

    latencies: List[float] = []
    fast_path_errors: List[Dict[str, Any]] = []
    sample_false_rejects_clean: List[Dict[str, Any]] = []

    def _eval_in_domain(
        rows: List[Dict[str, Any]],
        split_name: str,
        collect_per_class: bool = False,
    ) -> Tuple[float, float, int, int, Dict[str, int], Dict[str, Dict[str, Any]], List[List[int]], List[float]]:
        y_true: List[int] = []
        y_pred: List[int] = []
        probs_list: List[float] = []
        fp_total = 0
        fp_correct = 0
        reject_counts: Counter = Counter()
        per_class_stats: Dict[str, Dict[str, int]] = {
            lbl: {"total": 0, "accepted": 0, "correct_accepted": 0} for lbl in FAST_PATH_LABELS
        }

        for row in rows:
            res = runner.predict_one(row["text"])
            latencies.append(res.latency_ms)
            probs_list.append(round(res.max_prob, 4))
            true_label = row["label"]
            y_true.append(LABEL_TO_IDX[true_label])
            y_pred.append(LABEL_TO_IDX[res.pred_label])
            per_class_stats[true_label]["total"] += 1

            if res.accepted:
                fp_total += 1
                per_class_stats[true_label]["accepted"] += 1
                if res.pred_label == true_label:
                    fp_correct += 1
                    per_class_stats[true_label]["correct_accepted"] += 1
                else:
                    fast_path_errors.append(
                        {
                            "split": split_name,
                            "text": row["text"],
                            "true_label": true_label,
                            "pred_label": res.pred_label,
                            "max_prob": round(res.max_prob, 4),
                            "oov_ratio": round(res.oov_ratio, 4),
                            "centroid_distance": round(res.centroid_distance, 4)
                            if res.centroid_distance is not None
                            else None,
                        }
                    )
            else:
                reject_counts[res.reject_reason or "unknown"] += 1
                if split_name == "test_clean" and len(sample_false_rejects_clean) < 15:
                    sample_false_rejects_clean.append(
                        {
                            "text": row["text"],
                            "true_label": true_label,
                            "pred_label": res.pred_label,
                            "max_prob": round(res.max_prob, 4),
                            "oov_ratio": round(res.oov_ratio, 4),
                            "centroid_distance": round(res.centroid_distance, 4)
                            if res.centroid_distance is not None
                            else None,
                            "reject_reason": res.reject_reason,
                        }
                    )

        macro_f1 = float(f1_score(y_true, y_pred, average="macro"))
        coverage = fp_total / max(len(rows), 1)
        cm = confusion_matrix(
            y_true, y_pred, labels=list(range(len(FAST_PATH_LABELS)))
        ).tolist()

        per_class_out: Dict[str, Dict[str, Any]] = {}
        if collect_per_class:
            raw_f1s = f1_score(y_true, y_pred, labels=list(range(len(FAST_PATH_LABELS))), average=None)
            for idx, lbl in enumerate(FAST_PATH_LABELS):
                st = per_class_stats[lbl]
                per_class_out[lbl] = {
                    "total": st["total"],
                    "accepted": st["accepted"],
                    "correct_accepted": st["correct_accepted"],
                    "coverage": round(st["accepted"] / max(st["total"], 1), 4),
                    "raw_f1": round(float(raw_f1s[idx]), 4),
                }

        return macro_f1, coverage, fp_correct, fp_total, dict(reject_counts), per_class_out, cm, probs_list

    f1_clean, cov_clean, clean_ok, clean_acc, rej_clean, per_class_clean, cm_clean, clean_probs = _eval_in_domain(
        test_clean, "test_clean", collect_per_class=True
    )
    f1_noisy, cov_noisy, noisy_ok, noisy_acc, rej_noisy, _, cm_noisy, noisy_probs = _eval_in_domain(
        test_noisy, "test_noisy", collect_per_class=False
    )

    ood_reject_counts: Counter = Counter()
    ood_false_accepts: List[Dict[str, Any]] = []
    ood_probs: List[float] = []
    for row in test_ood_hard:
        res = runner.predict_one(row["text"])
        latencies.append(res.latency_ms)
        ood_probs.append(round(res.max_prob, 4))
        if res.accepted:
            ood_false_accepts.append(
                {
                    "text": row["text"],
                    "pred_label": res.pred_label,
                    "max_prob": round(res.max_prob, 4),
                    "oov_ratio": round(res.oov_ratio, 4),
                    "centroid_distance": round(res.centroid_distance, 4)
                    if res.centroid_distance is not None
                    else None,
                }
            )
        else:
            ood_reject_counts[res.reject_reason or "unknown"] += 1

    total_accepted = clean_acc + noisy_acc + len(ood_false_accepts)
    total_correct_fp = clean_ok + noisy_ok
    fast_path_precision = total_correct_fp / max(total_accepted, 1) if total_accepted > 0 else 1.0
    ood_far = len(ood_false_accepts) / max(len(test_ood_hard), 1)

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
        "diagnostics": {
            "reject_reasons_clean": rej_clean,
            "reject_reasons_noisy": rej_noisy,
            "reject_reasons_ood": dict(ood_reject_counts),
            "per_class_clean": per_class_clean,
            "confusion_matrix_clean": cm_clean,
            "confusion_matrix_noisy": cm_noisy,
            "indomain_clean_probs": clean_probs,
            "indomain_noisy_probs": noisy_probs,
            "ood_probs": ood_probs,
            "ood_false_accepts": ood_false_accepts,
            "fast_path_errors": fast_path_errors,
            "sample_false_rejects_clean": sample_false_rejects_clean,
        },
    }
