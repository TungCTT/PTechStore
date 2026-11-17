import { PROMO_BANNERS } from "../categoryData";
import "./CategoryBanners.css";

export default function CategoryBanners({ banners = PROMO_BANNERS }) {
  return (
    <div className="cat-banners-grid">
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="cat-banner-card"
          style={{ background: banner.bgGradient }}
        >
          <div className="cat-banner-left">
            <span className="cat-banner-brand">{banner.brand}</span>
            <h3 className="cat-banner-title">{banner.title}</h3>
            <span className="cat-banner-price">{banner.priceLabel}</span>
          </div>

          <div className="cat-banner-center">
            <img src={banner.image} alt={banner.title} />
          </div>

          <div className="cat-banner-right">
            <div className="cat-banner-deals">
              <div className="cat-banner-deal-item">
                <span>Trợ giá lên đời</span>
                <strong>Đến {banner.tradeInAmount}</strong>
              </div>
              <div className="cat-banner-deal-sep" />
              <div className="cat-banner-deal-item">
                <span>S-Student | S-Teacher</span>
                <strong>Giảm thêm đến {banner.studentAmount}</strong>
              </div>
            </div>
            <div className="cat-banner-foot">
              <span>{banner.installmentText}</span>
              <span className="cat-banner-cta">MUA NGAY</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

