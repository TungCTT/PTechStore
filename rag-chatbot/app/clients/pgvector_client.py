import asyncio
import json
import logging
import math
from typing import Any, Dict, List, Optional, Tuple
import psycopg
from psycopg.rows import dict_row

from app.config import get_settings

logger = logging.getLogger(__name__)


def _cosine_similarity(vec_a: Optional[List[float]], vec_b: Optional[List[float]]) -> float:
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def _format_vector_literal(vec: Optional[List[float]]) -> Optional[str]:
    if not vec:
        return None
    return "[" + ",".join(f"{float(v):.6f}" for v in vec) + "]"


def _doc_to_db_tuple(doc: Dict[str, Any]) -> tuple:
    vec_literal = _format_vector_literal(doc.get("embedding_vector"))
    return (
        doc["product_id"],
        doc["name"],
        doc.get("description") or "",
        doc.get("brand") or "",
        doc.get("category") or "",
        doc.get("category_slug") or "",
        float(doc.get("min_price") or 0),
        float(doc.get("max_price") or 0),
        bool(doc.get("in_stock", True)),
        int(doc.get("total_stock") or 0),
        doc.get("image_url"),
        json.dumps(doc.get("specs_flat") or {}, ensure_ascii=False),
        json.dumps(doc.get("variants") or [], ensure_ascii=False),
        doc.get("embedding_text") or "",
        vec_literal,
    )


_CATEGORY_ALIAS_MAP: List[Tuple[str, Tuple[str, ...]]] = [
    ("tan-nhiet-cpu", ("tản nhiệt cpu", "tan nhiet cpu", "tản nhiệt nước", "aio", "cpu cooler", "cooler")),
    ("tan-nhiet-case", ("tản nhiệt case", "tan nhiet case", "quạt case", "fan case")),
    ("cpu", ("cpu", "vi xử lý", "bộ xử lý", "processor")),
    ("laptop", ("laptop", "laptop gaming", "laptop văn phòng", "máy tính xách tay", "macbook")),
    ("main", ("mainboard", "main", "bo mạch chủ")),
    ("vga", ("vga - card màn hình", "vga", "gpu", "card màn hình", "card đồ họa", "graphics card")),
    ("ram", ("ram", "ram pc", "bộ nhớ ram")),
    ("o-cung-ssd", ("ổ cứng ssd", "o cung ssd", "ssd", "nvme")),
    ("o-cung-hdd", ("ổ cứng hdd", "o cung hdd", "hdd", "ổ cứng cơ")),
    ("case", ("case máy tính", "case may tinh", "vỏ case", "case")),
    ("nguon", ("nguồn máy tính", "nguon may tinh", "nguồn", "psu")),
    ("man-hinh", ("màn hình", "man hinh", "monitor")),
    ("chuot", ("chuột", "chuot", "mouse")),
    ("ban-phim", ("bàn phím", "ban phim", "keyboard")),
    ("tai-nghe", ("tai nghe", "tai nghe gaming", "headset", "headphone")),
]


def _resolve_category_filter(category: str) -> Tuple[Optional[str], List[str]]:
    raw = (category or "").strip().lower()
    if not raw:
        return None, []
    for slug, aliases in _CATEGORY_ALIAS_MAP:
        if raw == slug or raw in aliases:
            return slug, list(aliases)
    for slug, aliases in _CATEGORY_ALIAS_MAP:
        if any(alias in raw for alias in aliases if len(alias) >= 4):
            return slug, list(aliases)
    return None, [raw]


