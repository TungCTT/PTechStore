from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class IntentType(str, Enum):
    RECOMMEND_PRODUCT = "recommend_product"
    CHITCHAT = "chitchat"


class RouterDecision(BaseModel):
    intent: IntentType = Field(
        description="Phân loại ý định của khách hàng: recommend_product (tìm kiếm, gợi ý, tư vấn chọn mua laptop hoặc linh kiện PC theo nhu cầu/cấu hình/giá), chitchat (chào hỏi xã giao hoặc câu hỏi ngoài phạm vi tư vấn sản phẩm)."
    )
    semantic_query: Optional[str] = Field(
        default=None,
        description="Câu truy vấn ngữ nghĩa đã chuẩn hóa tiếng Việt mô tả nhu cầu sử dụng và thông số kỹ thuật cần tìm (VD: 'laptop gaming mỏng nhẹ chơi game AAA đồ họa RTX 4050 màn hình 100% sRGB').",
    )
    category: Optional[str] = Field(
        default=None,
        description="Danh mục sản phẩm nếu khách đề cập (VD: 'Laptop Gaming', 'Laptop', 'Graphics Card', 'RAM PC', 'CPU', 'SSD', 'Mainboard', 'PSU', 'Monitor').",
    )
    brand: Optional[str] = Field(
        default=None,
        description="Thương hiệu sản phẩm nếu khách đề cập (VD: 'ASUS', 'MSI', 'Acer', 'Lenovo', 'Dell', 'HP', 'Apple', 'Corsair', 'Kingston', 'Gigabyte').",
    )
    min_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối thiểu bằng VNĐ (VD: 15 triệu -> 15000000). Nếu khách nói 'tầm 20 triệu', đặt min_price=16000000, max_price=24000000.",
    )
    max_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối đa bằng VNĐ (VD: 'dưới 25 triệu' -> 25000000).",
    )
    needs_clarification: bool = Field(
        default=False,
        description="True nếu khách hỏi quá chung chung (VD: 'tư vấn mua laptop' mà chưa nói ngân sách hay nhu cầu sử dụng) và cần hỏi lại khách để tư vấn chuẩn hơn.",
    )
    clarification_question: Optional[str] = Field(
        default=None,
        description="Câu hỏi gợi mở ngắn gọn, lịch sự để hỏi thêm ngân sách hoặc mục đích sử dụng của khách khi needs_clarification=True.",
    )


class VariantSummary(BaseModel):
    variant_id: str
    sku: str
    price: float
    discounted_price: float
    stock: int
    image_url: Optional[str] = None
    attributes: Dict[str, str] = Field(default_factory=dict)


class ProductCard(BaseModel):
    product_id: str
    name: str
    description: Optional[str] = None
    brand: str
    category: str
    min_price: float
    max_price: float
    in_stock: bool
    total_stock: int
    image_url: Optional[str] = None
    specs_flat: Dict[str, str] = Field(default_factory=dict)
    variants: List[VariantSummary] = Field(default_factory=list)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Tin nhắn của khách hàng")
    session_id: Optional[str] = Field(
        default="default-session",
        description="ID phiên hội thoại để duy trì ngữ cảnh",
    )


class ChatResponse(BaseModel):
    session_id: str
    intent: IntentType
    answer: str
    router_metadata: Optional[Dict[str, Any]] = None
    recommended_products: List[ProductCard] = Field(default_factory=list)


class SyncResponse(BaseModel):
    status: str
    products_indexed: int
    pgvector_available: bool
    details: Optional[str] = None
