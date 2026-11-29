from dataclasses import dataclass, field
import json
import logging
import math
from pathlib import Path
import re
import time
from typing import Any, Dict, List, Optional, Set, Tuple

from app.config import get_settings

logger = logging.getLogger(__name__)

FAST_PATH_LABELS: List[str] = [
    "short_chitchat",
    "refund_request",
    "promotion_info",
    "member_tier_info",
    "shop_policy",
]

REFUND_REASON_CUE_RE = re.compile(
    r"\b(vì|do|bị lỗi|lỗi|hỏng|hư|sọc|vỡ|bể|móp|sai|nhầm|không lên|chập|nóng|treo)\b",
    re.IGNORECASE,
)

_VI_STOPWORDS: Set[str] = {
    "là", "và", "của", "cho", "với", "tôi", "mình", "bạn", "shop", "ad", "admin",
    "ơi", "nhé", "nha", "ạ", "với", "có", "không", "ko", "k", "được", "dc", "đc",
    "này", "đó", "kia", "gì", "nào", "thế", "sao", "vậy", "thì", "mà", "ở", "tại",
    "về", "đến", "từ", "trong", "ngoài", "trên", "dưới", "các", "những", "một", "hai",
    "em", "anh", "chị", "cửa", "hàng", "ptech", "ptechstore", "hỏi", "xem", "biết",
    "giúp", "cần", "muốn", "xin", "làm", "để", "hay", "hoặc", "rồi", "đang", "đã",
    "sẽ", "vui", "lòng", "giùm", "với", "nhỉ", "chưa", "bên", "lại",
}

_PUNCT_SPACE_RE = re.compile(r"[^\w\s+]", re.UNICODE)
_MULTI_SPACE_RE = re.compile(r"\s+")
_ORDER_CODE_RE = re.compile(r"\bORD-\d{8}-\d+\b", re.IGNORECASE)


def normalize_text(text: str) -> str:
    cleaned = (text or "").strip().lower()
    cleaned = _ORDER_CODE_RE.sub(" __order_code__ ", cleaned)
    cleaned = _PUNCT_SPACE_RE.sub(" ", cleaned)
    cleaned = _MULTI_SPACE_RE.sub(" ", cleaned).strip()
    return cleaned


def tokenize_words(text: str) -> List[str]:
    norm = normalize_text(text)
    if not norm:
        return []
    return norm.split()


def _sigmoid(x: float) -> float:
    if x >= 0:
        z = math.exp(-x)
        return 1.0 / (1.0 + z)
    z = math.exp(x)
    return z / (1.0 + z)


@dataclass
class LocalRouteDecision:
    accepted: bool
    intent: Optional[str] = None
    confidence: float = 0.0
    scores: Dict[str, float] = field(default_factory=dict)
    oov_ratio: float = 0.0
    centroid_distance: Optional[float] = None
    fallback_reason: Optional[str] = None
    model_type: str = ""
    latency_ms: float = 0.0

    def to_trace(self) -> Dict[str, Any]:
        return {
            "accepted": self.accepted,
            "intent": self.intent,
            "confidence": round(self.confidence, 4),
            "scores": {k: round(v, 4) for k, v in self.scores.items()},
            "oov_ratio": round(self.oov_ratio, 4),
            "centroid_distance": round(self.centroid_distance, 4) if self.centroid_distance is not None else None,
            "fallback_reason": self.fallback_reason,
            "model_type": self.model_type,
            "latency_ms": round(self.latency_ms, 2),
        }


