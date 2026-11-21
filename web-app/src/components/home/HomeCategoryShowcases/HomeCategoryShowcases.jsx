import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatVND,
  mapApiProductToCard,
} from "../../category/categoryData";
import { ALL_15_CATEGORIES } from "../megaMenuData";
import { getAllProducts } from "../../../services/productService";
import "./HomeCategoryShowcases.css";

const CORE_SUBCATS = ALL_15_CATEGORIES.filter((c) => c.group === "core");
const STORAGE_POWER_COOL_SUBCATS = ALL_15_CATEGORIES.filter(
  (c) => c.group === "storage-power-cool"
);
const GEAR_SUBCATS = ALL_15_CATEGORIES.filter((c) => c.group === "gear");

function ShowcaseProductCard({ item, isLiked, onToggleLike }) {
  return (
    <article className="hcs-card">
      <div className="hcs-card__badges">
        <span className="hcs-badge-discount">
          Giảm {item.discountPercent || 10}%
        </span>
        <span className="hcs-badge-installment">Trả góp 0%</span>
      </div>

      <Link to={`/products/${item.id}`} className="hcs-card__thumb">
        <img src={item.image} alt={item.name} loading="lazy" />
      </Link>

      <div className="hcs-card__specs">
        <div className="hcs-spec-pills">
          <span>{item.cpuTag || "Chính hãng"}</span>
          <span>{item.gpuTag || "Mới 100%"}</span>
        </div>
        <div className="hcs-spec-bold">
          {item.specLine || "Bảo hành chính hãng"}
        </div>
      </div>

      <h3 className="hcs-card__title">
        <Link to={`/products/${item.id}`}>{item.name}</Link>
      </h3>

      <div className="hcs-card__prices">
        <strong className="hcs-price-now">{formatVND(item.price)}</strong>
        {item.oldPrice > item.price && (
          <span className="hcs-price-old">{formatVND(item.oldPrice)}</span>
        )}
      </div>

      {false && (
        <div className="hcs-student-tag">
          {item.isLaptop
            ? `P-Student giảm thêm ${formatVND(item.studentDiscount || 500000)}`
            : `P-Member giảm thêm ${formatVND(Math.round((item.price || 0) * 0.01))}`}
        </div>
      )}

      <div className="hcs-promo-note">
        Giảm thêm 5% tối đa 200.000đ khi mua kèm linh kiện &amp; Gear tại PTechStore
      </div>

      <div className="hcs-card__foot">
        <div className="hcs-foot-left">
          <span className="hcs-fast-pill">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <rect x="1" y="3" width="15" height="13" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
            <strong>2 Giờ</strong>
          </span>
          <span className="hcs-rating">
            <em>★</em> {item.rating || 5}
          </span>
        </div>

        <button
          type="button"
          className={`hcs-like-btn ${isLiked ? "is-liked" : ""}`}
          onClick={() => onToggleLike(item.id)}
          aria-label="Yêu thích"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={isLiked ? "#d70018" : "none"}
            stroke={isLiked ? "#d70018" : "#2563eb"}
            strokeWidth="2"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>
    </article>
  );
}

