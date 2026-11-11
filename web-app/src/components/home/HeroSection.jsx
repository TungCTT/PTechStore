export default function HeroSection() {
  return (
    <section id="cua-hang" className="container home-hero">
      <h1 className="home-hero__title">
        Cửa Hàng<span>.</span>
      </h1>

      <svg
        viewBox="0 0 140 140"
        width="132"
        height="132"
        aria-hidden="true"
        className="home-hero__chip-svg"
      >
        <g stroke="#1d1d1f" strokeWidth="5" strokeLinecap="round">
          <path d="M48 10v18M70 10v18M92 10v18M48 112v18M70 112v18M92 112v18M10 48h18M10 70h18M10 92h18M112 48h18M112 70h18M112 92h18" />
        </g>
        <rect x="28" y="28" width="84" height="84" rx="18" fill="var(--color-primary)" />
        <rect x="48" y="48" width="44" height="44" rx="9" fill="#ffffff" />
        <circle cx="70" cy="70" r="8" fill="var(--color-primary)" />
      </svg>

      <div className="home-hero__lead">
        <p className="home-hero__subtitle">
          Laptop và linh kiện chính hãng. Chọn đúng, build chuẩn.
        </p>
        <a id="tu-van" href="#build" className="home-hero__cta">
          Bạn cần nhận tư vấn?
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12L12 4M5.5 4H12v6.5" />
          </svg>
        </a>
      </div>
    </section>
  );
}
