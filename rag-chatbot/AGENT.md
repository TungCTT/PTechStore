# PTechStore RAG Chatbot & Refund Agent (`rag-chatbot`)

Service AI xử lý hội thoại cho hệ thống thương mại điện tử **PTechStore** (Laptop & Linh kiện PC), xây dựng bằng **FastAPI**, **Google Gemini**, **PostgreSQL (`pgvector`)** và **Redis**, giao tiếp nghiệp vụ trực tiếp với **Spring Boot Backend** (`backend-service`).

---

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
    Client["Web App / Client"] -->|"POST /api/v1/chat\n(JWT Bearer)"| API["FastAPI Router\napp/api/chat.py"]
    API --> Orch["ChatOrchestrator\napp/agent/orchestrator.py"]

    Orch <-->|"Session, History,\nrecent_products, refund_flow"| Redis[("Redis\n(Fallback: In-Memory)")]
    Orch -->|"1. route_query / extract_refund_turn\n2. generate_answer\n3. embed_text"| Gemini["Google Gemini\napp/clients/gemini_client.py"]

    Orch -->|"recommend_product"| Tools["RAG Tools\napp/agent/tools.py"]
    Tools -->|"Hybrid Search\n(SQL + Vector + Keyword)"| PgVec[("PostgreSQL pgvector\n(Fallback: In-Memory)")]

    Orch -->|"refund_request / refund_status"| Refund["Refund Agent\napp/agent/refund_agent.py"]
    Refund -->|"REST + Forward JWT"| Spring["Spring Boot Backend\nhttp://localhost:8080/ptech"]

    Ingest["Ingest Router\napp/api/ingest.py"] --> Sync["Product Sync\napp/ingestion/product_sync.py"]
    Sync -->|"GET /products"| Spring
    Sync -->|"embed_text"| Gemini
    Sync -->|"upsert"| PgVec