class LocalIntentRouter:
    """
    Bộ định tuyến Intent nhẹ bằng Deep Learning (ONNX Runtime) kèm cơ chế
    Open-Set / Out-of-Distribution (OOD) Rejection:
    - Nếu câu quá dài, chứa nhiều từ chưa từng train (OOV), confidence thấp,
      đa ý định, hoặc lệch khỏi centroid lớp đã học -> từ chối đoán và trả về
      `accepted=False` để đẩy sang Gemini LLM Router.
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self._loaded: bool = False
        self._load_error: Optional[str] = None
        self._session: Any = None
        self._np: Any = None
        self._tokenizer: Any = None
        self._vocab: Dict[str, int] = {}
        self._metadata: Dict[str, Any] = {}
        self._labels: List[str] = list(FAST_PATH_LABELS)
        self._temperature: float = 1.0
        self._max_len: int = 32
        self._centroids: Dict[str, List[float]] = {}
        self._centroid_thresholds: Dict[str, float] = {}
        self._model_type: str = ""

    @property
    def is_ready(self) -> bool:
        return self._loaded and self._session is not None

    def _resolve_artifact_dir(self) -> Path:
        base = Path(self.settings.LOCAL_INTENT_MODEL_DIR)
        if not base.is_absolute():
            rag_root = Path(__file__).resolve().parents[2]
            base = rag_root / base
        model_type = (self.settings.LOCAL_INTENT_MODEL_TYPE or "bilstm").strip().lower()
        return base / model_type

    def load(self) -> bool:
        self._loaded = False
        self._session = None
        self._load_error = None
        self._model_type = (self.settings.LOCAL_INTENT_MODEL_TYPE or "bilstm").strip().lower()

        if not self.settings.LOCAL_INTENT_ROUTER_ENABLED:
            self._load_error = "disabled_by_config"
            return False

        artifact_dir = self._resolve_artifact_dir()
        onnx_path = artifact_dir / "model.onnx"
        meta_path = artifact_dir / "metadata.json"

        if not onnx_path.exists() or not meta_path.exists():
            self._load_error = f"artifact_not_found:{artifact_dir}"
            logger.info("Local intent router artifacts not found at %s (LLM fallback will handle all queries).", artifact_dir)
            return False

        try:
            import numpy as np  # type: ignore
            import onnxruntime as ort  # type: ignore
        except ImportError as exc:
            self._load_error = f"missing_runtime_dependency:{exc}"
            logger.info("Local intent router runtime dependency missing (%s); falling back to LLM router.", exc)
            return False

        try:
            with meta_path.open("r", encoding="utf-8") as f:
                self._metadata = json.load(f)

            self._labels = list(self._metadata.get("labels") or FAST_PATH_LABELS)
            self._temperature = float(self._metadata.get("temperature") or 1.0)
            self._max_len = int(self._metadata.get("max_len") or 32)
            self._centroids = self._metadata.get("centroids") or {}
            self._centroid_thresholds = {
                k: float(v) for k, v in (self._metadata.get("centroid_thresholds") or {}).items()
            }
            self._model_type = str(self._metadata.get("model_type") or self._model_type).lower()

            if self._model_type in ("textcnn", "bilstm"):
                vocab_path = artifact_dir / "vocab.json"
                if not vocab_path.exists():
                    self._load_error = "vocab_not_found"
                    return False
                with vocab_path.open("r", encoding="utf-8") as f:
                    self._vocab = json.load(f)
            elif self._model_type == "phobert":
                tok_dir = artifact_dir / "tokenizer"
                if not tok_dir.exists():
                    self._load_error = "tokenizer_not_found"
                    return False
                try:
                    from transformers import AutoTokenizer  # type: ignore
                except ImportError as exc:
                    self._load_error = f"missing_transformers:{exc}"
                    logger.warning("PhoBERT selected but transformers not installed (%s).", exc)
                    return False
                self._tokenizer = AutoTokenizer.from_pretrained(str(tok_dir), local_files_only=True)
            else:
                self._load_error = f"unsupported_model_type:{self._model_type}"
                return False

            sess_opts = ort.SessionOptions()
            sess_opts.intra_op_num_threads = 2
            sess_opts.inter_op_num_threads = 1
            self._session = ort.InferenceSession(
                str(onnx_path),
                sess_options=sess_opts,
                providers=["CPUExecutionProvider"],
            )
            self._np = np
            self._loaded = True
            logger.info("Loaded LocalIntentRouter (%s) from %s.", self._model_type, artifact_dir)
            return True
        except Exception as exc:
            self._load_error = f"load_failed:{exc}"
            logger.warning("Failed to load LocalIntentRouter: %s", exc)
            return False

    def _compute_word_oov(self, tokens: List[str]) -> Tuple[float, int, int]:
        if not tokens or not self._vocab:
            return 0.0, 0, 0
        content_tokens = [
            tok for tok in tokens
            if tok not in _VI_STOPWORDS and not tok.isdigit() and tok != "__order_code__"
        ]
        if not content_tokens:
            return 0.0, 0, 0
        oov_count = sum(1 for tok in content_tokens if tok not in self._vocab)
        return oov_count / len(content_tokens), oov_count, len(content_tokens)

    def _run_onnx(self, user_message: str, tokens: List[str]) -> Tuple[List[float], List[float]]:
        np = self._np
        if self._model_type in ("textcnn", "bilstm"):
            unk_idx = self._vocab.get("<UNK>", 1)
            pad_idx = self._vocab.get("<PAD>", 0)
            ids = [self._vocab.get(tok, unk_idx) for tok in tokens[: self._max_len]]
            if not ids:
                ids = [unk_idx]
            if len(ids) < self._max_len:
                ids = ids + [pad_idx] * (self._max_len - len(ids))
            input_ids = np.array([ids], dtype=np.int64)
            outputs = self._session.run(None, {"input_ids": input_ids})
        else:
            text_for_tok = normalize_text(user_message)
            try:
                from pyvi import ViTokenizer  # type: ignore
                text_for_tok = ViTokenizer.tokenize(text_for_tok)
            except ImportError:
                pass
            encoded = self._tokenizer(
                text_for_tok,
                padding="max_length",
                truncation=True,
                max_length=self._max_len,
            )
            inputs = {
                "input_ids": np.array([encoded["input_ids"]], dtype=np.int64),
                "attention_mask": np.array([encoded["attention_mask"]], dtype=np.int64),
            }
            outputs = self._session.run(None, inputs)

        logits = outputs[0][0].tolist()
        embedding = outputs[1][0].tolist() if len(outputs) > 1 else []
        return logits, embedding

    @staticmethod
    def _cosine_distance(vec_a: List[float], vec_b: List[float]) -> Optional[float]:
        if not vec_a or not vec_b or len(vec_a) != len(vec_b):
            return None
        dot = sum(a * b for a, b in zip(vec_a, vec_b))
        norm_a = math.sqrt(sum(a * a for a in vec_a))
        norm_b = math.sqrt(sum(b * b for b in vec_b))
        if norm_a == 0.0 or norm_b == 0.0:
            return None
        return 1.0 - (dot / (norm_a * norm_b))

    def route(self, user_message: str) -> LocalRouteDecision:
        t0 = time.perf_counter()
        msg = (user_message or "").strip()

        if not self.settings.LOCAL_INTENT_ROUTER_ENABLED:
            return LocalRouteDecision(
                accepted=False,
                fallback_reason="router_disabled",
                model_type=self._model_type,
            )

        if not msg:
            return LocalRouteDecision(
                accepted=False,
                fallback_reason="empty_message",
                model_type=self._model_type,
            )

        if not self.is_ready:
            return LocalRouteDecision(
                accepted=False,
                fallback_reason=self._load_error or "local_model_not_ready",
                model_type=self._model_type,
            )

        tokens = tokenize_words(msg)
        word_count = len(tokens)

        # Gate 1: Câu quá dài -> đẩy sang LLM
        if word_count > self.settings.LOCAL_INTENT_MAX_WORDS or len(msg) > self.settings.LOCAL_INTENT_MAX_CHARS:
            return LocalRouteDecision(
                accepted=False,
                fallback_reason="message_too_long",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        # Gate 2: Phát hiện từ lạ chưa từng train (OOV / <UNK>)
        oov_ratio = 0.0
        if self._model_type in ("textcnn", "bilstm"):
            oov_ratio, oov_count, content_len = self._compute_word_oov(tokens)
            if (
                oov_ratio > self.settings.LOCAL_INTENT_MAX_OOV_RATIO
                or oov_count >= 3
                or (content_len <= 4 and oov_count >= 2)
            ):
                return LocalRouteDecision(
                    accepted=False,
                    oov_ratio=oov_ratio,
                    fallback_reason="oov_content_unseen",
                    model_type=self._model_type,
                    latency_ms=(time.perf_counter() - t0) * 1000.0,
                )

        try:
            logits, embedding = self._run_onnx(msg, tokens)
        except Exception as exc:
            logger.warning("LocalIntentRouter inference error: %s", exc)
            return LocalRouteDecision(
                accepted=False,
                oov_ratio=oov_ratio,
                fallback_reason=f"inference_error:{exc}",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        temp = max(self._temperature, 1e-3)
        probs = [_sigmoid(float(logit) / temp) for logit in logits]
        scores = {label: prob for label, prob in zip(self._labels, probs)}

        best_idx = max(range(len(probs)), key=lambda i: probs[i])
        pred_label = self._labels[best_idx]
        max_prob = probs[best_idx]

        # Gate 3: Ngưỡng confidence thấp (OOD / chưa được train)
        if max_prob < self.settings.LOCAL_INTENT_CONFIDENCE_THRESHOLD:
            return LocalRouteDecision(
                accepted=False,
                intent=pred_label,
                confidence=max_prob,
                scores=scores,
                oov_ratio=oov_ratio,
                fallback_reason="low_confidence_ood",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        # Gate 4: Đa ý định / mơ hồ (>= 2 lớp vượt ngưỡng phụ)
        active_heads = sum(1 for p in probs if p > self.settings.LOCAL_INTENT_SECOND_CLASS_MAX)
        if active_heads >= 2:
            return LocalRouteDecision(
                accepted=False,
                intent=pred_label,
                confidence=max_prob,
                scores=scores,
                oov_ratio=oov_ratio,
                fallback_reason="ambiguous_multi_intent",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        # Gate 5: Khoảng cách tới tâm cụm lớp trên không gian vector ẩn
        centroid_dist: Optional[float] = None
        if self.settings.LOCAL_INTENT_USE_CENTROID_OOD and pred_label in self._centroids and embedding:
            centroid_dist = self._cosine_distance(embedding, self._centroids[pred_label])
            max_dist = self._centroid_thresholds.get(pred_label)
            if centroid_dist is not None and max_dist is not None and centroid_dist > max_dist:
                return LocalRouteDecision(
                    accepted=False,
                    intent=pred_label,
                    confidence=max_prob,
                    scores=scores,
                    oov_ratio=oov_ratio,
                    centroid_distance=centroid_dist,
                    fallback_reason="centroid_ood_distance",
                    model_type=self._model_type,
                    latency_ms=(time.perf_counter() - t0) * 1000.0,
                )

        # Gate 6: Kiểm tra an toàn đặc thù từng route
        if pred_label == "short_chitchat" and word_count > self.settings.LOCAL_INTENT_SHORT_CHITCHAT_MAX_WORDS:
            return LocalRouteDecision(
                accepted=False,
                intent=pred_label,
                confidence=max_prob,
                scores=scores,
                oov_ratio=oov_ratio,
                centroid_distance=centroid_dist,
                fallback_reason="chitchat_too_long",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        if pred_label == "refund_request" and REFUND_REASON_CUE_RE.search(msg):
            return LocalRouteDecision(
                accepted=False,
                intent=pred_label,
                confidence=max_prob,
                scores=scores,
                oov_ratio=oov_ratio,
                centroid_distance=centroid_dist,
                fallback_reason="refund_has_reason_slot",
                model_type=self._model_type,
                latency_ms=(time.perf_counter() - t0) * 1000.0,
            )

        return LocalRouteDecision(
            accepted=True,
            intent=pred_label,
            confidence=max_prob,
            scores=scores,
            oov_ratio=oov_ratio,
            centroid_distance=centroid_dist,
            fallback_reason=None,
            model_type=self._model_type,
            latency_ms=(time.perf_counter() - t0) * 1000.0,
        )


local_intent_router = LocalIntentRouter()
