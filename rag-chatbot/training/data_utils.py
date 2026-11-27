from collections import Counter
import json
from pathlib import Path
import re
import unicodedata
from typing import Any, Dict, List, Optional, Sequence, Tuple

FAST_PATH_LABELS: List[str] = [
    "short_chitchat",
    "refund_request",
    "promotion_info",
    "member_tier_info",
    "shop_policy",
]

LABEL_TO_IDX: Dict[str, int] = {label: idx for idx, label in enumerate(FAST_PATH_LABELS)}

VI_STOPWORDS = {
    "là", "và", "của", "cho", "với", "tôi", "mình", "bạn", "shop", "ad", "admin",
    "ơi", "nhé", "nha", "ạ", "có", "không", "ko", "k", "được", "dc", "đc",
    "này", "đó", "kia", "gì", "nào", "thế", "sao", "vậy", "thì", "mà", "ở", "tại",
    "về", "đến", "từ", "trong", "ngoài", "trên", "dưới", "các", "những", "một", "hai",
    "em", "anh", "chị", "cửa", "hàng", "ptech", "ptechstore", "hỏi", "xem", "biết",
    "giúp", "cần", "muốn", "xin", "làm", "để", "hay", "hoặc", "rồi", "đang", "đã",
    "sẽ", "vui", "lòng", "giùm", "nhỉ", "chưa", "bên", "lại",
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


def strip_accents(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def tokenize_words(text: str) -> List[str]:
    norm = normalize_text(text)
    if not norm:
        return []
    return norm.split()


def segment_for_phobert(text: str) -> str:
    norm = normalize_text(text)
    try:
        from pyvi import ViTokenizer  # type: ignore
        return ViTokenizer.tokenize(norm)
    except ImportError:
        return norm


class Vocabulary:
    PAD_TOKEN = "<PAD>"
    UNK_TOKEN = "<UNK>"

    def __init__(self, token_to_id: Optional[Dict[str, int]] = None) -> None:
        self.token_to_id: Dict[str, int] = token_to_id or {
            self.PAD_TOKEN: 0,
            self.UNK_TOKEN: 1,
        }

    def __len__(self) -> int:
        return len(self.token_to_id)

    @classmethod
    def build(
        cls,
        texts: Sequence[str],
        min_freq: int = 1,
        max_size: Optional[int] = None,
    ) -> "Vocabulary":
        counter: Counter = Counter()
        for text in texts:
            counter.update(tokenize_words(text))

        token_to_id: Dict[str, int] = {
            cls.PAD_TOKEN: 0,
            cls.UNK_TOKEN: 1,
        }
        for tok, freq in counter.most_common():
            if freq < min_freq:
                continue
            if tok in token_to_id:
                continue
            if max_size is not None and len(token_to_id) >= max_size:
                break
            token_to_id[tok] = len(token_to_id)
        return cls(token_to_id)

    def encode(self, text: str, max_len: int = 32) -> List[int]:
        unk_idx = self.token_to_id[self.UNK_TOKEN]
        pad_idx = self.token_to_id[self.PAD_TOKEN]
        tokens = tokenize_words(text)[:max_len]
        ids = [self.token_to_id.get(tok, unk_idx) for tok in tokens]
        if not ids:
            ids = [unk_idx]
        if len(ids) < max_len:
            ids.extend([pad_idx] * (max_len - len(ids)))
        return ids

    def oov_stats(self, text: str) -> Tuple[float, int, int]:
        tokens = tokenize_words(text)
        content_tokens = [
            tok for tok in tokens
            if tok not in VI_STOPWORDS and not tok.isdigit() and tok != "__order_code__"
        ]
        if not content_tokens:
            return 0.0, 0, 0
        oov_count = sum(1 for tok in content_tokens if tok not in self.token_to_id)
        return oov_count / len(content_tokens), oov_count, len(content_tokens)

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8") as f:
            json.dump(self.token_to_id, f, ensure_ascii=False, indent=2)

    @classmethod
    def load(cls, path: Path) -> "Vocabulary":
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
        return cls(data)


def encode_multihot_label(label: str) -> List[float]:
    vec = [0.0] * len(FAST_PATH_LABELS)
    if label in LABEL_TO_IDX:
        vec[LABEL_TO_IDX[label]] = 1.0
    return vec


def load_jsonl(path: Path) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def build_torch_datasets():
    import torch
    from torch.utils.data import Dataset

    class WordIntentDataset(Dataset):
        def __init__(self, rows: List[Dict[str, Any]], vocab: Vocabulary, max_len: int = 32) -> None:
            self.rows = rows
            self.vocab = vocab
            self.max_len = max_len

        def __len__(self) -> int:
            return len(self.rows)

        def __getitem__(self, idx: int) -> Dict[str, Any]:
            row = self.rows[idx]
            ids = self.vocab.encode(row["text"], max_len=self.max_len)
            target = encode_multihot_label(row["label"])
            return {
                "input_ids": torch.tensor(ids, dtype=torch.long),
                "targets": torch.tensor(target, dtype=torch.float32),
                "label": row["label"],
                "text": row["text"],
            }

    class PhoBERTIntentDataset(Dataset):
        def __init__(self, rows: List[Dict[str, Any]], tokenizer: Any, max_len: int = 64) -> None:
            self.rows = rows
            self.tokenizer = tokenizer
            self.max_len = max_len

        def __len__(self) -> int:
            return len(self.rows)

        def __getitem__(self, idx: int) -> Dict[str, Any]:
            row = self.rows[idx]
            seg_text = segment_for_phobert(row["text"])
            encoded = self.tokenizer(
                seg_text,
                padding="max_length",
                truncation=True,
                max_length=self.max_len,
                return_tensors="pt",
            )
            target = encode_multihot_label(row["label"])
            return {
                "input_ids": encoded["input_ids"].squeeze(0),
                "attention_mask": encoded["attention_mask"].squeeze(0),
                "targets": torch.tensor(target, dtype=torch.float32),
                "label": row["label"],
                "text": row["text"],
            }

    return WordIntentDataset, PhoBERTIntentDataset
