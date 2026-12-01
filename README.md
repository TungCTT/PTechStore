# PTechStore — Nền tảng Thương mại Điện tử Thiết bị Công nghệ & Build PC

Hệ thống thương mại điện tử chuyên bán lẻ Laptop, linh kiện PC và Gaming Gear, tích hợp công cụ **Build PC**, **hệ thống hạng thành viên (P-Member)**, thanh toán **VNPay / COD**, tìm kiếm tiếng Việt bằng **Elasticsearch**, xử lý bất đồng bộ bằng **RabbitMQ** và trợ lý tư vấn sản phẩm **AI Chatbot (RAG)**.

---

## Kiến trúc tổng quan

```mermaid
flowchart LR
    Customer["Web App (React 18)\n:3000"] --> Backend["Backend Service (Spring Boot 4 / Java 21)\n:8080/ptech"]
    Admin["Admin App (React 18)\n:3001"] --> Backend
    Customer --> Chatbot["RAG Chatbot (FastAPI / Python)\n:8000"]

    Backend --> PG[("PostgreSQL + pgvector\n:5432")]
    Backend --> Redis[("Redis\nCache · Rate Limit · Cron Lock\n:6379")]
    Backend --> ES[("Elasticsearch\nVietnamese Search\n:9200")]
    Backend --> MQ[["RabbitMQ\nEmail · ES Sync · DLQ\n:5672"]]
    Backend --> S3["AWS S3\nMedia Storage"]
    Backend --> VNPAY["VNPay Sandbox\nHMAC-SHA512"]

    Chatbot --> PG
    Chatbot --> Redis
    Chatbot --> Gemini["Google Gemini API"]
```

---

## Công nghệ sử dụng

| Thành phần | Công nghệ chính |
| :--- | :--- |
| **Backend Service** | Java 21, Spring Boot 4.1.1, Spring Security (JWT + Google OAuth2), Spring Data JPA (Hibernate), OpenFeign, SpringDoc OpenAPI (Swagger) |
| **Customer Web (`web-app`)** | React 18, Redux Toolkit, React Router v6, Axios |
| **Admin Portal (`admin-app`)** | React 18, Redux Toolkit, React Router v6, Axios |
| **AI Chatbot (`rag-chatbot`)** | Python 3.11+, FastAPI, Uvicorn, `pgvector`, ONNX Runtime (`pyvi`), Google GenAI (Gemini), Redis |
| **Hạ tầng & Dữ liệu** | PostgreSQL (`pgvector`), Redis, Elasticsearch, RabbitMQ, AWS S3, VNPay |
| **CI/CD** | GitHub Actions (`dorny/paths-filter`, Maven unit tests, React production builds, Python syntax checks) |

---

## Tính năng nổi bật

### 1. Cửa hàng khách hàng (`web-app`)
- **Trang chủ & Danh mục**: MegaMenu đa cấp, gợi ý sản phẩm cá nhân hóa (`recommended`), sản phẩm nổi bật (`featured`), sản phẩm liên quan (`related`).
- **Tìm kiếm & Lọc thông minh**: Gợi ý tìm kiếm theo thời gian thực (autocomplete) và tìm kiếm tiếng Việt không dấu/có dấu qua Elasticsearch.
- **Chi tiết sản phẩm**: Chọn biến thể theo nhóm thuộc tính hoặc theo tùy chọn kèm ảnh, gallery đồng bộ ảnh biến thể, giá khuyến mãi theo Promotion thực tế, đánh giá có ảnh (chỉ cho khách đã mua & nhận hàng thành công) và hỏi đáp lồng nhau có phản hồi từ QTV.
- **Build PC**: Tự chọn cấu hình linh kiện theo từng danh mục và thêm đồng loạt vào giỏ hàng.
- **Giỏ hàng & Thanh toán**: Áp dụng mã giảm giá (Voucher), tự động tính chiết khấu hạng thành viên (P-Member) & phí vận chuyển, thanh toán **VNPay** hoặc **COD**, nhận tại cửa hàng hoặc giao hàng tận nơi.
- **Tài khoản cá nhân**: Quản lý sổ địa chỉ, theo dõi đơn hàng & vận đơn (`carrier`, `trackingCode`), yêu cầu hoàn tiền, lịch sử tích điểm/hạng thành viên, kho voucher, quản lý đánh giá & bình luận.
- **Widget AI Chatbot tích hợp**: Trò chuyện trực tiếp với trợ lý tư vấn sản phẩm ngay trên mọi trang (chi tiết ở mục 3).

