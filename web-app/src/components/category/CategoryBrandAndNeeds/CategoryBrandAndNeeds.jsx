import { LAPTOP_BRANDS } from "../categoryData";
import VoucherShowcaseSection from "../VoucherShowcaseSection/VoucherShowcaseSection";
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

      {/* Ưu đãi & voucher (dữ liệu thật từ hệ thống) */}
      <VoucherShowcaseSection onNotify={onNotify} />
    </div>
  );
}
