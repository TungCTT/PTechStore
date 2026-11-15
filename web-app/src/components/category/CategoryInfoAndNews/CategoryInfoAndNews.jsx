import { useState } from "react";
import { NEWS_ARTICLES, SEO_TOC } from "../categoryData";
import "./CategoryInfoAndNews.css";

export default function CategoryInfoAndNews() {
  const [tocOpen, setTocOpen] = useState(true);

  return (
    <section className="cat-info-news-grid">
      {/* Left: SEO Article & Table of Contents */}
      <div className="cat-seo-card">
        <div className="cat-highlight-row">
          <strong>Laptop nổi bật:</strong>
          <span className="cat-highlight-tag">Macbook Neo</span>
        </div>

        <p className="cat-seo-intro">
          <strong>Máy tính laptop</strong> là thiết bị công nghệ được rất nhiều người dùng
          yêu thích và chọn lựa nhờ vào tính tiện lợi, đáp ứng tốt nhu cầu học tập, làm
          việc và giải trí của nhiều người dùng. Hiện nay, các thương hiệu máy tính xách
          tay không ngừng cải tiến sản phẩm để mang lại một dòng laptop mini giá rẻ mỏng
          nhẹ, có hiệu năng mạnh mẽ, thời lượng pin tốt đặc biệt là có một giá thành vô
          cùng hợp lý.
        </p>

        <div className="cat-toc-box">
          <button
            type="button"
            className="cat-toc-header"
            onClick={() => setTocOpen((prev) => !prev)}
          >
            <span>Nội dung chính</span>
            <span>{tocOpen ? "∧" : "∨"}</span>
          </button>

          {tocOpen && (
            <ul className="cat-toc-list">
              {SEO_TOC.map((item) => (
                <li
                  key={item.id}
                  className={item.level === 2 ? "cat-toc-sub" : "cat-toc-main"}
                >
                  <a href={`#sec-${item.id}`}>{item.text}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right: Tin tức sản phẩm */}
      <div className="cat-news-card">
        <div className="cat-news-header">
          <h3>Tin tức sản phẩm</h3>
          <a href="#all-news">Xem tất cả ›</a>
        </div>

        <div className="cat-news-list">
          {NEWS_ARTICLES.map((art) => (
            <a key={art.id} href={`#${art.id}`} className="cat-news-item">
              <img src={art.image} alt={art.title} />
              <h4>{art.title}</h4>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

