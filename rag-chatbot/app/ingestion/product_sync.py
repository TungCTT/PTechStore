import asyncio
import logging
from typing import Any, Dict, List, Optional, Tuple

from app.clients.gemini_client import gemini_client
from app.clients.pgvector_client import pgvector_store
from app.clients.spring_client import spring_client

logger = logging.getLogger(__name__)


SAMPLE_TECH_PRODUCTS: List[Dict[str, Any]] = [
    {
        "id": "demo-laptop-rog-g16",
        "name": "Laptop Gaming ASUS ROG Strix G16 G614JU",
        "description": "Laptop gaming cao cấp chiến mượt game AAA, thiết kế tản nhiệt 3 quạt, màn hình chuẩn màu đồ họa.",
        "status": "ACTIVE",
        "brand": {"id": "b-asus", "name": "ASUS", "slug": "asus"},
        "category": {"id": "c-laptop-gaming", "name": "Laptop Gaming", "slug": "laptop-gaming"},
        "images": [{"url": "https://example.com/images/rog-strix-g16.png"}],
        "specifications": [
            {"groupName": "CPU", "name": "Vi xử lý", "value": "Intel Core i7-13650HX (14 nhân, 20 luồng, tối đa 4.9GHz)"},
            {"groupName": "GPU", "name": "Card đồ họa", "value": "NVIDIA GeForce RTX 4050 6GB GDDR6 (TGP 140W)"},
            {"groupName": "RAM", "name": "Bộ nhớ RAM", "value": "16GB DDR5 4800MHz (2 khe, nâng cấp tối đa 64GB)"},
            {"groupName": "Storage", "name": "Ổ cứng", "value": "512GB SSD NVMe PCIe 4.0"},
            {"groupName": "Display", "name": "Màn hình", "value": "16 inch FHD+ (1920x1200) 165Hz, IPS, 100% sRGB, G-Sync"},
            {"groupName": "Battery", "name": "Pin & Trọng lượng", "value": "90Wh, 2.5 kg"},
        ],
        "variants": [
            {
                "id": "var-rog-g16-gray",
                "sku": "ASUS-ROG-G16-I7-4050-GRY",
                "price": 31990000,
                "discountedPrice": 28990000,
                "stock": 8,
                "imageUrl": "https://example.com/images/rog-strix-g16.png",
                "attributes": [
                    {"name": "Color", "value": "Eclipse Gray"},
                    {"name": "Warranty", "value": "24 tháng chính hãng"},
                ],
            }
        ],
    },
    {
        "id": "demo-laptop-lenovo-loq-15",
        "name": "Laptop Gaming Lenovo LOQ 15IAX9",
        "description": "Laptop gaming quốc dân tầm giá 20 triệu, màn hình 100% sRGB phù hợp cả sinh viên kỹ thuật, lập trình và thiết kế 2D/3D.",
        "status": "ACTIVE",
        "brand": {"id": "b-lenovo", "name": "Lenovo", "slug": "lenovo"},
        "category": {"id": "c-laptop-gaming", "name": "Laptop Gaming", "slug": "laptop-gaming"},
        "images": [{"url": "https://example.com/images/lenovo-loq-15.png"}],
        "specifications": [
            {"groupName": "CPU", "name": "Vi xử lý", "value": "Intel Core i5-12450HX (8 nhân, 12 luồng, tối đa 4.4GHz)"},
            {"groupName": "GPU", "name": "Card đồ họa", "value": "NVIDIA GeForce RTX 3050 6GB GDDR6 (TGP 95W)"},
            {"groupName": "RAM", "name": "Bộ nhớ RAM", "value": "16GB DDR5 4800MHz"},
            {"groupName": "Storage", "name": "Ổ cứng", "value": "512GB SSD NVMe PCIe 4.0"},
            {"groupName": "Display", "name": "Màn hình", "value": "15.6 inch FHD (1920x1080) 144Hz, IPS, 100% sRGB, 300 nits"},
            {"groupName": "Battery", "name": "Pin & Trọng lượng", "value": "60Wh, 2.38 kg"},
        ],
        "variants": [
            {
                "id": "var-loq-15-stormgrey",
                "sku": "LENOVO-LOQ-15-I5-3050",
                "price": 21990000,
                "discountedPrice": 19890000,
                "stock": 14,
                "imageUrl": "https://example.com/images/lenovo-loq-15.png",
                "attributes": [
                    {"name": "Color", "value": "Storm Grey"},
                    {"name": "Warranty", "value": "24 tháng Premium Care"},
                ],
            }
        ],
    },
    {
        "id": "demo-laptop-acer-nitro-v",
        "name": "Laptop Gaming Acer Nitro V 15 ANV15-51",
        "description": "Laptop gaming mỏng nhẹ cấu hình RTX 4050 giá tốt nhất phân khúc, phù hợp chơi eSports, AAA và học CNTT.",
        "status": "ACTIVE",
        "brand": {"id": "b-acer", "name": "Acer", "slug": "acer"},
        "category": {"id": "c-laptop-gaming", "name": "Laptop Gaming", "slug": "laptop-gaming"},
        "images": [{"url": "https://example.com/images/acer-nitro-v15.png"}],
        "specifications": [
            {"groupName": "CPU", "name": "Vi xử lý", "value": "Intel Core i5-13420H (8 nhân, 12 luồng, tối đa 4.6GHz)"},
            {"groupName": "GPU", "name": "Card đồ họa", "value": "NVIDIA GeForce RTX 4050 6GB GDDR6 (TGP 75W)"},
            {"groupName": "RAM", "name": "Bộ nhớ RAM", "value": "16GB DDR5 5200MHz"},
            {"groupName": "Storage", "name": "Ổ cứng", "value": "512GB SSD NVMe PCIe 4.0"},
            {"groupName": "Display", "name": "Màn hình", "value": "15.6 inch FHD (1920x1080) 144Hz, IPS, 45% NTSC"},
            {"groupName": "Battery", "name": "Pin & Trọng lượng", "value": "57Wh, 2.1 kg"},
        ],
        "variants": [
            {
                "id": "var-nitro-v15-black",
                "sku": "ACER-NITRO-V15-I5-4050",
                "price": 24990000,
                "discountedPrice": 22490000,
                "stock": 10,
                "imageUrl": "https://example.com/images/acer-nitro-v15.png",
                "attributes": [
                    {"name": "Color", "value": "Obsidian Black"},
                    {"name": "Warranty", "value": "12 tháng 3S1"},
                ],
            }
        ],
    },
    {
        "id": "demo-vga-asus-rtx4060ti",
        "name": "Card màn hình ASUS Dual GeForce RTX 4060 Ti OC Edition 8GB GDDR6",
        "description": "Linh kiện VGA rời hiệu năng cao cho PC Gaming 1080p/2K, hỗ trợ DLSS 3 Frame Generation, quạt Axial-tech êm ái.",
        "status": "ACTIVE",
        "brand": {"id": "b-asus", "name": "ASUS", "slug": "asus"},
        "category": {"id": "c-vga", "name": "Graphics Card", "slug": "graphics-card"},
        "images": [{"url": "https://example.com/images/asus-dual-rtx4060ti.png"}],
        "specifications": [
            {"groupName": "GPU", "name": "Chip đồ họa", "value": "NVIDIA GeForce RTX 4060 Ti (4352 CUDA Cores)"},
            {"groupName": "Memory", "name": "Bộ nhớ VRAM", "value": "8GB GDDR6 128-bit"},
            {"groupName": "Power", "name": "Nguồn khuyến nghị", "value": "650W (1x 8-pin PCIe)"},
            {"groupName": "Output", "name": "Cổng xuất hình", "value": "1x HDMI 2.1a, 3x DisplayPort 1.4a"},
        ],
        "variants": [
            {
                "id": "var-rtx4060ti-8g-blk",
                "sku": "ASUS-DUAL-RTX4060TI-O8G",
                "price": 11490000,
                "discountedPrice": 10690000,
                "stock": 20,
                "imageUrl": "https://example.com/images/asus-dual-rtx4060ti.png",
                "attributes": [
                    {"name": "Color", "value": "Black"},
                    {"name": "Warranty", "value": "36 tháng chính hãng"},
                ],
            }
        ],
    },
    {
        "id": "demo-ram-corsair-32gb-ddr5",
        "name": "RAM Desktop Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz",
        "description": "Kit RAM PC DDR5 hiệu năng cao hỗ trợ Intel XMP 3.0 & AMD EXPO, tản nhiệt nhôm tích hợp LED RGB iCUE.",
        "status": "ACTIVE",
        "brand": {"id": "b-corsair", "name": "Corsair", "slug": "corsair"},
        "category": {"id": "c-ram", "name": "RAM PC", "slug": "ram-pc"},
        "images": [{"url": "https://example.com/images/corsair-ddr5-32gb.png"}],
        "specifications": [
            {"groupName": "Memory", "name": "Dung lượng & Chuẩn", "value": "32GB (2x16GB) DDR5"},
            {"groupName": "Speed", "name": "Tốc độ Bus & Độ trễ", "value": "6000MHz, CL36"},
            {"groupName": "Compatibility", "name": "Tương thích", "value": "Intel 700 Series & AMD 600 Series Mainboard"},
        ],
        "variants": [
            {
                "id": "var-corsair-ddr5-32g-blk",
                "sku": "CORSAIR-VENG-RGB-32G-6000",
                "price": 3490000,
                "discountedPrice": 3190000,
                "stock": 25,
                "imageUrl": "https://example.com/images/corsair-ddr5-32gb.png",
                "attributes": [
                    {"name": "Color", "value": "Black RGB"},
                    {"name": "Warranty", "value": "36 tháng chính hãng"},
                ],
            }
        ],
    },
]


