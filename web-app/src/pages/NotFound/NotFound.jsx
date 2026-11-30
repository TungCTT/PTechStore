import { Link } from "react-router-dom";
import "./NotFound.css";

export default function NotFound() {
  return (
    <div className="notfound-page">
      <div className="notfound-card">
        <div className="notfound-code">404</div>
        <h1>Không tìm thấy trang bạn yêu cầu</h1>
        <p>
          Đường dẫn có thể đã bị thay đổi, xóa hoặc bạn nhập sai địa chỉ. Hãy
          quay lại trang chủ hoặc tìm kiếm sản phẩm tại PTechStore.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="notfound-btn notfound-btn--primary">
            Về trang chủ
          </Link>
          <Link to="/category/laptop" className="notfound-btn notfound-btn--outline">
            Xem Laptop
          </Link>
          <Link to="/search" className="notfound-btn notfound-btn--outline">
            Tìm kiếm sản phẩm
          </Link>
        </div>
      </div>
    </div>
  );
}
