import "./BrandInfoAndNews.css";

export default function BrandInfoAndNews({ brandConfig }) {
  return (
    <section className="cb-info-news-grid">
      {/* Left: Highlighted Models & Brand Description */}
      <div className="cb-seo-card">
        <div className="cb-highlight-box">
          <strong>{brandConfig.highlightTitle}</strong>
          <div className="cb-highlight-tags">
            {(brandConfig.highlightTags || []).map((tag) => (
              <span key={tag} className="cb-highlight-tag">
                {tag}
              </span>
            ))}
          </div>
        </div>

        <p className="cb-seo-intro">
          <strong>{brandConfig.seoTitle}</strong> {brandConfig.seoDescription}
        </p>
      </div>

      {/* Right: Tin tức sản phẩm */}
      <div className="cb-news-card">
        <div className="cb-news-header">
          <h3>Tin tức sản phẩm</h3>
          <a href="#all-news">Xem tất cả ›</a>
        </div>

        <div className="cb-news-list">
          {(brandConfig.news || []).map((art) => (
            <a key={art.id} href={`#${art.id}`} className="cb-news-item">
              <img src={art.image} alt={art.title} />
              <h4>{art.title}</h4>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

