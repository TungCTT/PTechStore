import { ACCESSORIES, BUNDLE_DEALS, formatVND } from "../productDetailData";
import "./ProductBundlesAndAccessories.css";

export default function ProductBundlesAndAccessories({
  bundleDeals = BUNDLE_DEALS,
  accessories = ACCESSORIES,
  onNotify,
}) {
  return (
    <>
      {/* Mua kèm giá sốc */}
      <div className="pdp-bundle-box">
        <div className="pdp-bundle-header">
          <div className="pdp-bundle-title">
            <span>🔥</span>
            <strong>Mua kèm giá sốc</strong>
          </div>
          <a href="#bundles" className="pdp-link-more">
            Xem tất cả ›
          </a>
        </div>

        <div className="pdp-bundle-grid">
          {bundleDeals.map((deal) => (
            <div key={deal.id} className="pdp-bundle-card">
              <img src={deal.image} alt={deal.title} />
              <div className="pdp-bundle-info">
                <h4>{deal.title}</h4>
                <div className="pdp-bundle-foot">
                  <span className="pdp-bundle-discount">{deal.discount}</span>
                  <button
                    type="button"
                    className="pdp-bundle-add"
                    onClick={() => onNotify?.(`Đã chọn ưu đãi: ${deal.title}`)}
                  >
                    Chọn thêm +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="pdp-carousel-dots">
          <span className="is-active" />
          <span />
        </div>
      </div>

      {/* Phụ kiện mua cùng */}
      <div className="pdp-accessories-box">
        <h3 className="pdp-accessories-heading">Phụ kiện mua cùng</h3>
        <div className="pdp-accessories-grid">
          {accessories.map((acc) => (
            <div key={acc.id} className="pdp-acc-card">
              <img src={acc.image} alt={acc.name} />
              <div className="pdp-acc-info">
                <h4>{acc.name}</h4>
                {false && <p className="pdp-acc-smember">{acc.smemberText}</p>}
                <div className="pdp-acc-foot">
                  <div className="pdp-acc-prices">
                    <span className="pdp-acc-price">{formatVND(acc.price)}</span>
                    {acc.oldPrice && (
                      <span className="pdp-acc-old">{formatVND(acc.oldPrice)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="pdp-acc-add"
                    onClick={() =>
                      onNotify?.(`Đã thêm "${acc.name}" vào giỏ hàng!`)
                    }
                  >
                    Thêm vào giỏ +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

