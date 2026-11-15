import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../../hooks/useAuth";
import MegaMenu, { MegaMenuFlyout } from "../MegaMenu/MegaMenu";
import { HERO_SLIDES } from "../megaMenuData";
import "./HeroSection.css";

export default function HeroSection() {
  const { isAuthenticated, user } = useAuth();
  const [activeMegaItemId, setActiveMegaItemId] = useState(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isSliderHovered, setIsSliderHovered] = useState(false);

  const totalSlides = HERO_SLIDES.length;
  const currentSlide = HERO_SLIDES[activeSlideIdx] || HERO_SLIDES[0];

  const handlePrevSlide = () => {
    setActiveSlideIdx((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNextSlide = () => {
    setActiveSlideIdx((prev) => (prev + 1) % totalSlides);
  };

  useEffect(() => {
    if (totalSlides <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % totalSlides);
    }, 4000);
    return () => clearInterval(timer);
  }, [totalSlides, activeSlideIdx]);

  return (
    <section
      className="home-hero-wrap container"
      onMouseLeave={() => setActiveMegaItemId(null)}
    >
      <div className="home-hero-grid">
        {/* ---------- LEFT COLUMN: MEGA MENU SIDEBAR ---------- */}
        <div className="home-hero-left">
          <MegaMenu
            activeItemId={activeMegaItemId}
            onHoverItem={setActiveMegaItemId}
            onSelectItem={() => setActiveMegaItemId(null)}
          />
        </div>

        {/* ---------- CENTER & RIGHT AREA (OR MEGA MENU FLYOUT) ---------- */}
        <div className="home-hero-content-zone">
          {activeMegaItemId ? (
            <MegaMenuFlyout
              activeItemId={activeMegaItemId}
              onClose={() => setActiveMegaItemId(null)}
            />
          ) : (
            <div className="home-hero-main-right">
              {/* ---------- CENTER COLUMN: SLIDER + 3 SUB-BANNERS ---------- */}
              <div className="home-hero-center">
                <div
                  className={`hero-slider-card ${
                    isSliderHovered ? "is-hovered" : ""
                  }`}
                  onMouseEnter={() => setIsSliderHovered(true)}
                  onMouseLeave={() => setIsSliderHovered(false)}
                >
                  {/* Top Slide Tabs */}
                  <div className="hero-slider-tabs">
                    {HERO_SLIDES.map((s, idx) => {
                      const isActive = idx === activeSlideIdx;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          className={`hero-slider-tab ${
                            isActive ? "is-active" : ""
                          }`}
                          onClick={() => setActiveSlideIdx(idx)}
                        >
                          <strong>{s.tabTop}</strong>
                          <span>{s.tabSub}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Main Slide Stage */}
                  <div className="hero-slide-stage">
                    <button
                      type="button"
                      className="hero-slide-nav hero-slide-nav--prev"
                      onClick={handlePrevSlide}
                      aria-label="Slide trước"
                    >
                      ‹
                    </button>

                    <div className="hero-slide-visual">
                      <span className="hero-slide-brand">{currentSlide.brand}</span>
                      <img src={currentSlide.image} alt={currentSlide.title} />
                    </div>

                    <div className="hero-slide-info">
                      <h2 className="hero-slide-title">{currentSlide.title}</h2>
                      <p className="hero-slide-price">{currentSlide.priceText}</p>

                      <div className="hero-slide-perks">
                        {currentSlide.perks.map((perk, idx) => (
                          <div key={idx} className="hero-slide-perk">
                            <span>{perk.top}</span>
                            <strong>{perk.big}</strong>
                          </div>
                        ))}
                      </div>

                      <p className="hero-slide-student">{currentSlide.studentNote}</p>

                      <Link to={currentSlide.ctaLink} className="hero-slide-cta">
                        MUA NGAY
                      </Link>
                    </div>

                    <button
                      type="button"
                      className="hero-slide-nav hero-slide-nav--next"
                      onClick={handleNextSlide}
                      aria-label="Slide tiếp theo"
                    >
                      ›
                    </button>
                  </div>
                </div>

                {/* Bottom 3 Mini Promo Banners */}
                <div className="hero-subbanners-grid">
                  <Link
                    to="/category/dien-thoai/apple"
                    className="hero-subbanner hero-subbanner--dark"
                  >
                    <strong> WATCH SERIES 12</strong>
                    <span className="hero-subbanner-pill">Mua ngay</span>
                  </Link>

                  <Link
                    to="/category/dien-thoai/samsung"
                    className="hero-subbanner hero-subbanner--light"
                  >
                    <span className="hero-sub-brand">SAMSUNG</span>
                    <strong>Galaxy A18 | A08</strong>
                    <span className="hero-sub-price">Giá chỉ từ 4.28 Triệu</span>
                  </Link>

                  <Link
                    to="/category/laptop"
                    className="hero-subbanner hero-subbanner--pink"
                  >
                    <span className="hero-sub-tag">ƯU ĐÃI TỰU TRƯỜNG</span>
                    <strong>LAPTOP Giảm thêm 1 Triệu</strong>
                    <span className="hero-sub-cta">Mua Ngay ›</span>
                  </Link>
                </div>
              </div>

              {/* ---------- RIGHT COLUMN: SMEMBER & PRIVILEGES ---------- */}
              <div className="home-hero-right">
                {/* Smember Card */}
                <div className="hero-smember-card">
                  <div className="hero-smember-top">
                    <span className="hero-smember-mascot">🤖</span>
                    <strong>
                      {isAuthenticated
                        ? `Xin chào, ${user?.fullName || "Smember"}!`
                        : "Chào mừng bạn đến với PTechStore"}
                    </strong>
                  </div>
                  <p className="hero-smember-desc">
                    Nhập hội thành viên Smember để không bỏ lỡ các ưu đãi hấp dẫn.
                  </p>
                  {!isAuthenticated && (
                    <div className="hero-smember-auth">
                      <Link to="/login">Đăng nhập</Link>
                      <span>hoặc</span>
                      <Link to="/register">Đăng ký</Link>
                    </div>
                  )}
                  <Link to="/account" className="hero-smember-perks-link">
                    <span>🎁 Xem ưu đãi Smember</span>
                    <span>›</span>
                  </Link>
                </div>

                {/* Scrollable Privileges List */}
                <div className="hero-privileges-card">
                  <div className="hero-priv-scroll">
                    <div className="hero-priv-group">
                      <div className="hero-priv-heading">Ưu đãi cho giáo dục</div>
                      <Link to="/category/laptop" className="hero-priv-item">
                        <span>🎓</span>
                        <span>
                          Đăng ký <strong>nhận ưu đãi</strong>
                        </span>
                      </Link>
                      <Link to="/category/laptop" className="hero-priv-item">
                        <span>🎓</span>
                        <span>
                          Deal hot <strong>học sinh sinh viên</strong>
                        </span>
                      </Link>
                      <Link to="/category/laptop" className="hero-priv-item">
                        <span>🎓</span>
                        <span>
                          <strong>Laptop</strong> ưu đãi khủng
                        </span>
                      </Link>
                    </div>

                    <div className="hero-priv-group">
                      <div className="hero-priv-heading">Thu cũ lên đời giá hời</div>
                      <Link to="/category/dien-thoai" className="hero-priv-item">
                        <span>📱</span>
                        <span>
                          <strong>Định giá máy</strong> chuyên sâu
                        </span>
                        <em className="hero-priv-badge">Mới</em>
                      </Link>
                      <Link to="/category/dien-thoai/apple" className="hero-priv-item">
                        <span>🔄</span>
                        <span>
                          iPhone trợ giá <strong>đến 5 triệu</strong>
                        </span>
                      </Link>
                      <Link
                        to="/category/dien-thoai/samsung"
                        className="hero-priv-item"
                      >
                        <span>🔄</span>
                        <span>
                          Samsung trợ giá <strong>đến 6 triệu</strong>
                        </span>
                      </Link>
                    </div>

                    <div className="hero-priv-group">
                      <div className="hero-priv-heading">
                        Khách hàng doanh nghiệp (B2B)
                      </div>
                      <Link to="/category/laptop" className="hero-priv-item">
                        <span>💼</span>
                        <span>
                          Đăng ký <strong>S-Business</strong> chiết khấu cao
                        </span>
                      </Link>
                    </div>
                  </div>

                  <Link to="/category/laptop" className="hero-priv-bottom-banner">
                    <span>HÀNG MỚI ĐỔ BỘ GIẢM ĐẾN</span>
                    <strong>50%</strong>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

