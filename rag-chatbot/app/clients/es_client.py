import logging
import math
from typing import Any, Dict, List, Optional
from elasticsearch import AsyncElasticsearch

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


class ElasticsearchHybridClient:
    """
    Quản lý truy vấn Hybrid Search (BM25 + kNN Vector + Metadata Filter) trên Elasticsearch 9.0.
    Có cơ chế In-Memory Hybrid Fallback tự động nếu Elasticsearch container chưa chạy.
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self._es: Optional[AsyncElasticsearch] = None
        self._memory_products: Dict[str, Dict[str, Any]] = {}
        self._memory_policies: List[Dict[str, Any]] = []

    def _get_es(self) -> AsyncElasticsearch:
        if self._es is None:
            self._es = AsyncElasticsearch(hosts=[self.settings.ELASTICSEARCH_URL], request_timeout=5)
        return self._es

    async def is_available(self) -> bool:
        try:
            es = self._get_es()
            return await es.ping()
        except Exception:
            return False

    async def ensure_indices(self) -> bool:
        if not await self.is_available():
            logger.info("Elasticsearch unavailable, using in-memory hybrid store.")
            return False

        es = self._get_es()
        dim = self.settings.EMBEDDING_DIMENSION

        product_mapping = {
            "mappings": {
                "properties": {
                    "product_id": {"type": "keyword"},
                    "name": {"type": "text", "fields": {"keyword": {"type": "keyword"}}},
                    "description": {"type": "text"},
                    "brand": {"type": "keyword"},
                    "brand_lower": {"type": "keyword"},
                    "category": {"type": "text", "fields": {"keyword": {"type": "keyword"}}},
                    "category_slug": {"type": "keyword"},
                    "min_price": {"type": "double"},
                    "max_price": {"type": "double"},
                    "in_stock": {"type": "boolean"},
                    "total_stock": {"type": "integer"},
                    "image_url": {"type": "keyword"},
                    "specs_flat": {"type": "object", "enabled": True},
                    "variants": {"type": "nested"},
                    "embedding_text": {"type": "text"},
                    "embedding_vector": {
                        "type": "dense_vector",
                        "dims": dim,
                        "index": True,
                        "similarity": "cosine",
                    },
                }
            }
        }

        policy_mapping = {
            "mappings": {
                "properties": {
                    "chunk_id": {"type": "keyword"},
                    "title": {"type": "text"},
                    "content": {"type": "text"},
                    "embedding_vector": {
                        "type": "dense_vector",
                        "dims": dim,
                        "index": True,
                        "similarity": "cosine",
                    },
                }
            }
        }

        try:
            if not await es.indices.exists(index=self.settings.ES_PRODUCT_INDEX):
                await es.indices.create(index=self.settings.ES_PRODUCT_INDEX, body=product_mapping)
            if not await es.indices.exists(index=self.settings.ES_POLICY_INDEX):
                await es.indices.create(index=self.settings.ES_POLICY_INDEX, body=policy_mapping)
            return True
        except Exception as exc:
            logger.warning("Failed to create Elasticsearch indices: %s", exc)
            return False

    async def upsert_products(self, docs: List[Dict[str, Any]]) -> int:
        # Luôn lưu vào memory store để đảm bảo tốc độ và fallback
        for doc in docs:
            self._memory_products[doc["product_id"]] = doc

        if not await self.ensure_indices():
            return len(docs)

        es = self._get_es()
        count = 0
        try:
            for doc in docs:
                body = {k: v for k, v in doc.items() if v is not None}
                if not body.get("embedding_vector"):
                    body.pop("embedding_vector", None)
                await es.index(
                    index=self.settings.ES_PRODUCT_INDEX,
                    id=doc["product_id"],
                    document=body,
                )
                count += 1
            await es.indices.refresh(index=self.settings.ES_PRODUCT_INDEX)
        except Exception as exc:
            logger.warning("Error indexing products to ES (memory store updated): %s", exc)
            return len(docs)
        return count

    async def upsert_policies(self, chunks: List[Dict[str, Any]]) -> int:
        self._memory_policies = list(chunks)
        if not await self.ensure_indices():
            return len(chunks)

        es = self._get_es()
        count = 0
        try:
            for chunk in chunks:
                body = {k: v for k, v in chunk.items() if v is not None}
                if not body.get("embedding_vector"):
                    body.pop("embedding_vector", None)
                await es.index(
                    index=self.settings.ES_POLICY_INDEX,
                    id=chunk["chunk_id"],
                    document=body,
                )
                count += 1
            await es.indices.refresh(index=self.settings.ES_POLICY_INDEX)
        except Exception as exc:
            logger.warning("Error indexing policies to ES: %s", exc)
            return len(chunks)
        return count

    async def hybrid_search_products(
        self,
        query_text: Optional[str] = None,
        query_vector: Optional[List[float]] = None,
        brand: Optional[str] = None,
        category: Optional[str] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        only_in_stock: bool = True,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """
        Kết hợp lọc cứng (brand, category, khoảng giá, tồn kho) + BM25 + kNN Vector Search.
        """
        if await self.is_available():
            try:
                es = self._get_es()
                filters: List[Dict[str, Any]] = []
                if only_in_stock:
                    filters.append({"term": {"in_stock": True}})
                if brand:
                    filters.append({"term": {"brand_lower": brand.lower().strip()}})
                if min_price is not None:
                    filters.append({"range": {"max_price": {"gte": min_price}}})
                if max_price is not None:
                    filters.append({"range": {"min_price": {"lte": max_price}}})

                must_queries: List[Dict[str, Any]] = []
                should_queries: List[Dict[str, Any]] = []
                if category:
                    should_queries.append(
                        {"multi_match": {"query": category, "fields": ["category^3", "name^2", "embedding_text"]}}
                    )
                if query_text:
                    should_queries.append(
                        {
                            "multi_match": {
                                "query": query_text,
                                "fields": ["name^3", "brand^2", "category^2", "embedding_text"],
                                "fuzziness": "AUTO",
                            }
                        }
                    )

                bool_query: Dict[str, Any] = {"filter": filters}
                if must_queries:
                    bool_query["must"] = must_queries
                if should_queries:
                    bool_query["should"] = should_queries

                search_body: Dict[str, Any] = {"size": top_k, "query": {"bool": bool_query}}
                if query_vector:
                    search_body["knn"] = {
                        "field": "embedding_vector",
                        "query_vector": query_vector,
                        "k": top_k,
                        "num_candidates": max(20, top_k * 4),
                        "filter": {"bool": {"filter": filters}} if filters else None,
                    }
                    if search_body["knn"]["filter"] is None:
                        del search_body["knn"]["filter"]

                resp = await es.search(index=self.settings.ES_PRODUCT_INDEX, body=search_body)
                hits = resp.get("hits", {}).get("hits", [])
                if hits:
                    return [h["_source"] for h in hits]
            except Exception as exc:
                logger.warning("ES product search error, falling back to memory search: %s", exc)

        return self._memory_search_products(
            query_text=query_text,
            query_vector=query_vector,
            brand=brand,
            category=category,
            min_price=min_price,
            max_price=max_price,
            only_in_stock=only_in_stock,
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
        top_k: int,
    ) -> List[Dict[str, Any]]:
        candidates = list(self._memory_products.values())
        scored: List[tuple[float, Dict[str, Any]]] = []

        q_tokens = set((query_text or "").lower().split())
        cat_lower = (category or "").lower().strip()
        brand_lower = (brand or "").lower().strip()

        for doc in candidates:
            if only_in_stock and not doc.get("in_stock", True):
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
                score += 3.0
            for tok in q_tokens:
                if len(tok) > 1 and tok in haystack:
                    score += 1.5
            if query_vector and doc.get("embedding_vector"):
                score += _cosine_similarity(query_vector, doc.get("embedding_vector")) * 5.0

            scored.append((score, doc))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored[:top_k]]

    async def find_products_by_names_or_ids(self, identifiers: List[str]) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen_ids: set[str] = set()

        all_docs = list(self._memory_products.values())
        for ident in identifiers:
            ident_clean = ident.strip().lower()
            if not ident_clean:
                continue

            # 1. Exact ID match
            if ident.strip() in self._memory_products:
                doc = self._memory_products[ident.strip()]
                if doc["product_id"] not in seen_ids:
                    results.append(doc)
                    seen_ids.add(doc["product_id"])
                continue

            # 2. Substring / token match on product name
            best_doc = None
            best_score = 0
            ident_tokens = [t for t in ident_clean.split() if len(t) > 1]
            for doc in all_docs:
                name_lower = doc.get("name", "").lower()
                if ident_clean in name_lower or name_lower in ident_clean:
                    score = 100
                else:
                    score = sum(10 for t in ident_tokens if t in name_lower)
                if score > best_score:
                    best_score = score
                    best_doc = doc

            if best_doc and best_doc["product_id"] not in seen_ids:
                results.append(best_doc)
                seen_ids.add(best_doc["product_id"])

        return results

    async def search_policies(
        self,
        query_text: str,
        query_vector: Optional[List[float]] = None,
        top_k: int = 3,
    ) -> List[Dict[str, Any]]:
        if await self.is_available():
            try:
                es = self._get_es()
                body: Dict[str, Any] = {
                    "size": top_k,
                    "query": {
                        "multi_match": {
                            "query": query_text,
                            "fields": ["title^2", "content"],
                        }
                    },
                }
                if query_vector:
                    body["knn"] = {
                        "field": "embedding_vector",
                        "query_vector": query_vector,
                        "k": top_k,
                        "num_candidates": 10,
                    }
                resp = await es.search(index=self.settings.ES_POLICY_INDEX, body=body)
                hits = resp.get("hits", {}).get("hits", [])
                if hits:
                    return [h["_source"] for h in hits]
            except Exception as exc:
                logger.warning("ES policy search fallback to memory: %s", exc)

        # Memory search fallback
        q_tokens = set(query_text.lower().split())
        scored: List[tuple[float, Dict[str, Any]]] = []
        for chunk in self._memory_policies:
            text_lower = (chunk.get("title", "") + " " + chunk.get("content", "")).lower()
            score = sum(1.5 for tok in q_tokens if len(tok) > 1 and tok in text_lower)
            if query_vector and chunk.get("embedding_vector"):
                score += _cosine_similarity(query_vector, chunk.get("embedding_vector")) * 5.0
            scored.append((score, chunk))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored[:top_k]]

    async def close(self) -> None:
        if self._es is not None:
            await self._es.close()


es_client = ElasticsearchHybridClient()