### 2. Trang quản trị (`admin-app`)
- Quản lý **Sản phẩm, Biến thể (SKU), Thuộc tính, Thông số kỹ thuật, Danh mục, Thương hiệu, Nhà cung cấp**, upload ảnh trực tiếp lên **AWS S3**.
- Quản lý **Nhập kho (Stock Entry)**, **Đơn hàng & Vận đơn (Shipment)**, **Yêu cầu hoàn tiền (Refund)**, **Khuyến mãi (Promotion)**, **Mã giảm giá (Voucher)**, **Hạng thành viên (Tier)** và **Người dùng**.
- **Kiểm duyệt Đánh giá & Bình luận (Moderation)**: Duyệt, từ chối và phản hồi đánh giá/câu hỏi của khách hàng ngay trên cổng Admin kèm badge thông báo số lượng chờ duyệt.

### 3. Trợ lý AI Chatbot RAG (`rag-chatbot`)
- **Phân loại ý định hai tầng (Local DL Intent Router + LLM Fallback)**: Sử dụng mô hình **PhoBERT** chạy cục bộ qua **ONNX Runtime** kết hợp phát hiện ngoài phân phối (**Centroid OOD Rejection**) để định tuyến nhanh câu hỏi (tư vấn sản phẩm, hỏi chính sách, tra cứu đơn hàng, tán gẫu...) và tự động fallback sang **Google Gemini** với các câu phức tạp.
- **Hybrid Retrieval (RAG)**: Kết hợp tìm kiếm ngữ nghĩa vector trên **PostgreSQL (`pgvector`)** (`gemini-embedding-001`, 768 chiều) và tìm kiếm từ khóa trên **Elasticsearch** cho cả sản phẩm lẫn tài liệu chính sách cửa hàng.
- **Tư vấn & Gợi ý sản phẩm theo dữ liệu thật**: Truy vấn giá, tồn kho và thông số thực tế từ `backend-service`, trả về thẻ sản phẩm có thể bấm xem chi tiết ngay trong khung chat.
- **Nhớ ngữ cảnh hội thoại**: Lưu lịch sử hội thoại theo phiên trên **Redis** (`SESSION_TTL_SECONDS`, `MAX_HISTORY_MESSAGES`) giúp khách hỏi nối tiếp tự nhiên.

### 4. Điểm nhấn kỹ thuật & Tối ưu hệ thống
- **Khử truy vấn N+1**: Tối ưu bằng `@EntityGraph` và batch query `IN (...)` trên `ProductService`, `OrderService`, `ProductReviewService`, `ProductCommentService` và `PromotionService`.
- **Database Indexing**: Đánh composite/single index cho các bảng truy vấn nóng (`orders`, `order_item`, `product_variant`, `product_image`, `product_specification`, `reviews`, `comments`, `shipment`, `invalidated_token`).
- **Chống Race Condition / Oversell**: Sử dụng Pessimistic Write Lock (`@Lock(PESSIMISTIC_WRITE)`) khi trừ tồn kho, áp voucher, cập nhật giỏ hàng và cộng điểm thành viên.
- **Redis Caching & Rate Limiting**: Cache danh sách sản phẩm / featured / related; bảo vệ API nhạy cảm (tìm kiếm, đăng nhập, đăng ký, đặt hàng, đánh giá, bình luận) bằng Redis Lua script `@RateLimit`.
- **RabbitMQ Async + Retry + Dead Letter Queue (DLQ)**:
  - `email.send.queue` → `email.send.dlq`: gửi email chào mừng, xác nhận đơn hàng, xác nhận thanh toán **sau khi DB transaction commit** (`afterCommit`).
  - `product.es.sync.queue` → `product.es.sync.dlq`: đồng bộ sản phẩm/biến thể sang Elasticsearch bất đồng bộ, tự retry 3 lần theo exponential backoff (`2s → 4s → 8s`) và đẩy sang DLQ nếu vẫn lỗi.
- **Scheduled Cronjobs (có Redis Distributed Lock)**:
  - Hủy đơn VNPay chưa thanh toán quá hạn 15 phút & hoàn tồn kho (mỗi 5 phút).
  - Xóa cache sản phẩm khi qua ngày mới cho Promotion (`00:01`).
  - Vô hiệu hóa Voucher hết hạn (`00:05`).
  - Reindex đối soát Elasticsearch (`00:10`).
  - Dọn dẹp JWT hết hạn trong `invalidated_token` (`02:00`).