```

### Cấu trúc thư mục chính

- `app/main.py`: Khởi tạo ứng dụng FastAPI, cấu hình CORS, `lifespan` tự động chạy `sync_products_from_backend()` lúc startup, và endpoint `GET /health`.
- `app/config.py`: Cấu hình qua `pydantic-settings` (`.env`): model Gemini (`GEMINI_ROUTER_MODEL`, `GEMINI_GENERATOR_MODEL`, `GEMINI_EMBEDDING_MODEL`, `EMBEDDING_DIMENSION=768`), `SPRING_BOOT_BASE_URL`, `POSTGRES_DSN`, `PG_PRODUCT_TABLE`, `REDIS_URL`, `SESSION_TTL_SECONDS`, `MAX_HISTORY_MESSAGES`, `CORS_ORIGINS`.
- `app/api/chat.py`: Các endpoint hội thoại `/api/v1/chat`, đọc header `Authorization` để chuyển tiếp JWT sang `orchestrator`.
- `app/api/ingest.py`: Các endpoint đồng bộ & kiểm tra catalog (`/api/v1/ingest/sync`, `/api/v1/ingest/catalog`).
- `app/agent/orchestrator.py`: Bộ điều phối trung tâm (`ChatOrchestrator`), quản lý luồng theo trạng thái session trong Redis và phân nhánh theo intent.
- `app/agent/prompts.py`: System prompt cho Intent Router (`ROUTER_SYSTEM_PROMPT`), Refund Slot Extractor (`REFUND_EXTRACTOR_SYSTEM_PROMPT`), Product Recommender (`RECOMMEND_SYSTEM_PROMPT`) và Chitchat (`CHITCHAT_SYSTEM_PROMPT`).
- `app/agent/tools.py`: Thực thi tìm kiếm hybrid sản phẩm từ `pgvector_store` và chuyển đổi sang `ProductCard`.
- `app/agent/refund_agent.py`: State machine xử lý tạo phiếu yêu cầu hoàn tiền nhiều lượt và tra cứu tiến độ phiếu.
- `app/clients/gemini_client.py`: Wrapper gọi Google Gemini SDK (`google-genai`) kèm cơ chế rule-based/regex fallback khi chưa cấu hình `GEMINI_API_KEY` hoặc gọi API lỗi.
- `app/clients/pgvector_client.py`: Hybrid search (`rag_product_embeddings`) trên PostgreSQL `pgvector` (tự động fallback sang In-Memory Store nếu PostgreSQL chưa có extension `vector`).
- `app/clients/redis_client.py`: Lưu lịch sử hội thoại (`MAX_HISTORY_MESSAGES=12`), `recent_products` và `refund_flow` theo `session_id` (tự động fallback sang In-Memory Dictionary nếu Redis không khả dụng).
- `app/clients/spring_client.py`: Async HTTP Client (`httpx`) giao tiếp với Spring Boot Backend.
- `app/schemas/chat_schema.py`: Định nghĩa toàn bộ Pydantic schemas (`IntentType`, `RouterDecision`, `RefundStep`, `RefundAction`, `RefundTurnExtraction`, `RefundFlowState`, `ChatRequest`, `ChatResponse`, `ProductCard`, `SyncResponse`).

---

## 2. Các luồng xử lý hiện tại

### 2.1. Luồng điều phối chính (`ChatOrchestrator.process_chat`)

Mỗi request `POST /api/v1/chat` đi qua trình tự:
1. Đọc session theo `session_id` từ Redis (`messages`, `recent_products`, `refund_flow`).
2. **Ưu tiên luồng đang mở:** Nếu `refund_flow.active == True`, request được chuyển thẳng vào `handle_refund_turn()` (bỏ qua `route_query()`). Nếu người dùng đổi chủ đề (`action == switch_topic`), `refund_flow` được đánh dấu xóa (`None`) và rơi tiếp xuống bước 3.
3. **Phân luồng Intent:**
   - **Tầng 1 — Local DL Intent Router (`app/agent/local_intent_router.py`):** Chạy mô hình ONNX (TextCNN / BiLSTM / PhoBERT-base-v2) với 5 đầu Sigmoid và **6 lớp OOD Rejection Gate** (độ dài câu, tỷ lệ OOV/`<UNK>`, ngưỡng confidence, đa ý định, khoảng cách cosine tới centroid, và chặn các câu hoàn tiền có kèm lý do/chào hỏi dài). Nếu đạt toàn bộ điều kiện → đi thẳng **Fast-Path 0 LLM** (`short_chitchat`, `refund_request`, `promotion_info`, `member_tier_info`, `shop_policy`).
   - **Tầng 2 — LLM Fallback (`gemini_client.route_query()`):** Nếu câu thuộc nội dung chưa train (OOD), confidence thấp, quá dài hoặc cần bóc tách slot sản phẩm/lý do → đẩy sang `GEMINI_ROUTER_MODEL` (`temperature=0.0`, Structured JSON Output) để phân loại vào `recommend_product`, `refund_request`, `refund_status`, `promotion_info`, `member_tier_info`, `shop_policy`, `short_chitchat` hoặc `chitchat`.
4. Thực thi nhánh tương ứng và gọi `redis_store.save_turn()` lưu lịch sử + state mới vào Redis (tuyệt đối không lưu `access_token` vào Redis).

---

### 2.2. Luồng Tư vấn sản phẩm (`recommend_product`) & Xã giao (`chitchat`)

- **Làm rõ câu hỏi mơ hồ:** Nếu `route_query()` trả về `needs_clarification = True` (ví dụ khách chỉ hỏi *"tư vấn mua laptop"* chưa rõ ngân sách/nhu cầu), bot trả ngay `clarification_question` mà không gọi LLM lần 2.
- **Truy xuất Hybrid Search (`handle_recommend_products`):**
  1. Tạo embedding cho `semantic_query` (hoặc `user_message`) bằng `gemini-embedding-001` (`task_type="RETRIEVAL_QUERY"`).
  2. Gọi `pgvector_store.hybrid_search_products(..., only_in_stock=True, top_k=4)` kết hợp lọc cứng (`product.status = 'ACTIVE'`, `in_stock`, `brand`, `min_price`, `max_price`) và chấm điểm kết hợp (`cosine similarity * 5.0` + `category match` + `keyword ILIKE boost`).
  3. Nếu bộ lọc `brand` / giá quá hẹp không ra kết quả, tự động nới lỏng bộ lọc (`brand=None`, `min_price=None`, `max_price=None`) giữ nguyên `category` và gắn ghi chú cho Generator.
- **Sinh câu trả lời:** Gọi `gemini_client.generate_answer()` (`GEMINI_GENERATOR_MODEL`, `temperature=0.25`) kèm dữ liệu sản phẩm và tối đa 6 tin nhắn gần nhất để tạo phản hồi, trả về `ChatResponse` kèm `recommended_products` (`List[ProductCard]`).
- **Số lần gọi LLM:** Thường là **2 lần/lượt** (`route_query` + `generate_answer`, cộng thêm `embed_text` cho nhánh sản phẩm).

---

### 2.3. Luồng Tạo phiếu hoàn tiền (`refund_request` — State Machine nhiều lượt)

Toàn bộ kiểm tra nghiệp vụ và lưu DB đều gọi REST API của `backend-service` bằng JWT của khách hàng (`Authorization: Bearer ...`), **không** ghi trực tiếp vào PostgreSQL từ Python.

```mermaid
stateDiagram-v2
    [*] --> AuthGate
    AuthGate --> AWAIT_ORDER_CODE: Có JWT hợp lệ
    AuthGate --> [*]: Thiếu/hết hạn JWT (401)

    AWAIT_ORDER_CODE --> AWAIT_REASON_AND_PHONE: check_refund_eligibility() -> eligible=true
    AWAIT_ORDER_CODE --> AWAIT_ORDER_CODE: eligible=false / chưa chọn đơn
    AWAIT_REASON_AND_PHONE --> AWAIT_FINAL_CONFIRM: Đủ reason + contact_phone hợp lệ
    AWAIT_FINAL_CONFIRM --> [*]: CONFIRM -> POST /refund-requests -> Tạo REF-...
    AWAIT_FINAL_CONFIRM --> AWAIT_REASON_AND_PHONE: EDIT (cần sửa lại)
    AWAIT_ORDER_CODE --> [*]: CANCEL / SWITCH_TOPIC
    AWAIT_REASON_AND_PHONE --> [*]: CANCEL / SWITCH_TOPIC
    AWAIT_FINAL_CONFIRM --> [*]: CANCEL / SWITCH_TOPIC
