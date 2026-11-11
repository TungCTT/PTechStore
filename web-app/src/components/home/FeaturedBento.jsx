const BENTO_ITEMS = [
  {
    eyebrow: "Mới",
    title: "Laptop Siêu Mỏng 14″",
    price: "Từ 21.990.000đ",
    categoryKey: "laptop",
    bgClass: "bento-card--peach",
    svg: (
      <svg viewBox="0 0 300 180" aria-hidden="true" className="bento-card__art">
        <rect x="50" y="14" width="200" height="124" rx="10" fill="#1d1d1f" />
        <rect x="57" y="21" width="186" height="110" rx="4" fill="#fff" />
        <path
          d="M57 108Q108 62 158 96T243 82V127Q243 131 239 131H61Q57 131 57 127z"
          fill="#d9e8fb"
        />
        <circle cx="205" cy="56" r="16" fill="#fbf0c5" />
        <path d="M20 144h260l-14 18H34z" fill="#c9c9d1" />
        <rect x="124" y="144" width="52" height="5" rx="2.5" fill="#a9a9b3" />
      </svg>
    ),
  },
  {
    eyebrow: "Mới",
    title: "Màn Hình 27″ 4K 144Hz",
    price: "Từ 8.490.000đ",
    categoryKey: "monitor",
    bgClass: "bento-card--blue",
    svg: (
      <svg viewBox="0 0 300 180" aria-hidden="true" className="bento-card__art">
        <rect x="40" y="6" width="220" height="132" rx="10" fill="#1d1d1f" />
        <rect x="47" y="13" width="206" height="118" rx="4" fill="#fff" />
        <rect x="60" y="26" width="70" height="42" rx="6" fill="#fde1d3" />
        <rect x="140" y="26" width="100" height="42" rx="6" fill="#e4ddfa" />
        <rect x="60" y="78" width="180" height="38" rx="6" fill="#d6f1e4" />
        <path d="M130 138h40l8 28h-56z" fill="#c9c9d1" />
        <rect x="100" y="166" width="100" height="8" rx="4" fill="#a9a9b3" />
      </svg>
    ),
  },
  {
    eyebrow: "Bộ kit mới",
    title: "RAM DDR5 32GB (2×16GB)",
    price: "Từ 2.390.000đ",
    categoryKey: "ram",
    bgClass: "bento-card--lavender",
    svg: (
      <svg viewBox="0 0 300 180" aria-hidden="true" className="bento-card__art">
        <rect x="20" y="106" width="260" height="34" rx="4" fill="#2d6a4f" />
        <rect x="20" y="30" width="260" height="88" rx="10" fill="#1d1d1f" />
        <rect x="34" y="44" width="232" height="10" rx="5" fill="var(--color-primary)" />
        <rect x="34" y="68" width="232" height="4" rx="2" fill="#3a3d4b" />
        <rect x="34" y="80" width="232" height="4" rx="2" fill="#3a3d4b" />
        <rect x="34" y="92" width="232" height="4" rx="2" fill="#3a3d4b" />
        <path d="M26 150h248" stroke="#d9a53b" strokeWidth="12" strokeDasharray="5 3" />
        <rect x="140" y="140" width="10" height="20" fill="#e4ddfa" />
      </svg>
    ),
  },
  {
    eyebrow: "Mới",
    title: "Case Kính Cường Lực ATX",
    price: "Từ 1.790.000đ",
    categoryKey: "case",
    bgClass: "bento-card--yellow",
    svg: (
      <svg viewBox="0 0 300 180" aria-hidden="true" className="bento-card__art">
        <rect x="90" y="4" width="120" height="164" rx="12" fill="#1d1d1f" />
        <rect x="98" y="12" width="76" height="148" rx="6" fill="#fff" />
        <circle cx="136" cy="46" r="20" fill="#d9e8fb" />
        <circle cx="136" cy="46" r="4" fill="#1d1d1f" />
        <circle cx="136" cy="96" r="20" fill="#d9e8fb" />
        <circle cx="136" cy="96" r="4" fill="#1d1d1f" />
        <rect x="106" y="128" width="60" height="16" rx="3" fill="#fde1d3" />
        <rect x="182" y="18" width="20" height="136" rx="4" fill="#2b2d38" />
        <circle cx="192" cy="34" r="3" fill="var(--color-primary)" />
        <rect x="104" y="168" width="14" height="6" rx="2" fill="#1d1d1f" />
        <rect x="182" y="168" width="14" height="6" rx="2" fill="#1d1d1f" />
      </svg>
    ),
  },
];

export default function FeaturedBento({ onSelectCategory }) {
  const handleExplore = (event, categoryKey) => {
    event.preventDefault();
    if (onSelectCategory) onSelectCategory(categoryKey);
    const catalogEl = document.getElementById("san-pham");
    if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section aria-labelledby="moi" className="container section-block">
      <div className="section-header">
        <h2 id="moi" className="section-title">
          Sản phẩm mới nhất. <span>Đủ cấu hình, đủ ngân sách.</span>
        </h2>
      </div>

      <div className="bento-grid">
        {BENTO_ITEMS.map((item) => (
          <article key={item.title} className={`bento-card ${item.bgClass}`}>
            <p className="bento-card__eyebrow">{item.eyebrow}</p>
            <h3 className="bento-card__title">{item.title}</h3>
            <p className="bento-card__price">{item.price}</p>
            <a
              href="#san-pham"
              className="bento-card__cta"
              onClick={(event) => handleExplore(event, item.categoryKey)}
            >
              Xem ngay
            </a>
            {item.svg}
          </article>
        ))}
      </div>
    </section>
  );
}
