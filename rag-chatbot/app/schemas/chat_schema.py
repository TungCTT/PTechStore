from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class IntentType(str, Enum):
    RECOMMEND_PRODUCT = "recommend_product"
    REFUND_REQUEST = "refund_request"
    REFUND_STATUS = "refund_status"
    CHITCHAT = "chitchat"
    SHORT_CHITCHAT = "short_chitchat"
    PROMOTION_INFO = "promotion_info"
    MEMBER_TIER_INFO = "member_tier_info"
    SHOP_POLICY = "shop_policy"


class RefundStep(str, Enum):
    AWAIT_ORDER_CODE = "await_order_code"
    AWAIT_REASON_AND_PHONE = "await_reason_and_phone"
    AWAIT_FINAL_CONFIRM = "await_final_confirm"


class RefundAction(str, Enum):
    CONTINUE = "continue"
    CONFIRM = "confirm"
    CANCEL = "cancel"
    EDIT = "edit"
    SWITCH_TOPIC = "switch_topic"


class RouterDecision(BaseModel):
    intent: IntentType = Field(
        description=(
            "Phân loại ý định của khách hàng: "
            "recommend_product (tìm kiếm, gợi ý, tư vấn chọn mua laptop hoặc linh kiện PC theo nhu cầu/cấu hình/giá, hoặc hỏi giảm giá của một sản phẩm cụ thể), "
            "refund_request (yêu cầu hoàn tiền, trả hàng, tạo phiếu hoàn tiền cho đơn đã mua), "
            "refund_status (hỏi tiến độ, trạng thái các phiếu yêu cầu hoàn tiền đã tạo), "
            "promotion_info (hỏi các chương trình khuyến mãi, flash sale, mã giảm giá/voucher chung của cửa hàng), "
            "member_tier_info (hỏi thông tin hạng thành viên, điểm tích lũy, ưu đãi theo hạng Bronze/Silver/Gold/Platinum), "
            "shop_policy (hỏi chính sách đổi trả/hoàn tiền, bảo hành, thanh toán, giao hàng của PTechStore), "
            "short_chitchat (chào hỏi xã giao ngắn gọn, cảm ơn, tạm biệt), "
            "chitchat (các câu hỏi ngoài lề hoặc trò chuyện khác)."
        )
    )
    semantic_query: Optional[str] = Field(
        default=None,
        description="Câu truy vấn ngữ nghĩa đã chuẩn hóa tiếng Việt mô tả nhu cầu sử dụng và thông số kỹ thuật cần tìm (VD: 'laptop gaming mỏng nhẹ chơi game AAA đồ họa RTX 4050 màn hình 100% sRGB').",
    )
    category: Optional[str] = Field(
        default=None,
        description="Danh mục sản phẩm nếu khách đề cập, ưu tiên chuẩn hóa theo: 'Laptop', 'CPU', 'Mainboard', 'VGA - Card màn hình', 'RAM', 'Ổ cứng SSD', 'Ổ cứng HDD', 'Case máy tính', 'Nguồn máy tính', 'Tản nhiệt CPU', 'Tản nhiệt Case', 'Màn hình', 'Chuột', 'Bàn phím', 'Tai nghe'.",
    )
    brand: Optional[str] = Field(
        default=None,
        description="Thương hiệu sản phẩm nếu khách đề cập (VD: 'ASUS', 'MSI', 'Acer', 'Lenovo', 'Dell', 'HP', 'Apple', 'Corsair', 'Kingston', 'Gigabyte').",
    )
    min_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối thiểu bằng VNĐ. Bắt buộc để null nếu khách nói 'dưới X', 'X đổ lại', 'tầm X đổ lại', 'X trở xuống'. Chỉ đặt khi khách nói 'trên X', 'từ X trở lên' hoặc 'tầm X' không kèm 'đổ lại'.",
    )
    max_price: Optional[float] = Field(
        default=None,
        description="Mức giá tối đa bằng VNĐ (VD: 'dưới 25 triệu' / '15 triệu đổ lại' -> 25000000 / 15000000).",
    )
    order_code: Optional[str] = Field(
        default=None,
        description="Mã đơn hàng nếu khách hàng đã nêu trong tin nhắn khi hỏi hoàn tiền (VD: 'ORD-20261120-123456').",
    )
    refund_reason: Optional[str] = Field(
        default=None,
        description="Lý do muốn hoàn tiền nếu khách đã mô tả sẵn ngay ở tin nhắn đầu (VD: 'Laptop bị lỗi màn hình xanh', 'Giao nhầm dung lượng RAM').",
    )
    needs_clarification: bool = Field(
        default=False,
        description="True nếu khách hỏi tư vấn mua hàng quá chung chung (VD: 'tư vấn mua laptop' mà chưa nói ngân sách hay nhu cầu sử dụng) và cần hỏi lại khách. Luôn đặt False với refund_request và refund_status.",
    )
    clarification_question: Optional[str] = Field(
        default=None,
        description="Câu hỏi gợi mở ngắn gọn, lịch sự để hỏi thêm ngân sách hoặc mục đích sử dụng của khách khi needs_clarification=True.",
    )


