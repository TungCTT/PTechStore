const CATEGORIES = [
  {
    id: "laptop",
    key: "laptop",
    label: "Laptop",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="24" y="8" width="72" height="48" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <rect x="30" y="14" width="60" height="36" rx="2" fill="#d9e8fb" />
        <path d="M10 62h100l-7 9H17z" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "cpu",
    key: "cpu",
    label: "CPU",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path
          d="M46 6v10M60 6v10M74 6v10M46 64v10M60 64v10M74 64v10M26 26h10M26 40h10M26 54h10M84 26h10M84 40h10M84 54h10"
          stroke="#1d1d1f"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <rect x="36" y="16" width="48" height="48" rx="6" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <rect x="48" y="28" width="24" height="24" rx="3" fill="#e4ddfa" stroke="#1d1d1f" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "ram",
    key: "ram",
    label: "RAM",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="8" y="22" width="104" height="38" rx="4" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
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
  },
  {
    id: "man-hinh",
    key: "monitor",
    label: "Màn Hình",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="18" y="6" width="84" height="52" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <rect x="24" y="12" width="72" height="40" rx="2" fill="#fbf0c5" />
        <path d="M52 58l-4 12h24l-4-12z" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M40 72h40" stroke="#1d1d1f" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "case",
    key: "case",
    label: "Case",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="38" y="4" width="44" height="70" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <rect x="44" y="10" width="32" height="46" rx="2" fill="#fde1d3" />
        <circle cx="60" cy="26" r="9" fill="#fff" stroke="#1d1d1f" strokeWidth="2" />
        <circle cx="60" cy="44" r="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2" />
        <circle cx="60" cy="65" r="3" fill="#1d1d1f" />
        <path d="M44 77h6M70 77h6" stroke="#1d1d1f" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "linh-kien",
    key: "gpu",
    label: "Card Đồ Họa",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="6" y="18" width="6" height="42" rx="1.5" fill="#e8e8ed" stroke="#1d1d1f" strokeWidth="2" />
        <rect x="12" y="22" width="100" height="34" rx="5" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <circle cx="42" cy="39" r="12" fill="#d9e8fb" stroke="#1d1d1f" strokeWidth="2" />
        <circle cx="82" cy="39" r="12" fill="#d9e8fb" stroke="#1d1d1f" strokeWidth="2" />
        <circle cx="42" cy="39" r="3" fill="#1d1d1f" />
        <circle cx="82" cy="39" r="3" fill="#1d1d1f" />
        <path d="M30 61h60" stroke="#d9a53b" strokeWidth="4" strokeDasharray="3 2" />
      </svg>
    ),
  },
  {
    id: "o-cung",
    key: "ssd",
    label: "Ổ Cứng SSD",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <rect x="22" y="10" width="76" height="52" rx="8" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <rect x="32" y="20" width="38" height="11" rx="2" fill="#e4ddfa" />
        <circle cx="86" cy="26" r="3" fill="#1d1d1f" />
        <path d="M32 44h56M32 52h30" stroke="#c9c9d1" strokeWidth="3" strokeLinecap="round" />
        <rect x="44" y="62" width="32" height="9" rx="1.5" fill="#d9a53b" />
      </svg>
    ),
  },
  {
    id: "tan-nhiet",
    key: "cooling",
    label: "Tản Nhiệt & Nguồn",
    svg: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <circle cx="60" cy="40" r="33" fill="#fff" stroke="#1d1d1f" strokeWidth="2.5" />
        <g fill="#d6f1e4" stroke="#1d1d1f" strokeWidth="2">
          <ellipse cx="60" cy="24" rx="8" ry="14" />
          <ellipse cx="60" cy="24" rx="8" ry="14" transform="rotate(120 60 40)" />
          <ellipse cx="60" cy="24" rx="8" ry="14" transform="rotate(240 60 40)" />
        </g>
        <circle cx="60" cy="40" r="5" fill="#1d1d1f" />
      </svg>
    ),
  },
];

export default function CategoryNav({ activeCategory, onSelectCategory }) {
  const handleClick = (event, categoryKey) => {
    if (onSelectCategory) {
      event.preventDefault();
      onSelectCategory(categoryKey);
      const catalogEl = document.getElementById("san-pham");
      if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <nav aria-label="Danh mục sản phẩm" className="container category-nav">
      {CATEGORIES.map((cat) => {
        const isActive = activeCategory === cat.key;
        return (
          <a
            key={cat.id}
            id={cat.id}
            href={`#san-pham`}
            className={`category-nav__item${isActive ? " category-nav__item--active" : ""}`}
            onClick={(event) => handleClick(event, cat.key)}
          >
            <div className="category-nav__thumb">{cat.svg}</div>
            <span className="category-nav__label">{cat.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