def normalize_product_to_doc(raw_product: Dict[str, Any]) -> Dict[str, Any]:
    """
    Chuyển đổi ProductResponse từ Spring Boot sang cấu trúc Document đã gom phẳng cho pgvector.
    """
    product_id = str(raw_product.get("id", ""))
    name = raw_product.get("name", "Sản phẩm công nghệ")
    description = raw_product.get("description") or ""

    brand_obj = raw_product.get("brand") or {}
    brand_name = brand_obj.get("name", "Unknown")

    category_obj = raw_product.get("category") or {}
    category_name = category_obj.get("name", "Uncategorized")
    category_slug = category_obj.get("slug", "")

    specs_list = raw_product.get("specifications") or []
    specs_flat: Dict[str, str] = {}
    specs_text_parts: List[str] = []
    for spec in specs_list:
        grp = (spec.get("groupName") or "").strip()
        spec_name = (spec.get("name") or "").strip()
        spec_val = (spec.get("value") or "").strip()
        key = f"{grp} - {spec_name}" if grp and grp.lower() != spec_name.lower() else spec_name
        if key and spec_val:
            specs_flat[key] = spec_val
            specs_text_parts.append(f"{key}: {spec_val}")

    variants_raw = raw_product.get("variants") or []
    variants_clean: List[Dict[str, Any]] = []
    prices: List[float] = []
    total_stock = 0
    primary_image: Optional[str] = None

    images_raw = raw_product.get("images") or []
    if images_raw and isinstance(images_raw[0], dict):
        primary_image = images_raw[0].get("url")

    for var in variants_raw:
        raw_price = float(var.get("price") or 0)
        disc_price = float(var.get("discountedPrice") or raw_price)
        stock = int(var.get("stock") or 0)
        total_stock += max(0, stock)
        if disc_price > 0:
            prices.append(disc_price)
        elif raw_price > 0:
            prices.append(raw_price)

        if not primary_image and var.get("imageUrl"):
            primary_image = var.get("imageUrl")

        attr_dict: Dict[str, str] = {}
        for attr in var.get("attributes") or []:
            a_name = (attr.get("name") or "").strip()
            a_val = (attr.get("value") or "").strip()
            if a_name and a_val:
                attr_dict[a_name] = a_val

        variants_clean.append(
            {
                "variant_id": str(var.get("id", "")),
                "sku": var.get("sku", ""),
                "price": raw_price,
                "discounted_price": disc_price,
                "stock": stock,
                "image_url": var.get("imageUrl"),
                "attributes": attr_dict,
            }
        )

    min_price = min(prices) if prices else 0.0
    max_price = max(prices) if prices else 0.0
    in_stock = total_stock > 0

    embedding_text = (
        f"Sản phẩm: {name}. Thương hiệu: {brand_name}. Danh mục: {category_name}. "
        f"Mô tả: {description}. "
        f"Thông số kỹ thuật: {'; '.join(specs_text_parts)}. "
        f"Giá bán từ {min_price:,.0f} VNĐ đến {max_price:,.0f} VNĐ. "
        f"Tình trạng: {'Còn hàng' if in_stock else 'Hết hàng'}."
    )

    return {
        "product_id": product_id,
        "name": name,
        "description": description,
        "brand": brand_name,
        "category": category_name,
        "category_slug": category_slug,
        "min_price": min_price,
        "max_price": max_price,
        "in_stock": in_stock,
        "total_stock": total_stock,
        "image_url": primary_image,
        "specs_flat": specs_flat,
        "variants": variants_clean,
        "embedding_text": embedding_text,
    }