class RefundTurnExtraction(BaseModel):
    action: RefundAction = Field(
        default=RefundAction.CONTINUE,
        description=(
            "Hành động của khách ở lượt này: "
            "continue (cung cấp thông tin mã đơn/lý do/SĐT hoặc trả lời bình thường), "
            "confirm (đồng ý/xác nhận tóm tắt phiếu ở bước xác nhận cuối hoặc xác nhận hoàn tất), "
            "edit (muốn sửa lại mã đơn, lý do hoặc số điện thoại ở bước xác nhận), "
            "cancel (hủy không muốn tạo đơn hoàn tiền nữa), "
            "switch_topic (chuyển hẳn sang hỏi mua/tư vấn sản phẩm khác hoặc chitchat không liên quan đến hoàn tiền)."
        ),
    )
    order_code: Optional[str] = Field(
        default=None,
        description="Mã đơn hàng khách vừa nhập (VD: 'ORD-20261124-123456'). Chuẩn hóa chữ in hoa nếu có.",
    )
    selected_order_index: Optional[int] = Field(
        default=None,
        description="Số thứ tự (1, 2, 3...) nếu bot vừa liệt kê danh sách đơn gợi ý và khách chọn theo số (VD: 'đơn số 1', 'chọn 2', 'cái đầu tiên' -> 1).",
    )
    reason: Optional[str] = Field(
        default=None,
        description="Lý do hoàn tiền khách hàng vừa cung cấp hoặc muốn sửa.",
    )
    new_phone: Optional[str] = Field(
        default=None,
        description="Số điện thoại liên hệ mới do khách cung cấp (VD: '0912345678' hoặc '+84912345678'). Không điền nếu khách chỉ nói dùng lại số cũ.",
    )
    use_suggested_phone: Optional[bool] = Field(
        default=None,
        description="True nếu khách đồng ý dùng số điện thoại gợi ý có sẵn trong hệ thống (VD: 'ok dùng số đó', 'giữ nguyên số cũ', 'đúng rồi', 'đồng ý sđt này').",
    )


class RefundFlowState(BaseModel):
    active: bool = True
    step: RefundStep = RefundStep.AWAIT_ORDER_CODE
    order_code: Optional[str] = None
    candidate_orders: List[str] = Field(default_factory=list)
    eligibility_data: Optional[Dict[str, Any]] = None
    reason: Optional[str] = None
    contact_phone: Optional[str] = None
    phone_confirmed: bool = False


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
    refund_ticket: Optional[Dict[str, Any]] = None
    refund_flow_step: Optional[str] = None


class SyncResponse(BaseModel):
    status: str
    products_indexed: int
    pgvector_available: bool
    details: Optional[str] = None


class VectorIdsRequest(BaseModel):
    product_ids: List[str] = Field(..., min_length=1, description="Danh sách product_id cần xử lý")