```

Chi tiết từng bước trong `app/agent/refund_agent.py`:
1. **Auth Gate:** Kiểm tra `access_token` ở đầu luồng và xử lý `401` từ Spring Boot; nếu thiếu hoặc hết hạn sẽ yêu cầu đăng nhập lại và xóa `refund_flow`.
2. **`await_order_code`:**
   - Nếu khách chưa nêu mã đơn (`ORD-...`), gọi `GET /orders/my-orders`, lọc các đơn có `status == "DELIVERED"` và `paymentStatus == "PAID"` (tối đa 5 đơn gần nhất) để gợi ý chọn theo số thứ tự (`1..5`) hoặc nhập trực tiếp mã `ORD-...`.
   - Khi có mã đơn, gọi `GET /refund-requests/eligibility/{orderCode}`. Nếu `eligible == False` (không tồn tại, khác chủ đơn, chưa giao/chưa thanh toán, đã có phiếu active, hoặc quá hạn hoàn tiền tính theo `deliveredAt`), bot báo lý do từ backend và giữ bước để khách chọn đơn khác hoặc hủy.
3. **`await_reason_and_phone`:**
   - Nếu khách đã nêu sẵn lý do từ tin nhắn đầu, hệ thống giữ lại và chỉ hỏi phần còn thiếu.
   - Bóc tách `reason`, `new_phone` hoặc `use_suggested_phone` qua `extract_refund_turn()` (`GEMINI_ROUTER_MODEL`, `temperature=0.0`).
   - Validate SĐT Việt Nam (`^(\+84\d{9,10}|\d{9,11})$`), ưu tiên số gợi ý từ `user.phone` hoặc fallback `order.recipientPhone`.
4. **`await_final_confirm`:**
   - Hiển thị tóm tắt phiếu (`orderCode`, sản phẩm, `totalAmount`, `paymentMethod`, `deliveredAt`, `reason`, `contactPhone`).
   - Nếu khách `confirm` → gọi `POST /refund-requests`, xóa `refund_flow` trong Redis, trả về mã phiếu `ticketCode`, hướng dẫn thời gian hoàn tiền (COD: 1–3 ngày làm việc; VNPAY: 3–7 ngày làm việc) và đính kèm `refund_ticket` trong `ChatResponse`.
   - Hỗ trợ `edit` (sửa lý do/SĐT/đổi đơn), `cancel` (hủy thao tác) và `switch_topic` (thoát luồng hoàn tiền để quay lại router chính).
- **Số lần gọi LLM:** **1 lần/lượt** (`route_query` ở lượt đầu, `extract_refund_turn` ở các lượt tiếp theo); câu trả lời được dựng trực tiếp bằng template từ dữ liệu thật của backend.

---

### 2.4. Luồng Tra cứu tiến độ hoàn tiền (`refund_status`)

- Khi `route_query()` phân loại `refund_status`, `handle_refund_status()` kiểm tra JWT rồi gọi `GET /refund-requests/my-requests`.
- Trả về danh sách tối đa 5 phiếu hoàn tiền gần nhất kèm mã phiếu (`ticketCode`), mã đơn (`orderCode`), trạng thái tiếng Việt (`Chờ duyệt`, `Đã duyệt`, `Từ chối`, `Đã hoàn tiền`, `Đã hủy`), số tiền, SĐT liên hệ và `adminNote` (nếu có).

---

### 2.5. Luồng Đồng bộ & Quản trị Vector sản phẩm (`Data Ingestion & Sync`)

- **Startup thông minh (`ensure_initial_sync`):** Khi service khởi động (`lifespan` trong `app/main.py`), hệ thống kiểm tra bảng `rag_product_embeddings`; nếu PostgreSQL `pgvector` đã có dữ liệu sẽ **bỏ qua re-embed**, chỉ tự động sync khi bảng đang rỗng.
- **Quản trị Vector từ `admin-app` (bảo vệ bằng JWT `ADMIN` qua Spring Boot `GET /products/admin`):**
  1. **Đối chiếu trạng thái (`GET /api/v1/ingest/overview`):** Chuẩn hóa sản phẩm hiện tại bằng `normalize_product_to_doc()` và so sánh với `embedding_text` đang lưu trong DB để phân loại:
     - `pending_upsert`: sản phẩm `ACTIVE` mới (`NEW`) hoặc đã thay đổi tên/giá/tồn kho/thông số (`OUTDATED`).
     - `inactive_vectors`: vector đang lưu trong DB nhưng sản phẩm đã đổi sang `INACTIVE` hoặc đã xóa (`ORPHAN`).
     - `synced_vectors`: sản phẩm `ACTIVE` đã khớp vector.
  2. **Cập nhật theo lựa chọn (`POST /api/v1/ingest/vectors/upsert`):** Embed song song có giới hạn (`Semaphore(5)`) và upsert các `product_id` `ACTIVE` được tick chọn.
  3. **Xóa vector ngừng bán (`POST /api/v1/ingest/vectors/delete`):** Xóa các `product_id` được chọn khỏi `rag_product_embeddings` và bộ nhớ fallback.
  4. **Tạo lại toàn bộ (`POST /api/v1/ingest/vectors/rebuild`):** Embed xong toàn bộ sản phẩm `ACTIVE` rồi xóa & nạp lại trong **1 transaction PostgreSQL duy nhất** (tránh mất dữ liệu nếu lỗi giữa chừng).

---

## 3. Danh sách API Endpoints

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/health` | Kiểm tra trạng thái service, cấu hình Gemini, kết nối `pgvector` và số sản phẩm đã index. |
| `POST` | `/api/v1/chat` | Endpoint chat chính (tư vấn sản phẩm, tạo phiếu hoàn tiền, tra cứu trạng thái phiếu). Nhận optional header `Authorization`. |
| `GET` | `/api/v1/chat/history/{session_id}` | Lấy lịch sử hội thoại, `recent_products` và `refund_flow` hiện tại của session. |
| `DELETE` | `/api/v1/chat/history/{session_id}` | Xóa session hội thoại khỏi Redis / bộ nhớ. |
| `POST` | `/api/v1/ingest/sync` | Đồng bộ lại danh mục sản phẩm `ACTIVE` từ Spring Boot vào Vector Store. |
| `GET` | `/api/v1/ingest/catalog` | Xem danh sách sản phẩm hiện đang lưu trong Vector Store. |
| `GET` | `/api/v1/ingest/overview` | Đối chiếu danh mục sản phẩm với Vector DB (`NEW`/`OUTDATED`/`INACTIVE`/`ORPHAN`/`SYNCED`) — yêu cầu JWT `ADMIN`. |
| `POST` | `/api/v1/ingest/vectors/upsert` | Tạo/cập nhật vector theo danh sách `product_ids` — yêu cầu JWT `ADMIN`. |
| `POST` | `/api/v1/ingest/vectors/delete` | Xóa vector theo danh sách `product_ids` — yêu cầu JWT `ADMIN`. |
| `POST` | `/api/v1/ingest/vectors/rebuild` | Tạo lại toàn bộ vector `ACTIVE` (atomic transaction) — yêu cầu JWT `ADMIN`. |