async def _embed_docs_concurrently(docs: List[Dict[str, Any]], max_concurrency: int = 5) -> None:
    if not docs:
        return
    semaphore = asyncio.Semaphore(max_concurrency)

    async def _embed_one(doc: Dict[str, Any]) -> None:
        async with semaphore:
            vector = await gemini_client.embed_text(doc["embedding_text"], task_type="RETRIEVAL_DOCUMENT")
            if vector:
                doc["embedding_vector"] = vector

    await asyncio.gather(*[_embed_one(doc) for doc in docs])


def _detect_change_reason(existing: Dict[str, Any], candidate_doc: Dict[str, Any]) -> str:
    if not existing.get("has_embedding"):
        return "Thiếu vector embedding"
    reasons: List[str] = []
    if existing.get("name") != candidate_doc.get("name"):
        reasons.append("tên sản phẩm")
    if (
        abs(float(existing.get("min_price") or 0) - float(candidate_doc.get("min_price") or 0)) > 0.01
        or abs(float(existing.get("max_price") or 0) - float(candidate_doc.get("max_price") or 0)) > 0.01
    ):
        reasons.append("giá bán")
    if bool(existing.get("in_stock")) != bool(candidate_doc.get("in_stock")):
        reasons.append("trạng thái tồn kho")
    if not reasons:
        return "Thông số kỹ thuật hoặc mô tả thay đổi"
    return "Thay đổi: " + ", ".join(reasons)


