import logging
from pathlib import Path
from typing import Any, Dict, List

from app.clients.es_client import es_client
from app.clients.gemini_client import gemini_client

logger = logging.getLogger(__name__)

POLICY_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "policies"


def chunk_markdown_by_section(markdown_text: str, source_name: str) -> List[Dict[str, Any]]:
    chunks: List[Dict[str, Any]] = []
    sections = markdown_text.split("\n## ")
    for idx, sec in enumerate(sections):
        sec_clean = sec.strip()
        if not sec_clean:
            continue
        lines = sec_clean.splitlines()
        title = lines[0].lstrip("# ").strip()
        content = "\n".join(lines[1:]).strip() if len(lines) > 1 else sec_clean
        chunks.append(
            {
                "chunk_id": f"{source_name}_sec_{idx}",
                "title": title,
                "content": f"## {title}\n{content}",
            }
        )
    return chunks


async def sync_policies() -> int:
    if not POLICY_DIR.exists():
        logger.warning("Policy directory %s does not exist.", POLICY_DIR)
        return 0

    all_chunks: List[Dict[str, Any]] = []
    for md_file in POLICY_DIR.glob("*.md"):
        text = md_file.read_text(encoding="utf-8")
        file_chunks = chunk_markdown_by_section(text, md_file.stem)
        for chunk in file_chunks:
            embed_input = f"{chunk['title']}\n{chunk['content']}"
            vector = await gemini_client.embed_text(embed_input, task_type="RETRIEVAL_DOCUMENT")
            if vector:
                chunk["embedding_vector"] = vector
            all_chunks.append(chunk)

    indexed = await es_client.upsert_policies(all_chunks)
    logger.info("Synced %d policy chunks into Hybrid Store.", indexed)
    return indexed