class PgVectorProductStore:
    """
    Quản lý lưu trữ và truy vấn Hybrid Search (SQL Filter + pgvector Cosine Similarity + Keyword Boost)
    trên PostgreSQL (`rag_product_embeddings`).
    Tự động fallback sang In-Memory Store nếu PostgreSQL hoặc extension `vector` chưa sẵn sàng.
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self.dsn = self.settings.POSTGRES_DSN
        self.table = self.settings.PG_PRODUCT_TABLE
        self.dim = self.settings.EMBEDDING_DIMENSION
        self._memory_products: Dict[str, Dict[str, Any]] = {}
        self._pg_ready: Optional[bool] = None
        self._has_product_table: bool = False

    def _sync_ensure_table(self) -> bool:
        with psycopg.connect(self.dsn, autocommit=True, connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
                cur.execute(
                    f"""
                    CREATE TABLE IF NOT EXISTS {self.table} (
                        product_id VARCHAR(64) PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        description TEXT,
                        brand VARCHAR(100),
                        category VARCHAR(100),
                        category_slug VARCHAR(100),
                        min_price NUMERIC(15, 2) DEFAULT 0,
                        max_price NUMERIC(15, 2) DEFAULT 0,
                        in_stock BOOLEAN DEFAULT TRUE,
                        total_stock INTEGER DEFAULT 0,
                        image_url VARCHAR(500),
                        specs_flat JSONB DEFAULT '{{}}'::jsonb,
                        variants JSONB DEFAULT '[]'::jsonb,
                        embedding_text TEXT,
                        embedding vector({self.dim}),
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                    """
                )
                cur.execute(
                    f"""
                    CREATE INDEX IF NOT EXISTS idx_{self.table}_hnsw
                    ON {self.table} USING hnsw (embedding vector_cosine_ops);
                    """
                )
                cur.execute("SELECT to_regclass('public.product') IS NOT NULL;")
                row = cur.fetchone()
                self._has_product_table = bool(row and row[0])
        return True

    async def ensure_table(self) -> bool:
        try:
            self._pg_ready = await asyncio.to_thread(self._sync_ensure_table)
            return self._pg_ready
        except Exception as exc:
            logger.info("pgvector not available (%s), using in-memory vector store.", exc)
            self._pg_ready = False
            self._has_product_table = False
            return False

    def _sync_count_products(self) -> int:
        with psycopg.connect(self.dsn, connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT COUNT(*) FROM {self.table};")
                row = cur.fetchone()
                return int(row[0]) if row else 0

    async def count_indexed_products(self) -> int:
        if self._pg_ready is None:
            await self.ensure_table()
        if self._pg_ready:
            try:
                return await asyncio.to_thread(self._sync_count_products)
            except Exception as exc:
                logger.warning("Failed to count products in pgvector: %s", exc)
        return len(self._memory_products)

    def _sync_list_vectors(self) -> List[Dict[str, Any]]:
        with psycopg.connect(self.dsn, row_factory=dict_row, connect_timeout=5) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    SELECT product_id, name, brand, category,
                           min_price::float AS min_price, max_price::float AS max_price,
                           in_stock, total_stock, image_url, embedding_text,
                           (embedding IS NOT NULL) AS has_embedding, updated_at
                    FROM {self.table}
                    ORDER BY updated_at DESC;
                    """
                )
                return [dict(r) for r in cur.fetchall()]

    async def list_indexed_vectors(self) -> Dict[str, Dict[str, Any]]:
        if self._pg_ready is None:
            await self.ensure_table()
        if self._pg_ready:
            try:
                rows = await asyncio.to_thread(self._sync_list_vectors)
                result: Dict[str, Dict[str, Any]] = {}
                for r in rows:
                    updated_at = r.get("updated_at")
                    if hasattr(updated_at, "isoformat"):
                        r["updated_at"] = updated_at.isoformat()
                    result[r["product_id"]] = r
                return result
            except Exception as exc:
                logger.warning("Failed to list vectors from pgvector: %s", exc)

        fallback: Dict[str, Dict[str, Any]] = {}
        for pid, doc in self._memory_products.items():
            fallback[pid] = {
                "product_id": pid,
                "name": doc.get("name", ""),
                "brand": doc.get("brand", ""),
                "category": doc.get("category", ""),
                "min_price": float(doc.get("min_price") or 0),
                "max_price": float(doc.get("max_price") or 0),
                "in_stock": bool(doc.get("in_stock", True)),
                "total_stock": int(doc.get("total_stock") or 0),
                "image_url": doc.get("image_url"),
                "embedding_text": doc.get("embedding_text") or "",
                "has_embedding": bool(doc.get("embedding_vector")),
                "updated_at": doc.get("updated_at"),
            }
        return fallback

    def _sync_upsert_products(self, docs: List[Dict[str, Any]]) -> int:
        count = 0
        with psycopg.connect(self.dsn, autocommit=True, connect_timeout=5) as conn:
            with conn.cursor() as cur:
                for doc in docs:
                    cur.execute(
                        f"""
                        INSERT INTO {self.table} (
                            product_id, name, description, brand, category, category_slug,
                            min_price, max_price, in_stock, total_stock, image_url,
                            specs_flat, variants, embedding_text, embedding, updated_at
                        ) VALUES (
                            %s, %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s,
                            %s::jsonb, %s::jsonb, %s, %s::vector, CURRENT_TIMESTAMP
                        )
                        ON CONFLICT (product_id) DO UPDATE SET
                            name = EXCLUDED.name,
                            description = EXCLUDED.description,
                            brand = EXCLUDED.brand,
                            category = EXCLUDED.category,
                            category_slug = EXCLUDED.category_slug,
                            min_price = EXCLUDED.min_price,
                            max_price = EXCLUDED.max_price,
                            in_stock = EXCLUDED.in_stock,
                            total_stock = EXCLUDED.total_stock,
                            image_url = EXCLUDED.image_url,
                            specs_flat = EXCLUDED.specs_flat,
                            variants = EXCLUDED.variants,
                            embedding_text = EXCLUDED.embedding_text,
                            embedding = COALESCE(EXCLUDED.embedding, {self.table}.embedding),
                            updated_at = CURRENT_TIMESTAMP;
                        """,
                        _doc_to_db_tuple(doc),
                    )
                    count += 1
        return count

    async def upsert_products(self, docs: List[Dict[str, Any]]) -> int:
        if not docs:
            return 0
        for doc in docs:
            self._memory_products[doc["product_id"]] = doc

        if not await self.ensure_table():
            return len(docs)

        try:
            return await asyncio.to_thread(self._sync_upsert_products, docs)
        except Exception as exc:
            logger.warning("Failed to upsert products into pgvector (memory store updated): %s", exc)
            return len(docs)

    def _sync_delete_products(self, product_ids: List[str]) -> int:
        with psycopg.connect(self.dsn, autocommit=True, connect_timeout=5) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"DELETE FROM {self.table} WHERE product_id = ANY(%s);",
                    (product_ids,),
                )
                return cur.rowcount or 0

    async def delete_products(self, product_ids: List[str]) -> int:
        clean_ids = [pid.strip() for pid in product_ids if pid and pid.strip()]
        if not clean_ids:
            return 0

        mem_deleted = 0
        for pid in clean_ids:
            if pid in self._memory_products:
                self._memory_products.pop(pid, None)
                mem_deleted += 1

        if not await self.ensure_table():
            return mem_deleted

        try:
            return await asyncio.to_thread(self._sync_delete_products, clean_ids)
        except Exception as exc:
            logger.warning("Failed to delete products from pgvector: %s", exc)
            return mem_deleted

    def _sync_rebuild_all_products(self, docs: List[Dict[str, Any]]) -> int:
        with psycopg.connect(self.dsn, autocommit=False, connect_timeout=10) as conn:
            with conn.transaction():
                with conn.cursor() as cur:
                    cur.execute(f"DELETE FROM {self.table};")
                    for doc in docs:
                        cur.execute(
                            f"""
                            INSERT INTO {self.table} (
                                product_id, name, description, brand, category, category_slug,
                                min_price, max_price, in_stock, total_stock, image_url,
                                specs_flat, variants, embedding_text, embedding, updated_at
                            ) VALUES (
                                %s, %s, %s, %s, %s, %s,
                                %s, %s, %s, %s, %s,
                                %s::jsonb, %s::jsonb, %s, %s::vector, CURRENT_TIMESTAMP
                            );
                            """,
                            _doc_to_db_tuple(doc),
                        )
        return len(docs)

    async def rebuild_all_products(self, docs: List[Dict[str, Any]]) -> int:
        if not await self.ensure_table():
            self._memory_products = {doc["product_id"]: doc for doc in docs}
            return len(docs)

        rebuilt = await asyncio.to_thread(self._sync_rebuild_all_products, docs)
        self._memory_products = {doc["product_id"]: doc for doc in docs}
        return rebuilt

    def _sync_query_products(self, sql: str, full_params: List[Any]) -> List[Dict[str, Any]]:
        with psycopg.connect(self.dsn, row_factory=dict_row, connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute(sql, full_params)
                rows = cur.fetchall()
                return [dict(r) for r in rows]

    async def hybrid_search_products(
        self,
        query_text: Optional[str] = None,
        query_vector: Optional[List[float]] = None,
        brand: Optional[str] = None,
        category: Optional[str] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        only_in_stock: bool = True,
        strict_category: bool = True,
        top_k: int = 4,
    ) -> List[Dict[str, Any]]:
        """
        Truy vấn Hybrid trên PostgreSQL + pgvector:
        - Lọc cứng chính xác bằng mệnh đề WHERE (tồn kho, sản phẩm đang ACTIVE, danh mục, thương hiệu, khoảng giá)
        - Chấm điểm kết hợp: Cosine Similarity (`1 - (embedding <=> query_vec)`) + Keyword ILIKE Boost
        """
        if self._pg_ready is None:
            await self.ensure_table()

        if self._pg_ready:
            try:
                where_clauses = ["1=1"]
                params: List[Any] = []

                if self._has_product_table:
                    where_clauses.append(
                        f"(NOT EXISTS (SELECT 1 FROM product) OR EXISTS (SELECT 1 FROM product p WHERE p.id = {self.table}.product_id AND p.status = 'ACTIVE'))"
                    )
                if only_in_stock:
                    where_clauses.append("in_stock = TRUE")
                if category and strict_category:
                    cat_slug, cat_names = _resolve_category_filter(category)
                    if cat_slug:
                        where_clauses.append("(LOWER(category_slug) = %s OR LOWER(category) = ANY(%s))")
                        params.extend([cat_slug, cat_names])
                    else:
                        cat_like = f"%{category.strip()}%"
                        where_clauses.append("(category ILIKE %s OR category_slug ILIKE %s)")
                        params.extend([cat_like, cat_like])
                if brand:
                    where_clauses.append("LOWER(brand) = LOWER(%s)")
                    params.append(brand.strip())
                if min_price is not None:
                    where_clauses.append("max_price >= %s")
                    params.append(min_price)
                if max_price is not None:
                    where_clauses.append("min_price <= %s")
                    params.append(max_price)

                score_expr_parts = ["1.0"]
                score_params: List[Any] = []

                vec_literal = _format_vector_literal(query_vector)
                if vec_literal:
                    score_expr_parts.append(
                        "CASE WHEN embedding IS NOT NULL THEN (1.0 - (embedding <=> %s::vector)) * 5.0 ELSE 0.0 END"
                    )
                    score_params.append(vec_literal)

                if category:
                    score_expr_parts.append(
                        "CASE WHEN category ILIKE %s OR embedding_text ILIKE %s THEN 2.0 ELSE 0.0 END"
                    )
                    cat_like = f"%{category.strip()}%"
                    score_params.extend([cat_like, cat_like])

                if query_text:
                    tokens = [t.strip() for t in query_text.split() if len(t.strip()) > 2][:6]
                    for tok in tokens:
                        score_expr_parts.append(
                            "CASE WHEN embedding_text ILIKE %s THEN 0.8 ELSE 0.0 END"
                        )
                        score_params.append(f"%{tok}%")

                score_sql = " + ".join(score_expr_parts)
                where_sql = " AND ".join(where_clauses)

                sql = f"""
                    SELECT product_id, name, description, brand, category, category_slug,
                           min_price::float AS min_price, max_price::float AS max_price,
                           in_stock, total_stock, image_url, specs_flat, variants, embedding_text,
                           ({score_sql}) AS hybrid_score
                    FROM {self.table}
                    WHERE {where_sql}
                    ORDER BY hybrid_score DESC, min_price ASC
                    LIMIT %s;
                """
                full_params = score_params + params + [top_k]
                rows = await asyncio.to_thread(self._sync_query_products, sql, full_params)
                return rows
            except Exception as exc:
                logger.warning("pgvector search failed, falling back to memory search: %s", exc)

        return self._memory_search_products(
            query_text=query_text,
            query_vector=query_vector,
            brand=brand,
            category=category,
            min_price=min_price,
            max_price=max_price,
            only_in_stock=only_in_stock,
            strict_category=strict_category,
            top_k=top_k,
        )

    def _memory_search_products(
        self,
        query_text: Optional[str],
        query_vector: Optional[List[float]],
        brand: Optional[str],
        category: Optional[str],
        min_price: Optional[float],
        max_price: Optional[float],
        only_in_stock: bool,
        strict_category: bool = True,
        top_k: int = 4,
    ) -> List[Dict[str, Any]]:
        candidates = list(self._memory_products.values())
        scored: List[tuple[float, Dict[str, Any]]] = []

        q_tokens = set((query_text or "").lower().split())
        cat_lower = (category or "").lower().strip()
        cat_slug, cat_names = _resolve_category_filter(category) if category else (None, [])
        brand_lower = (brand or "").lower().strip()

        for doc in candidates:
            if doc.get("status") == "INACTIVE":
                continue
            if only_in_stock and not doc.get("in_stock", True):
                continue
            if category and strict_category:
                doc_slug = str(doc.get("category_slug") or "").lower().strip()
                doc_cat = str(doc.get("category") or "").lower().strip()
                if cat_slug:
                    if doc_slug != cat_slug and doc_cat not in cat_names:
                        continue
                elif cat_lower not in doc_cat and cat_lower not in doc_slug:
                    continue
            if brand_lower and doc.get("brand", "").lower() != brand_lower:
                continue
            if min_price is not None and doc.get("max_price", 0) < min_price:
                continue
            if max_price is not None and doc.get("min_price", 0) > max_price:
                continue

            score = 1.0
            haystack = (doc.get("embedding_text", "") + " " + doc.get("name", "")).lower()
            if cat_lower and cat_lower in haystack:
                score += 2.5
            for tok in q_tokens:
                if len(tok) > 1 and tok in haystack:
                    score += 1.0
            if query_vector and doc.get("embedding_vector"):
                score += _cosine_similarity(query_vector, doc.get("embedding_vector")) * 5.0

            scored.append((score, doc))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored[:top_k]]


pgvector_store = PgVectorProductStore()