async def sync_products_from_backend(access_token: Optional[str] = None) -> int:
    """
    Đồng bộ danh mục sản phẩm đang ACTIVE từ Spring Boot (`GET /ptech/products`) sang `rag_product_embeddings` (pgvector).
    Nếu Spring Boot chưa có dữ liệu hoặc chưa bật, nạp bộ sản phẩm mẫu Laptop/PC để sẵn sàng test.
    """
    raw_products = await spring_client.get_all_products(access_token=access_token)
    if not raw_products:
        logger.info("No live products from Spring Boot; loading built-in sample Laptop & PC catalog.")
        raw_products = SAMPLE_TECH_PRODUCTS

    docs = [
        normalize_product_to_doc(raw)
        for raw in raw_products
        if (raw.get("status") or "ACTIVE").upper() == "ACTIVE"
    ]
    await _embed_docs_concurrently(docs)

    indexed_count = await pgvector_store.upsert_products(docs)
    logger.info("Synced %d products into pgvector Store.", indexed_count)
    return indexed_count


async def ensure_initial_sync() -> int:
    """
    Chỉ tự động sync khi bảng pgvector đang rỗng (tránh re-embed lại toàn bộ mỗi lần restart).
    """
    await pgvector_store.ensure_table()
    if pgvector_store._pg_ready:
        existing_count = await pgvector_store.count_indexed_products()
        if existing_count > 0:
            logger.info(
                "Skipping startup embedding sync: %d products already indexed in PostgreSQL pgvector.",
                existing_count,
            )
            return existing_count
    return await sync_products_from_backend()