- **Bảo mật thanh toán & Đơn hàng**: Verify chữ ký VNPay `HMAC-SHA512` (constant-time), kiểm tra khớp số tiền `vnp_Amount`, chống callback trùng/trễ, tính giảm giá & phí ship ở phía server.

---

## Cấu trúc thư mục

```text
PTechStore/
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── backend-service/            # Spring Boot REST API + docker-compose hạ tầng
├── web-app/                    # Giao diện khách hàng (React)
├── admin-app/                  # Giao diện quản trị (React)
└── rag-chatbot/                # Dịch vụ AI Chatbot RAG (FastAPI)
```

---

## Hướng dẫn cài đặt & Chạy cục bộ

### Yêu cầu môi trường
- **Java 21**, **Node.js 20+ (khuyến nghị 24)**, **Python 3.11+**, **Docker & Docker Compose**.

### Bước 1: Khởi động hạ tầng (PostgreSQL, Redis, RabbitMQ, Elasticsearch)
```bash
cd backend-service
docker compose up -d
```

### Bước 2: Cấu hình biến môi trường
Tạo file `.env` trong `backend-service/` (không commit lên Git) với các khóa cần thiết:
```env
DB_PASSWORD=postgres
JWT_SIGNER_KEY=your-64-char-secret-key
RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
AWS_ACCESS_KEY=your-aws-access-key
AWS_SECRET_KEY=your-aws-secret-key
AWS_S3_BUCKET=your-bucket-name
AWS_S3_REGION=ap-southeast-1
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
VNPAY_TMN_CODE=your-vnpay-tmn-code
VNPAY_SECRET_KEY=your-vnpay-secret-key
```

Tạo file `.env` trong `rag-chatbot/` (có thể copy từ [`rag-chatbot/.env.example`](rag-chatbot/.env.example)):
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_ROUTER_MODEL=gemini-2.5-flash
GEMINI_GENERATOR_MODEL=gemini-2.5-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSION=768
GEMINI_THINKING_BUDGET=0

SPRING_BOOT_BASE_URL=http://localhost:8080/ptech
SPRING_BOOT_TIMEOUT=15.0

ELASTICSEARCH_URL=http://localhost:9200
ES_PRODUCT_INDEX=ptech_products
ES_POLICY_INDEX=ptech_policies

POSTGRES_DSN=postgresql://postgres:postgres@localhost:5432/ptech
PG_PRODUCT_TABLE=rag_product_embeddings

REDIS_URL=redis://localhost:6379/0
SESSION_TTL_SECONDS=86400
MAX_HISTORY_MESSAGES=12

LOCAL_INTENT_ROUTER_ENABLED=true
LOCAL_INTENT_MODEL_TYPE=phobert
LOCAL_INTENT_MODEL_DIR=artifacts/intent_router

APP_HOST=0.0.0.0
APP_PORT=8000
CORS_ORIGINS=["http://localhost:3000","http://localhost:8080"]
```

### Bước 3: Chạy các dịch vụ

**1. Backend Service (`http://localhost:8080/ptech`)**
```bash
cd backend-service
./mvnw spring-boot:run
# Windows PowerShell: .\mvnw.cmd spring-boot:run
```
- Swagger UI: `http://localhost:8080/ptech/swagger-ui.html`
- RabbitMQ Management: `http://localhost:15672`

**2. Customer Web App (`http://localhost:3000`)**
```bash
cd web-app
npm install
npm start
```

**3. Admin Dashboard (`http://localhost:3001`)**
```bash
cd admin-app
npm install

# Linux / macOS:
PORT=3001 npm start

# Windows PowerShell:
$env:PORT=3001; npm start
```
*(Hoặc tạo file `admin-app/.env` với dòng `PORT=3001` rồi chạy `npm start`.)*

**4. AI RAG Chatbot (`http://localhost:8000`)**
```bash
cd rag-chatbot

# Windows (chạy nhanh bằng script có sẵn):
.\start.ps1
# hoặc CMD: start.bat

# Hoặc chạy thủ công (mọi hệ điều hành):
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## Kiểm thử & CI/CD

### Chạy Unit Test Backend
```bash
cd backend-service
./mvnw test -B "-Dtest=!BackendServiceApplicationTests"
```

### Build Frontend
```bash
cd web-app && npm run build
cd admin-app && npm run build
```

Pipeline CI tại [`.github/workflows/ci.yml`](.github/workflows/ci.yml) tự động phát hiện module thay đổi và chạy kiểm thử/build tương ứng khi push lên `main`, `master`, `develop`, `feat/**` hoặc khi mở Pull Request.