export default function HomeCategoryShowcases() {
  const [allProducts, setAllProducts] = useState([]);
  const [likedIds, setLikedIds] = useState({});
  const [activeCoreTab, setActiveCoreTab] = useState("all");
  const [activeStorageTab, setActiveStorageTab] = useState("all");
  const [activeGearTab, setActiveGearTab] = useState("all");

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((res) => {
        if (active && Array.isArray(res)) {
          setAllProducts(res);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Khối 1: LAPTOP CHÍNH HÃNG
  const laptopCards = useMemo(() => {
    const laptops = allProducts.filter(
      (p) => (p.category?.slug || "").toLowerCase() === "laptop"
    );
    return laptops.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // Khối 2: LINH KIỆN CỐT LÕI (CPU, Mainboard, VGA, RAM)
  const coreCards = useMemo(() => {
    const tabSlugsMap = {
      all: new Set(["cpu", "main", "mainboard", "vga", "graphics-card", "ram"]),
      cpu: new Set(["cpu"]),
      main: new Set(["main", "mainboard"]),
      vga: new Set(["vga", "graphics-card"]),
      ram: new Set(["ram"]),
    };
    const allowed = tabSlugsMap[activeCoreTab] || tabSlugsMap.all;
    const list = allProducts.filter((p) =>
      allowed.has((p.category?.slug || "").toLowerCase())
    );
    return list.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts, activeCoreTab]);

  // Khối 3: LƯU TRỮ, CASE, NGUỒN & TẢN NHIỆT
  const storagePowerCoolCards = useMemo(() => {
    const tabSlugsMap = {
      all: new Set([
        "o-cung-ssd",
        "o-cung-hdd",
        "o-cung",
        "case",
        "case-may-tinh",
        "nguon",
        "nguon-may-tinh",
        "tan-nhiet-cpu",
        "tan-nhiet-case",
        "tan-nhiet",
      ]),
      storage: new Set(["o-cung-ssd", "o-cung-hdd", "o-cung"]),
      "case-psu": new Set(["case", "case-may-tinh", "nguon", "nguon-may-tinh"]),
      cooling: new Set(["tan-nhiet-cpu", "tan-nhiet-case", "tan-nhiet"]),
    };
    const allowed = tabSlugsMap[activeStorageTab] || tabSlugsMap.all;
    const list = allProducts.filter((p) =>
      allowed.has((p.category?.slug || "").toLowerCase())
    );
    return list.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts, activeStorageTab]);

  // Khối 4: MÀN HÌNH MÁY TÍNH
  const monitorCards = useMemo(() => {
    const monitors = allProducts.filter((p) => {
      const s = (p.category?.slug || "").toLowerCase();
      return s === "man-hinh" || s === "monitor";
    });
    return monitors.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // Khối 5: GAMING GEAR (Chuột, Bàn phím, Tai nghe)
  const gearCards = useMemo(() => {
    const tabSlugsMap = {
      all: new Set(["chuot", "chuot-may-tinh", "ban-phim", "tai-nghe"]),
      chuot: new Set(["chuot", "chuot-may-tinh"]),
      "ban-phim": new Set(["ban-phim"]),
      "tai-nghe": new Set(["tai-nghe"]),
    };
    const allowed = tabSlugsMap[activeGearTab] || tabSlugsMap.all;
    const list = allProducts.filter((p) =>
      allowed.has((p.category?.slug || "").toLowerCase())
    );
    return list.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts, activeGearTab]);

  const coreViewAllLink =
    activeCoreTab === "all" ? "/category/cpu" : `/category/${activeCoreTab}`;

  const storageViewAllLink =
    activeStorageTab === "storage"
      ? "/category/o-cung-ssd"
      : activeStorageTab === "case-psu"
        ? "/category/case"
        : activeStorageTab === "cooling"
          ? "/category/tan-nhiet-cpu"
          : "/category/o-cung-ssd";

  const gearViewAllLink =
    activeGearTab === "all" ? "/category/chuot" : `/category/${activeGearTab}`;

  return (
    <div className="home-showcases-wrap container">
      {/* =================================================================
          DẢI QUICK CATEGORY BAR (15 DANH MỤC SẢN PHẨM + BUILD PC)
         ================================================================= */}
      <section className="hcs-quick-cats-box" aria-label="Danh mục sản phẩm">
        <div className="hcs-quick-cats-head">
          <h2 className="hcs-quick-cats-title">DANH MỤC SẢN PHẨM</h2>
          <Link to="/build-pc" className="hcs-build-pc-btn">
            <span>Build Cấu Hình PC</span>
            <span>›</span>
          </Link>
        </div>

        <div className="hcs-quick-cats-grid">
          {ALL_15_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className="hcs-quick-cat-item"
            >
              <img src={cat.image} alt={cat.label} loading="lazy" />
              <span>{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* =================================================================
          KHỐI 1: LAPTOP CHÍNH HÃNG
         ================================================================= */}
      <section className="hcs-block">
        <div className="hcs-banners-col">
          <Link
            to="/category/laptop/apple"
            className="hcs-vbanner hcs-vbanner--dark"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title">MACBOOK M3</span>
              <div className="hcs-vbanner__cyber-price">
                <span>Chỉ từ</span>
                <strong>27.99</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                P-Student Giảm thêm đến 1 Triệu
              </span>
            </div>

            <img
              src="https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80"
              alt="MacBook M3"
              className="hcs-vbanner__img-framed"
            />

            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>

          <Link
            to="/category/laptop/asus"
            className="hcs-vbanner hcs-vbanner--dark-purple"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow">
                LAPTOP GAMING
              </span>
              <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                <span>Chỉ từ</span>
                <strong>18.49</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Trả góp 0% | Trả trước 0đ
              </span>
            </div>

            <img
              src="https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=400&q=80"
              alt="Laptop Gaming"
              className="hcs-vbanner__img-framed"
            />

            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--single">
            <button type="button" className="hcs-tab is-active">
              LAPTOP CHÍNH HÃNG
            </button>
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              <Link to="/category/laptop/apple" className="hcs-brand-pill">
                MacBook
              </Link>
              <Link to="/category/laptop/asus" className="hcs-brand-pill">
                ASUS
              </Link>
              <Link to="/category/laptop/lenovo" className="hcs-brand-pill">
                Lenovo
              </Link>
              <Link to="/category/laptop/dell" className="hcs-brand-pill">
                Dell
              </Link>
              <Link to="/category/laptop/hp" className="hcs-brand-pill">
                HP
              </Link>
              <Link to="/category/laptop/acer" className="hcs-brand-pill">
                Acer
              </Link>
              <Link to="/category/laptop/msi" className="hcs-brand-pill">
                MSI
              </Link>
              <Link to="/category/laptop/gigabyte" className="hcs-brand-pill">
                GIGABYTE
              </Link>
              <Link to="/category/laptop/lg" className="hcs-brand-pill">
                LG
              </Link>
            </div>
            <Link to="/category/laptop" className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          <div className="hcs-products-grid">
            {laptopCards.map((item) => (
              <ShowcaseProductCard
                key={item.id}
                item={item}
                isLiked={Boolean(likedIds[item.id])}
                onToggleLike={toggleLike}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          KHỐI 2: LINH KIỆN CỐT LÕI (CPU • MAINBOARD • VGA • RAM) - Tạm ẩn
         ================================================================= */}
      {false && (
      <section className="hcs-block">
        <div className="hcs-banners-col">
          <Link to="/category/vga" className="hcs-vbanner hcs-vbanner--dark">
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title">CARD MÀN HÌNH RTX</span>
              <div className="hcs-vbanner__cyber-price">
                <span>Chỉ từ</span>
                <strong>7.49</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Bảo hành chính hãng 36 tháng
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=400&q=80"
              alt="Card màn hình RTX"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>

          <Link
            to="/category/cpu"
            className="hcs-vbanner hcs-vbanner--dark-purple"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow">
                VI XỬ LÝ INTEL / AMD
              </span>
              <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                <span>Chỉ từ</span>
                <strong>3.29</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Hỗ trợ Build PC miễn phí lắp ráp
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80"
              alt="Vi xử lý CPU"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--five">
            {[
              { id: "all", label: "TẤT CẢ CORE PC" },
              { id: "cpu", label: "CPU" },
              { id: "main", label: "MAINBOARD" },
              { id: "vga", label: "CARD MÀN HÌNH" },
              { id: "ram", label: "RAM" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`hcs-tab ${activeCoreTab === tab.id ? "is-active" : ""}`}
                onClick={() => setActiveCoreTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hcs-subcats-strip hcs-subcats-strip--4">
            {CORE_SUBCATS.map((sc) => (
              <Link
                key={sc.slug}
                to={`/category/${sc.slug}`}
                className="hcs-subcat-chip"
              >
                <img src={sc.image} alt={sc.label} loading="lazy" />
                <span>{sc.label}</span>
              </Link>
            ))}
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {[
                { slug: "intel", label: "Intel", cat: "cpu" },
                { slug: "amd", label: "AMD", cat: "cpu" },
                { slug: "asus", label: "ASUS", cat: "main" },
                { slug: "msi", label: "MSI", cat: "main" },
                { slug: "gigabyte", label: "GIGABYTE", cat: "vga" },
                { slug: "kingston", label: "Kingston", cat: "ram" },
              ].map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={coreViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {coreCards.length > 0 ? (
            <div className="hcs-products-grid">
              {coreCards.map((item) => (
                <ShowcaseProductCard
                  key={item.id}
                  item={item}
                  isLiked={Boolean(likedIds[item.id])}
                  onToggleLike={toggleLike}
                />
              ))}
            </div>
          ) : (
            <div className="hcs-empty-state">
              Chưa có sản phẩm trong nhóm này. Hãy xem danh mục hoặc Build PC ngay!
            </div>
          )}
        </div>
      </section>
      )}

      {/* =================================================================
          KHỐI 3: LƯU TRỮ, CASE, NGUỒN & TẢN NHIỆT - Tạm ẩn
         ================================================================= */}
      {false && (
      <section className="hcs-block">
        <div className="hcs-banners-col">
          <Link
            to="/category/o-cung-ssd"
            className="hcs-vbanner hcs-vbanner--dark-purple"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow">
                SSD NVMe GEN 4
              </span>
              <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                <span>Chỉ từ</span>
                <strong>1.29</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Tốc độ lên đến 7450 MB/s
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80"
              alt="SSD NVMe Gen 4"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>

          <Link to="/category/case" className="hcs-vbanner hcs-vbanner--dark">
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title">
                CASE &amp; TẢN NHIỆT AIO
              </span>
              <div className="hcs-vbanner__cyber-price">
                <span>Chỉ từ</span>
                <strong>790</strong>
                <em>Nghìn</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Thoáng khí, LED ARGB rực rỡ
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80"
              alt="Case và Tản nhiệt"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--quad">
            {[
              { id: "all", label: "TẤT CẢ" },
              { id: "storage", label: "Ổ CỨNG SSD & HDD" },
              { id: "case-psu", label: "CASE & NGUỒN" },
              { id: "cooling", label: "TẢN NHIỆT CPU & CASE" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`hcs-tab ${
                  activeStorageTab === tab.id ? "is-active" : ""
                }`}
                onClick={() => setActiveStorageTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hcs-subcats-strip">
            {STORAGE_POWER_COOL_SUBCATS.map((sc) => (
              <Link
                key={sc.slug}
                to={`/category/${sc.slug}`}
                className="hcs-subcat-chip"
              >
                <img src={sc.image} alt={sc.label} loading="lazy" />
                <span>{sc.label}</span>
              </Link>
            ))}
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {[
                { slug: "samsung", label: "Samsung", cat: "o-cung-ssd" },
                { slug: "kingston", label: "Kingston", cat: "o-cung-ssd" },
                { slug: "corsair", label: "Corsair", cat: "nguon" },
                { slug: "asus", label: "ASUS", cat: "case" },
                { slug: "msi", label: "MSI", cat: "nguon" },
              ].map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={storageViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {storagePowerCoolCards.length > 0 ? (
            <div className="hcs-products-grid">
              {storagePowerCoolCards.map((item) => (
                <ShowcaseProductCard
                  key={item.id}
                  item={item}
                  isLiked={Boolean(likedIds[item.id])}
                  onToggleLike={toggleLike}
                />
              ))}
            </div>
          ) : (
            <div className="hcs-empty-state">
              Chưa có sản phẩm trong nhóm này.
            </div>
          )}
        </div>
      </section>
      )}

      {/* =================================================================
          KHỐI 4: MÀN HÌNH MÁY TÍNH
         ================================================================= */}
      <section className="hcs-block">
        <div className="hcs-banners-col">
          <Link
            to="/category/man-hinh/lg"
            className="hcs-vbanner hcs-vbanner--dark-purple"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__white-title">
                Màn Hình LG Gaming
              </span>
              <div className="hcs-vbanner__cyber-price">
                <span>Chỉ từ</span>
                <strong>2.89</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                P-Student Giảm 5% đến 350k
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80"
              alt="Màn hình LG Gaming"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>

          <Link
            to="/category/man-hinh/asus"
            className="hcs-vbanner hcs-vbanner--dark"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__white-title">
                Màn Hình Đồ Họa &amp; Văn Phòng
              </span>
              <div className="hcs-vbanner__cyber-price">
                <span>Giá từ</span>
                <strong>2.19</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Giảm thêm 500K khi mua kèm PC
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&w=400&q=80"
              alt="Màn hình Đồ họa và Văn phòng"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--single">
            <button type="button" className="hcs-tab is-active">
              MÀN HÌNH MÁY TÍNH
            </button>
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {[
                { slug: "asus", label: "ASUS" },
                { slug: "lg", label: "LG" },
                { slug: "samsung", label: "Samsung" },
                { slug: "msi", label: "MSI" },
                { slug: "dell", label: "Dell" },
                { slug: "acer", label: "Acer" },
              ].map((b) => (
                <Link
                  key={b.label}
                  to={`/category/man-hinh/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to="/category/man-hinh" className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          <div className="hcs-products-grid">
            {monitorCards.map((item) => (
              <ShowcaseProductCard
                key={item.id}
                item={item}
                isLiked={Boolean(likedIds[item.id])}
                onToggleLike={toggleLike}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          KHỐI 5: GAMING GEAR (CHUỘT • BÀN PHÍM • TAI NGHE)
         ================================================================= */}
      <section className="hcs-block">
        <div className="hcs-banners-col">
          <Link
            to="/category/ban-phim"
            className="hcs-vbanner hcs-vbanner--dark"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title">
                BÀN PHÍM CƠ CUSTOM
              </span>
              <div className="hcs-vbanner__cyber-price">
                <span>Chỉ từ</span>
                <strong>1.99</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Akko • Corsair • Apple Magic
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=400&q=80"
              alt="Bàn phím cơ"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>

          <Link
            to="/category/chuot"
            className="hcs-vbanner hcs-vbanner--dark-purple"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow">
                CHUỘT &amp; TAI NGHE GAMING
              </span>
              <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                <span>Chỉ từ</span>
                <strong>1.49</strong>
                <em>Triệu</em>
              </div>
              <span className="hcs-vbanner__student-light">
                Logitech • Razer • Sony
              </span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&q=80"
              alt="Chuột và Tai nghe Gaming"
              className="hcs-vbanner__img-framed"
            />
            <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
          </Link>
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--quad">
            {[
              { id: "all", label: "TẤT CẢ GEAR" },
              { id: "chuot", label: "CHUỘT" },
              { id: "ban-phim", label: "BÀN PHÍM" },
              { id: "tai-nghe", label: "TAI NGHE" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`hcs-tab ${
                  activeGearTab === tab.id ? "is-active" : ""
                }`}
                onClick={() => setActiveGearTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hcs-subcats-strip hcs-subcats-strip--3">
            {GEAR_SUBCATS.map((sc) => (
              <Link
                key={sc.slug}
                to={`/category/${sc.slug}`}
                className="hcs-subcat-chip"
              >
                <img src={sc.image} alt={sc.label} loading="lazy" />
                <span>{sc.label}</span>
              </Link>
            ))}
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {[
                { slug: "logitech", label: "Logitech", cat: "chuot" },
                { slug: "razer", label: "Razer", cat: "chuot" },
                { slug: "akko", label: "Akko", cat: "ban-phim" },
                { slug: "corsair", label: "Corsair", cat: "ban-phim" },
                { slug: "asus", label: "ASUS", cat: "chuot" },
                { slug: "sony", label: "Sony", cat: "tai-nghe" },
                { slug: "apple", label: "Apple", cat: "tai-nghe" },
              ].map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={gearViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {gearCards.length > 0 ? (
            <div className="hcs-products-grid">
              {gearCards.map((item) => (
                <ShowcaseProductCard
                  key={item.id}
                  item={item}
                  isLiked={Boolean(likedIds[item.id])}
                  onToggleLike={toggleLike}
                />
              ))}
            </div>
          ) : (
            <div className="hcs-empty-state">
              Chưa có sản phẩm trong nhóm này.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
