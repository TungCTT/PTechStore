import { CartIcon } from "../common/Icons/Icons";
import "./ProductCard.css";

const CATEGORY_ART = {
  laptop: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="24" y="8" width="72" height="48" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <rect x="30" y="14" width="60" height="36" rx="2" fill="#d9e8fb" />
      <path d="M10 62h100l-7 9H17z" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  ),
  cpu: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <path
        d="M46 6v10M60 6v10M74 6v10M46 64v10M60 64v10M74 64v10M26 26h10M26 40h10M26 54h10M84 26h10M84 40h10M84 54h10"
        stroke="#1d1d1f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="36" y="16" width="48" height="48" rx="6" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <rect x="48" y="28" width="24" height="24" rx="3" fill="#e4ddfa" stroke="#1d1d1f" strokeWidth="2" />
    </svg>
  ),
  ram: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="8" y="22" width="104" height="38" rx="4" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <g fill="#d6f1e4" stroke="#1d1d1f" strokeWidth="1.8">
        <rect x="16" y="29" width="12" height="16" rx="2" />
        <rect x="32" y="29" width="12" height="16" rx="2" />
        <rect x="48" y="29" width="12" height="16" rx="2" />
        <rect x="64" y="29" width="12" height="16" rx="2" />
        <rect x="80" y="29" width="12" height="16" rx="2" />
        <rect x="96" y="29" width="10" height="16" rx="2" />
      </g>
      <path d="M13 64h94" stroke="#d9a53b" strokeWidth="5" strokeDasharray="3 2" />
    </svg>
  ),
  monitor: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="18" y="6" width="84" height="52" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <rect x="24" y="12" width="72" height="40" rx="2" fill="#fbf0c5" />
      <path d="M52 58l-4 12h24l-4-12z" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M40 72h40" stroke="#1d1d1f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  gpu: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="6" y="18" width="6" height="42" rx="1.5" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2" />
      <rect x="12" y="22" width="100" height="34" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <circle cx="42" cy="39" r="12" fill="#d9e8fb" stroke="#1d1d1f" strokeWidth="2" />
      <circle cx="82" cy="39" r="12" fill="#d9e8fb" stroke="#1d1d1f" strokeWidth="2" />
      <circle cx="42" cy="39" r="3" fill="#1d1d1f" />
      <circle cx="82" cy="39" r="3" fill="#1d1d1f" />
      <path d="M30 61h60" stroke="#d9a53b" strokeWidth="4" strokeDasharray="3 2" />
    </svg>
  ),
  ssd: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="22" y="10" width="76" height="52" rx="8" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <rect x="32" y="20" width="38" height="11" rx="2" fill="#e4ddfa" />
      <circle cx="86" cy="26" r="3" fill="#1d1d1f" />
      <path d="M32 44h56M32 52h30" stroke="#c9c9d1" strokeWidth="3" strokeLinecap="round" />
      <rect x="44" y="62" width="32" height="9" rx="1.5" fill="#d9a53b" />
    </svg>
  ),
  case: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect x="38" y="4" width="44" height="70" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <rect x="44" y="10" width="32" height="46" rx="2" fill="#fde1d3" />
      <circle cx="60" cy="26" r="9" fill="#fff" stroke="#1d1d1f" strokeWidth="2" />
      <circle cx="60" cy="44" r="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2" />
      <circle cx="60" cy="65" r="3" fill="#1d1d1f" />
    </svg>
  ),
  cooling: (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <circle cx="60" cy="40" r="33" fill="#fff" stroke="#1d1d1f" strokeWidth="2.4" />
      <g fill="#d6f1e4" stroke="#1d1d1f" strokeWidth="2">
        <ellipse cx="60" cy="24" rx="8" ry="14" />
        <ellipse cx="60" cy="24" rx="8" ry="14" transform="rotate(120 60 40)" />
        <ellipse cx="60" cy="24" rx="8" ry="14" transform="rotate(240 60 40)" />
      </g>
      <circle cx="60" cy="40" r="5" fill="#1d1d1f" />
    </svg>
  ),
};

export function formatVND(value) {
  return `${value.toLocaleString("vi-VN")}đ`;
}

export default function ProductCard({ product, dense = false, onAddToCart }) {
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <article className={`product-card${dense ? " product-card--dense" : ""}`}>
      <div className="product-card__media">
        <div className="product-card__badges">
          {discountPercent > 0 && (
            <span className="product-card__badge product-card__badge--sale">
              -{discountPercent}%
            </span>
          )}
          <span className="product-card__badge product-card__badge--stock">
            {product.stockLabel || "Sẵn hàng"}
          </span>
        </div>

        <div className="product-card__art">
          {CATEGORY_ART[product.category] || CATEGORY_ART.laptop}
        </div>
      </div>

      <div className="product-card__body">
        <p className="product-card__brand">{product.brand}</p>
        <h3 className="product-card__title">{product.name}</h3>

        <ul className="product-card__specs" aria-label="Thông số chính">
          {product.specs.map((spec) => (
            <li key={spec} className="product-card__spec">
              {spec}
            </li>
          ))}
        </ul>

        <div className="product-card__footer">
          <div className="product-card__pricing">
            <span className="product-card__price">{formatVND(product.price)}</span>
            {product.originalPrice && (
              <span className="product-card__old-price">{formatVND(product.originalPrice)}</span>
            )}
          </div>

          <button
            type="button"
            className="product-card__cart-btn"
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
            onClick={() => onAddToCart?.(product)}
          >
            <CartIcon size={16} />
            <span>Chọn mua</span>
          </button>
        </div>
      </div>
    </article>
  );
}
