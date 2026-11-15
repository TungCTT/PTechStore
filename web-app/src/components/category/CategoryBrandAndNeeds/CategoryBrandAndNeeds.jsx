import { LAPTOP_BRANDS, VOUCHERS } from "../categoryData";
import "./CategoryBrandAndNeeds.css";

export default function CategoryBrandAndNeeds({
  categoryTitle = "Máy tính laptop",
  brands = LAPTOP_BRANDS,
  selectedBrand = "all",
  onSelectBrand,
  onNotify,
}) {
  return (
    <div className="cat-brand-needs-wrap">
      {/* Thương hiệu trong danh mục */}
      <div className="cat-block">
        <h2 className="cat-section-title">{categoryTitle}</h2>
        <div className="cat-brands-list">
          {brands.map((b) => {
            const isActive = selectedBrand === b.id;
            return (
              <button
                key={b.id}
                type="button"
                className={`cat-brand-pill ${isActive ? "is-active" : ""}`}
                onClick={() => onSelectBrand?.(b.id)}
                style={{
                  color: isActive ? "#d70018" : b.color || "#1e293b",
                  fontWeight: b.fontWeight || 700,
                  fontStyle: b.fontStyle || "normal",
                  letterSpacing: b.letterSpacing || "normal",
                }}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ưu đãi & voucher */}
      <div className="cat-block">
        <div className="cat-head-between">
          <h3 className="cat-subsection-title">Ưu đãi &amp; voucher</h3>
          <a href="#vouchers" className="cat-view-all-link">
            Xem tất cả ›
          </a>
        </div>
        <div className="cat-vouchers-row">
          {VOUCHERS.map((v) => (
            <div key={v.id} className="cat-voucher-ticket">
              <div className="cat-voucher-left">
                <span>Giảm</span>
                <strong>{v.percent}</strong>
              </div>
              <div className="cat-voucher-mid">
                <h4>{v.title}</h4>
                <p>{v.desc}</p>
                <span>Thời hạn thu thập: {v.expiry}</span>
              </div>
              <div className="cat-voucher-right">
                <button
                  type="button"
                  className="cat-voucher-btn"
                  onClick={() => onNotify?.(`Đã thu thập "${v.title}" thành công!`)}
                >
                  Thu thập
                </button>
                <a href="#rule">Xem thể lệ</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