async def get_vector_sync_overview(access_token: str) -> Tuple[int, Any]:
    status_code, admin_products = await spring_client.get_admin_products(access_token)
    if status_code >= 400 or not isinstance(admin_products, list):
        return status_code, admin_products

    indexed_map = await pgvector_store.list_indexed_vectors()
    pending_upsert: List[Dict[str, Any]] = []
    inactive_vectors: List[Dict[str, Any]] = []
    synced_vectors: List[Dict[str, Any]] = []

    seen_ids = set()
    active_count = 0
    new_count = 0
    outdated_count = 0

    for raw in admin_products:
        doc = normalize_product_to_doc(raw)
        pid = doc["product_id"]
        seen_ids.add(pid)
        prod_status = (raw.get("status") or "ACTIVE").upper()
        existing = indexed_map.get(pid)

        base_item = {
            "product_id": pid,
            "name": doc["name"],
            "brand": doc["brand"],
            "category": doc["category"],
            "min_price": doc["min_price"],
            "max_price": doc["max_price"],
            "in_stock": doc["in_stock"],
            "total_stock": doc["total_stock"],
            "image_url": doc["image_url"],
            "product_status": prod_status,
            "vector_updated_at": existing.get("updated_at") if existing else None,
        }

        if prod_status == "ACTIVE":
            active_count += 1
            if not existing:
                new_count += 1
                pending_upsert.append(
                    {
                        **base_item,
                        "sync_status": "NEW",
                        "change_reason": "Sản phẩm mới chưa có vector",
                    }
                )
            elif not existing.get("has_embedding") or (existing.get("embedding_text") or "") != doc["embedding_text"]:
                outdated_count += 1
                pending_upsert.append(
                    {
                        **base_item,
                        "sync_status": "OUTDATED",
                        "change_reason": _detect_change_reason(existing, doc),
                    }
                )
            else:
                synced_vectors.append(
                    {
                        **base_item,
                        "sync_status": "SYNCED",
                        "change_reason": "Đã khớp nội dung mới nhất",
                    }
                )
        elif existing:
            inactive_vectors.append(
                {
                    **base_item,
                    "sync_status": "INACTIVE",
                    "change_reason": "Sản phẩm đã chuyển sang tạm ngừng bán (INACTIVE)",
                }
            )

    for pid, existing in indexed_map.items():
        if pid not in seen_ids:
            inactive_vectors.append(
                {
                    "product_id": pid,
                    "name": existing.get("name", pid),
                    "brand": existing.get("brand", ""),
                    "category": existing.get("category", ""),
                    "min_price": float(existing.get("min_price") or 0),
                    "max_price": float(existing.get("max_price") or 0),
                    "in_stock": bool(existing.get("in_stock", False)),
                    "total_stock": int(existing.get("total_stock") or 0),
                    "image_url": existing.get("image_url"),
                    "product_status": "DELETED",
                    "vector_updated_at": existing.get("updated_at"),
                    "sync_status": "ORPHAN",
                    "change_reason": "Sản phẩm không còn tồn tại trong danh mục hệ thống",
                }
            )

    return 200, {
        "pgvector_available": bool(pgvector_store._pg_ready),
        "summary": {
            "total_admin_products": len(admin_products),
            "active_products": active_count,
            "total_vectors": len(indexed_map),
            "pending_upsert_count": len(pending_upsert),
            "new_count": new_count,
            "outdated_count": outdated_count,
            "inactive_vectors_count": len(inactive_vectors),
            "synced_count": len(synced_vectors),
        },
        "pending_upsert": pending_upsert,
        "inactive_vectors": inactive_vectors,
        "synced_vectors": synced_vectors,
    }


async def upsert_selected_vectors(product_ids: List[str], access_token: str) -> Tuple[int, Any]:
    status_code, admin_products = await spring_client.get_admin_products(access_token)
    if status_code >= 400 or not isinstance(admin_products, list):
        return status_code, admin_products

    target_ids = {pid.strip() for pid in product_ids if pid and pid.strip()}
    active_by_id: Dict[str, Dict[str, Any]] = {}
    for raw in admin_products:
        pid = str(raw.get("id", ""))
        if pid in target_ids and (raw.get("status") or "ACTIVE").upper() == "ACTIVE":
            active_by_id[pid] = raw

    docs = [normalize_product_to_doc(raw) for raw in active_by_id.values()]
    await _embed_docs_concurrently(docs)
    processed_count = await pgvector_store.upsert_products(docs)
    skipped_ids = [pid for pid in target_ids if pid not in active_by_id]

    return 200, {
        "processed_count": processed_count,
        "skipped_ids": skipped_ids,
        "pgvector_available": bool(pgvector_store._pg_ready),
    }


async def delete_selected_vectors(product_ids: List[str], access_token: str) -> Tuple[int, Any]:
    status_code, admin_products = await spring_client.get_admin_products(access_token)
    if status_code >= 400 or not isinstance(admin_products, list):
        return status_code, admin_products

    deleted_count = await pgvector_store.delete_products(product_ids)
    return 200, {
        "deleted_count": deleted_count,
        "pgvector_available": bool(pgvector_store._pg_ready),
    }


async def rebuild_all_vectors(access_token: str) -> Tuple[int, Any]:
    status_code, admin_products = await spring_client.get_admin_products(access_token)
    if status_code >= 400 or not isinstance(admin_products, list):
        return status_code, admin_products

    docs = [
        normalize_product_to_doc(raw)
        for raw in admin_products
        if (raw.get("status") or "ACTIVE").upper() == "ACTIVE"
    ]
    await _embed_docs_concurrently(docs)
    rebuilt_count = await pgvector_store.rebuild_all_products(docs)

    return 200, {
        "rebuilt_count": rebuilt_count,
        "pgvector_available": bool(pgvector_store._pg_ready),
    }
