const USE_CASES = [
  {
    title: "Chơi game",
    desc: "CPU mạnh, card đồ họa rời và màn hình tần số quét cao cho khung hình mượt.",
    specs: "Màn hình 144Hz+ · VGA 12GB+",
    categoryKey: "gpu",
    iconBg: "var(--pastel-lavender)",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2L15 13H9l-1.8 2A3 3 0 0 1 2 13v-1a4 4 0 0 1 4-4z" />
        <path d="M8 10v2.5M6.8 11.2h2.4M16 10.5v.1M18 12.5v.1" />
      </svg>
    ),
  },
  {
    title: "Đồ họa & dựng phim",
    desc: "RAM lớn, ổ NVMe nhanh và màn hình hiển thị màu chuẩn để làm việc liền mạch.",
    specs: "RAM 32GB+ · Màn hình chuẩn màu",
    categoryKey: "monitor",
    iconBg: "var(--pastel-peach)",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l9 5-9 5-9-5z" />
        <path d="M3 13l9 5 9-5" />
      </svg>
    ),
  },
  {
    title: "Học tập & văn phòng",
    desc: "Laptop mỏng nhẹ, pin bền, đủ nhanh cho tài liệu, họp trực tuyến và nhiều tab.",
    specs: "Laptop 14″ · RAM 16GB",
    categoryKey: "laptop",
    iconBg: "var(--pastel-mint)",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h11" />
      </svg>
    ),
  },
  {
    title: "Lập trình",
    desc: "CPU nhiều nhân, RAM dư dả cho máy ảo và container, ổ cứng đủ rộng cho dự án.",
    specs: "8 nhân+ · RAM 32GB · SSD 1TB",
    categoryKey: "cpu",
    iconBg: "var(--pastel-blue)",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14" />
      </svg>
    ),
  },
];

export default function UseCaseSection({ onSelectCategory }) {
  const handleSelect = (event, categoryKey) => {
    event.preventDefault();
    if (onSelectCategory) onSelectCategory(categoryKey);
    const catalogEl = document.getElementById("san-pham");
    if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section aria-labelledby="nhu-cau" className="container section-block">
      <div className="section-header">
        <h2 id="nhu-cau" className="section-title">
          Chọn theo nhu cầu. <span>Gợi ý cấu hình cho từng cách dùng.</span>
        </h2>
      </div>

      <div className="usecase-grid">
        {USE_CASES.map((item) => (
          <article key={item.title} className="usecase-card">
            <div className="usecase-card__icon" style={{ background: item.iconBg }}>
              {item.icon}
            </div>
            <h3 className="usecase-card__title">{item.title}</h3>
            <p className="usecase-card__desc">{item.desc}</p>
            <p className="usecase-card__specs">{item.specs}</p>
            <a
              href="#san-pham"
              className="usecase-card__link"
              onClick={(event) => handleSelect(event, item.categoryKey)}
            >
              Xem cấu hình gợi ý →
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
