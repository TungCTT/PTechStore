from contextvars import ContextVar
from datetime import datetime, timezone
import json
import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path
import re
from typing import Any, Dict

from app.config import get_settings

request_id_ctx: ContextVar[str] = ContextVar("request_id", default="-")

_ROUTING_LOGGER_NAME = "ptech.routing_events"
_BEARER_RE = re.compile(r"\bBearer\s+[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)
_VN_PHONE_RE = re.compile(r"(?<!\d)(?:\+84|0)(?:[\s.\-]?\d){8,10}(?!\d)")


class _RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id_ctx.get()
        return True


def mask_pii(text: str) -> str:
    if not text:
        return ""
    masked = _BEARER_RE.sub("Bearer ***", text)
    masked = _VN_PHONE_RE.sub("***PHONE***", masked)
    return masked


def _resolve_log_dir(raw_dir: str) -> Path:
    path = Path(raw_dir)
    if not path.is_absolute():
        rag_root = Path(__file__).resolve().parents[1]
        path = rag_root / path
    return path


def _clear_handlers(target_logger: logging.Logger) -> None:
    for h in list(target_logger.handlers):
        target_logger.removeHandler(h)
        try:
            h.close()
        except Exception:
            pass


def setup_logging() -> None:
    settings = get_settings()
    level = getattr(logging, str(settings.LOG_LEVEL or "INFO").upper(), logging.INFO)
    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)-7s | req=%(request_id)s | %(name)s | %(message)s"
    )
    req_filter = _RequestIdFilter()

    root_logger = logging.getLogger()
    root_logger.setLevel(level)
    _clear_handlers(root_logger)

    console_handler = logging.StreamHandler()
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    console_handler.addFilter(req_filter)
    root_logger.addHandler(console_handler)

    log_dir = _resolve_log_dir(settings.LOG_DIR)
    if settings.LOG_TO_FILE or settings.ROUTING_EVENT_LOG_ENABLED:
        log_dir.mkdir(parents=True, exist_ok=True)

    if settings.LOG_TO_FILE:
        app_file_handler = RotatingFileHandler(
            filename=str(log_dir / "rag-chatbot.log"),
            maxBytes=settings.LOG_MAX_BYTES,
            backupCount=settings.LOG_BACKUP_COUNT,
            encoding="utf-8",
        )
        app_file_handler.setLevel(level)
        app_file_handler.setFormatter(formatter)
        app_file_handler.addFilter(req_filter)
        root_logger.addHandler(app_file_handler)

    routing_logger = logging.getLogger(_ROUTING_LOGGER_NAME)
    routing_logger.setLevel(logging.INFO)
    routing_logger.propagate = False
    _clear_handlers(routing_logger)

    if settings.ROUTING_EVENT_LOG_ENABLED:
        event_handler = RotatingFileHandler(
            filename=str(log_dir / "routing_events.jsonl"),
            maxBytes=settings.LOG_MAX_BYTES,
            backupCount=settings.LOG_BACKUP_COUNT,
            encoding="utf-8",
        )
        event_handler.setLevel(logging.INFO)
        event_handler.setFormatter(logging.Formatter("%(message)s"))
        routing_logger.addHandler(event_handler)


def log_routing_event(event: Dict[str, Any]) -> None:
    try:
        routing_logger = logging.getLogger(_ROUTING_LOGGER_NAME)
        if not routing_logger.handlers:
            return
        payload = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "request_id": request_id_ctx.get(),
            **event,
        }
        routing_logger.info(json.dumps(payload, ensure_ascii=False))
    except Exception:
        pass
