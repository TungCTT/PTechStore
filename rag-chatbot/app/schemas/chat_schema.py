from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class IntentType(str, Enum):
    RECOMMEND_PRODUCT = "recommend_product"
    COMPARE_PRODUCT = "compare_product"
    ORDER_TRACKING = "order_tracking"
    RETURN_CANCEL = "return_cancel"
    CHITCHAT = "chitchat"


class ActionType(str, Enum):
    NONE = "none"
    CANCEL_ORDER = "cancel_order"
    RETURN_ORDER = "return_order"
    POLICY_INQUIRY = "policy_inquiry"


class RouterDecision(BaseModel):
    intent: IntentType = Field(
        description="Phân loại ý định chính của khách hàng: recommend_product (gợi ý/tìm/tư vấn mua laptop, linh kiện PC), compare_product (so sánh 2 hoặc nhiều sản phẩm), order_tracking (kiểm tra/tra cứu đơn hàng), return_cancel (đổi trả, bảo hành, hoàn tiền, hủy đơn), chitchat (chào hỏi, câu hỏi ngoài lề)."
    )
    semantic_query: Optional[str] = Field(
        default=None,
        description="Câu truy vấn ngữ nghĩa đã chuẩn hóa tiếng Việt để tìm kiếm sản phẩm hoặc chính sách (VD: 'laptop gaming mỏng nhẹ chơi game AAA đồ họa RTX 4050').",
    )
    category: Optional[str] = Field(
        default=None,
        description="Danh mục sản phẩm nếu khách đề cập (VD: 'Laptop', 'Laptop Gaming', 'Graphics Card', 'CPU', 'RAM', 'SSD', 'Mainboard', 'PSU', 'Monitor').",
    )
    brand: Optional[str] = Field(
        default=None,
        description="Thương hiệu sản phẩm nếu khách đề cập (VD: 'ASUS', 'MSI', 'Acer', 'Lenovo', 'Dell', 'HP', 'Apple', 'Corsair', 'Kingston', 'Gigabyte').",
    )
    min_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối thiểu bằng VNĐ (VD: 15 triệu -> 15000000). Nếu khách nói 'tầm 20 triệu', có thể đặt min_price=17000000, max_price=23000000.",
    )
    max_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối đa bằng VNĐ (VD: 'dưới 25 triệu' -> 25000000).",
    )
    product_names: List[str] = Field(
        default_factory=list,
        description="Danh sách tên hoặc mã các sản phẩm cụ thể khách muốn so sánh hoặc hỏi chi tiết.",
    )
    use_context_products: bool = Field(
        default=False,
        description="True nếu khách yêu cầu so sánh hoặc hỏi thêm về các sản phẩm vừa được bot gợi ý ở lượt chat trước (VD: 'so sánh 2 mẫu đầu tiên', 'mẫu nào tốt hơn').",
    )
    order_code: Optional[str] = Field(
        default=None,
        description="Mã đơn hàng nếu có trong tin nhắn hoặc ngữ cảnh (định dạng ORD-YYYYMMDD-XXXXXX).",
    )
    action_type: ActionType = Field(
        default=ActionType.NONE,
        description="Hành động cụ thể trong luồng return_cancel: cancel_order (hủy đơn), return_order (đổi trả đơn đã giao), policy_inquiry (chỉ hỏi quy định/chính sách chung).",
    )
    return_reason: Optional[str] = Field(
        default=None,
        description="Lý do khách muốn hủy hoặc đổi trả sản phẩm nếu khách có nêu.",
    )
    confirm_action: bool = Field(
        default=False,
        description="True khi khách xác nhận rõ ràng muốn thực thi hủy đơn hoặc gửi yêu cầu đổi trả ngay (VD: 'Đúng rồi, hủy đơn ORD-... giúp tôi', 'Xác nhận đổi trả').",
    )
    needs_clarification: bool = Field(
        default=False,
        description="True nếu yêu cầu quá mơ hồ và cần hỏi lại khách để làm rõ nhu cầu trước.",
    )
    clarification_question: Optional[str] = Field(
        default=None,
        description="Câu hỏi gợi mở lịch sự dành cho khách nếu needs_clarification=True.",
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


class ComparisonTableData(BaseModel):
    products: List[ProductCard] = Field(default_factory=list)
    spec_keys: List[str] = Field(default_factory=list)
    comparison_rows: List[Dict[str, Any]] = Field(default_factory=list)


class OrderItemSummary(BaseModel):
    sku: str
    item_name: str
    unit_price: float
    quantity: int
    subtotal: float
    image_url: Optional[str] = None


class OrderSummary(BaseModel):
    id: str
    order_code: str
    status: str
    payment_method: str
    payment_status: str
    total_amount: float
    discount_amount: float = 0.0
    shipping_fee: float = 0.0
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    shipping_address: Optional[str] = None
    note: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    items: List[OrderItemSummary] = Field(default_factory=list)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Tin nhắn của khách hàng")
    session_id: Optional[str] = Field(
        default="default-session",
        description="ID phiên hội thoại để duy trì ngữ cảnh",
    )
    access_token: Optional[str] = Field(
        default=None,
        description="JWT Bearer token của khách hàng (có thể truyền qua body hoặc header Authorization)",
    )


class ChatResponse(BaseModel):
    session_id: str
    intent: IntentType
    answer: str
    router_metadata: Optional[Dict[str, Any]] = None
    recommended_products: List[ProductCard] = Field(default_factory=list)
    comparison_data: Optional[ComparisonTableData] = None
    orders: List[OrderSummary] = Field(default_factory=list)
    action_result: Optional[Dict[str, Any]] = None


class SyncResponse(BaseModel):
    status: str
    products_indexed: int
    policies_indexed: int
    es_available: bool
    details: Optional[str] = None
