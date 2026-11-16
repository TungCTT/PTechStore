import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatVND,
  mapApiProductToCard,
} from "../../category/categoryData";
import { getAllProducts } from "../../../services/productService";
import "./HomeCategoryShowcases.css";

const PC_PARTS_SUBCATS = [
  {
    slug: "cpu",
    label: "CPU",
    image:
      "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "main",
    label: "Mainboard",
    image:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "ram",
    label: "RAM",
    image:
      "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "o-cung",
    label: "Ổ cứng",
    image:
      "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "vga",
    label: "Card màn hình",
    image:
      "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "nguon",
    label: "Nguồn máy tính",
    image:
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=160&q=80",
  },
];

const PC_GEAR_SUBCATS = [
  {
    slug: "ban-phim",
    label: "Bàn phím",
    image:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "chuot",
    label: "Chuột máy tính",
    image:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=160&q=80",
  },
  {
    slug: "lot-chuot",
    label: "Lót chuột",
    image:
      "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=160&q=80",
  },
];

function ShowcaseProductCard({ item, isLiked, onToggleLike }) {
  return (
    <article className="hcs-card">
      {/* Top Badges */}
      <div className="hcs-card__badges">
        <span className="hcs-badge-discount">
          Giảm {item.discountPercent || 10}%
        </span>
        <span className="hcs-badge-installment">Trả góp 0%</span>
      </div>

      {/* Product Image */}
      <Link to={`/products/${item.id}`} className="hcs-card__thumb">
        <img src={item.image} alt={item.name} loading="lazy" />
      </Link>

      {/* Spec Pills */}
      <div className="hcs-card__specs">
        <div className="hcs-spec-pills">
          <span>{item.cpu}</span>
          <span>{item.gpu}</span>
        </div>
        <div className="hcs-spec-bold">
          {item.ram} • {item.storage}
        </div>
      </div>

      {/* Product Title */}
      <h3 className="hcs-card__title">
        <Link to={`/products/${item.id}`}>{item.name}</Link>
      </h3>

      {/* Price Row */}
      <div className="hcs-card__prices">
        <strong className="hcs-price-now">{formatVND(item.price)}</strong>
        {item.oldPrice > item.price && (
          <span className="hcs-price-old">{formatVND(item.oldPrice)}</span>
        )}
      </div>

      {/* Student Discount Tag */}
      <div className="hcs-student-tag">
        P-Student giảm thêm {formatVND(item.studentDiscount || 300000)}
      </div>

      {/* Promo Note */}
      <div className="hcs-promo-note">
        Giảm thêm 5% tối đa 200.000đ khi mua kèm phụ kiện tại PTechStore
      </div>

      {/* Bottom Row: 2 Giờ + Rating + Heart */}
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
  const [activeThirdTab, setActiveThirdTab] = useState("pc-parts");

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

  // 1. Nhóm ĐIỆN THOẠI
  const phoneCards = useMemo(() => {
    const phones = allProducts.filter(
      (p) => (p.category?.slug || "").toLowerCase() === "dien-thoai"
    );
    return phones.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // 2. Nhóm LAPTOP
  const laptopCards = useMemo(() => {
    const laptops = allProducts.filter(
      (p) => (p.category?.slug || "").toLowerCase() === "laptop"
    );
    return laptops.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // 3a. Nhóm PHỤ KIỆN MÁY TÍNH (Linh kiện PC: CPU, Main, RAM, Ổ cứng, VGA, Nguồn, Tản nhiệt, Case)
  const pcPartsCards = useMemo(() => {
    const slugs = new Set([
      "cpu",
      "main",
      "ram",
      "o-cung",
      "nguon",
      "vga",
      "tan-nhiet",
      "case",
    ]);
    const parts = allProducts.filter((p) =>
      slugs.has((p.category?.slug || "").toLowerCase())
    );
    return parts.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // 3b. Nhóm MÀN HÌNH MÁY TÍNH
  const monitorCards = useMemo(() => {
    const monitors = allProducts.filter(
      (p) => (p.category?.slug || "").toLowerCase() === "man-hinh"
    );
    return monitors.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  // 3c. Nhóm THIẾT BỊ MÁY TÍNH (Bàn phím, Chuột, Lót chuột)
  const pcGearCards = useMemo(() => {
    const slugs = new Set(["ban-phim", "chuot", "lot-chuot"]);
    const gears = allProducts.filter((p) =>
      slugs.has((p.category?.slug || "").toLowerCase())
    );
    return gears.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts]);

  const thirdTabCards =
    activeThirdTab === "monitors"
      ? monitorCards
      : activeThirdTab === "pc-gear"
        ? pcGearCards
        : pcPartsCards;

  const thirdTabBrands =
    activeThirdTab === "monitors"
      ? [
          { slug: "asus", label: "ASUS", cat: "man-hinh" },
          { slug: "lg", label: "LG", cat: "man-hinh" },
          { slug: "samsung", label: "Samsung", cat: "man-hinh" },
          { slug: "msi", label: "MSI", cat: "man-hinh" },
          { slug: "dell", label: "Dell", cat: "man-hinh" },
          { slug: "acer", label: "Acer", cat: "man-hinh" },
        ]
      : activeThirdTab === "pc-gear"
        ? [
            { slug: "logitech", label: "Logitech", cat: "chuot" },
            { slug: "razer", label: "Razer", cat: "chuot" },
            { slug: "akko", label: "Akko", cat: "ban-phim" },
            { slug: "corsair", label: "Corsair", cat: "ban-phim" },
            { slug: "asus", label: "ASUS", cat: "chuot" },
            { slug: "apple", label: "Apple", cat: "ban-phim" },
          ]
        : [
            { slug: "asus", label: "ASUS", cat: "main" },
            { slug: "intel", label: "Intel", cat: "cpu" },
            { slug: "amd", label: "AMD", cat: "cpu" },
            { slug: "msi", label: "MSI", cat: "main" },
            { slug: "samsung", label: "Samsung", cat: "o-cung" },
            { slug: "kingston", label: "Kingston", cat: "ram" },
            { slug: "corsair", label: "Corsair", cat: "nguon" },
          ];

  const thirdTabViewAllLink =
    activeThirdTab === "monitors"
      ? "/category/man-hinh"
      : activeThirdTab === "pc-gear"
        ? "/category/ban-phim"
        : "/category/cpu";

  return (
    <div className="home-showcases-wrap container">
      {/* =================================================================
          THỨ 1: KHỐI ĐIỆN THOẠI RIÊNG (Không có Máy tính bảng, không có thanh chọn nhu cầu)
         ================================================================= */}
      <section className="hcs-block">
        {/* Cột trái: 2 Banner dọc Điện thoại */}
        <div className="hcs-banners-col">
          <Link
            to="/category/dien-thoai/xiaomi"
            className="hcs-vbanner hcs-vbanner--light"
          >
            <div className="hcs-vbanner__top">
              <span className="hcs-vbanner__mi">mi</span>
              <h3>
                REDMI <em>Note 17</em> <small>Series</small>
              </h3>
              <p>Pin MAX. Bền MAX.</p>
            </div>

            <div className="hcs-vbanner__price-box">
              <div className="hcs-vbanner__price-head">Giá từ 6.49 Triệu</div>
              <div className="hcs-vbanner__price-split">
                <div>
                  <span>Lên đời trợ giá đến</span>
                  <strong>5 Triệu</strong>
                </div>
                <div>
                  <span>Trả góp đến 12 tháng</span>
                  <strong>0%</strong>
                </div>
              </div>
            </div>

            <span className="hcs-vbanner__student">
              P-Student | P-Teacher giảm thêm 5% tối đa 300.000đ
            </span>
            <span className="hcs-vbanner__link">Mua Ngay</span>

            <img
              src="https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=400&q=80"
              alt="Xiaomi Redmi Note"
              className="hcs-vbanner__img"
            />
          </Link>

          <Link
            to="/category/dien-thoai/samsung"
            className="hcs-vbanner hcs-vbanner--light-blue"
          >
            <div className="hcs-vbanner__top">
              <strong className="hcs-vbanner__ss">SAMSUNG</strong>
              <h3>Galaxy S24 Ultra</h3>
            </div>

            <div className="hcs-vbanner__pill-blue">
              Ưu đãi chỉ từ <strong>28.990.000đ</strong>
            </div>

            <div className="hcs-vbanner__price-split hcs-vbanner__price-split--blue">
              <div>
                <span>Trả Góp</span>
                <strong>0%</strong>
              </div>
              <div>
                <span>Lên đời trợ giá đến</span>
                <strong>4 Triệu</strong>
              </div>
            </div>

            <span className="hcs-vbanner__cta-solid">MUA NGAY</span>
            <span className="hcs-vbanner__student">
              P-Student | P-Teacher Giảm thêm 500.000đ
            </span>

            <img
              src="https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80"
              alt="Samsung Galaxy S24 Ultra"
              className="hcs-vbanner__img"
            />
          </Link>
        </div>

        {/* Cột phải: Tab ĐIỆN THOẠI + Brand Pills + Lưới 8 sản phẩm */}
        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--single">
            <button type="button" className="hcs-tab is-active">
              ĐIỆN THOẠI
            </button>
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              <Link to="/category/dien-thoai/apple" className="hcs-brand-pill">
                Apple
              </Link>
              <Link
                to="/category/dien-thoai/samsung"
                className="hcs-brand-pill"
              >
                Samsung
              </Link>
              <Link to="/category/dien-thoai/xiaomi" className="hcs-brand-pill">
                Xiaomi
              </Link>
            </div>
            <Link to="/category/dien-thoai" className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          <div className="hcs-products-grid">
            {phoneCards.map((item) => (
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
          THỨ 2: KHỐI LAPTOP RIÊNG (Không có thanh chọn theo nhu cầu Văn phòng/Gaming...)
         ================================================================= */}
      <section className="hcs-block">
        {/* Cột trái: 2 Banner dọc Laptop */}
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

        {/* Cột phải: Tab LAPTOP + Brand Pills + Lưới 8 sản phẩm */}
        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--single">
            <button type="button" className="hcs-tab is-active">
              LAPTOP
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
          THỨ 3: KHỐI 3 TAB: PHỤ KIỆN MÁY TÍNH | MÀN HÌNH MÁY TÍNH | THIẾT BỊ MÁY TÍNH
          - Phụ kiện máy tính: CÓ thanh sub-categories (CPU, Mainboard, RAM, Ổ cứng, Card màn hình, Nguồn máy tính)
          - Màn hình máy tính: KHÔNG CÓ thanh chọn nhu cầu (Gaming, Văn phòng, Đồ họa...)
          - Thiết bị máy tính: CÓ thanh sub-categories (Bàn phím, Chuột máy tính, Lót chuột, Tai nghe, Ghế gaming...)
         ================================================================= */}
      <section className="hcs-block">
        {/* Cột trái: 2 Banner dọc thay đổi theo Tab đang chọn */}
        <div className="hcs-banners-col">
          {activeThirdTab === "monitors" ? (
            <>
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
                to="/category/man-hinh/msi"
                className="hcs-vbanner hcs-vbanner--dark"
              >
                <div className="hcs-vbanner__top">
                  <span className="hcs-vbanner__white-title">
                    msi Màn Hình Văn Phòng
                  </span>
                  <div className="hcs-vbanner__cyber-price">
                    <span>Giá từ</span>
                    <strong>1.49</strong>
                    <em>Triệu</em>
                  </div>
                  <span className="hcs-vbanner__student-light">
                    Học sinh - Sinh viên Giảm thêm 5%
                  </span>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&w=400&q=80"
                  alt="Màn hình MSI Văn Phòng"
                  className="hcs-vbanner__img-framed"
                />
                <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
              </Link>
            </>
          ) : activeThirdTab === "pc-gear" ? (
            <>
              <Link
                to="/category/ban-phim"
                className="hcs-vbanner hcs-vbanner--dark"
              >
                <div className="hcs-vbanner__top">
                  <span className="hcs-vbanner__cyber-title">
                    BÀN PHÍM CƠ
                  </span>
                  <div className="hcs-vbanner__cyber-price">
                    <span>Chỉ từ</span>
                    <strong>1.99</strong>
                    <em>Triệu</em>
                  </div>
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
                    CHUỘT GAMING
                  </span>
                  <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                    <span>Chỉ từ</span>
                    <strong>2.49</strong>
                    <em>Triệu</em>
                  </div>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&q=80"
                  alt="Chuột Gaming"
                  className="hcs-vbanner__img-framed"
                />
                <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/category/vga"
                className="hcs-vbanner hcs-vbanner--dark"
              >
                <div className="hcs-vbanner__top">
                  <span className="hcs-vbanner__cyber-title">
                    CARD MÀN HÌNH
                  </span>
                  <div className="hcs-vbanner__cyber-price">
                    <span>Chỉ từ</span>
                    <strong>3.69</strong>
                    <em>Triệu</em>
                  </div>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=400&q=80"
                  alt="Card màn hình"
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
                    CPU
                  </span>
                  <div className="hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow">
                    <span>Chỉ từ</span>
                    <strong>1.29</strong>
                    <em>Triệu</em>
                  </div>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80"
                  alt="CPU"
                  className="hcs-vbanner__img-framed"
                />
                <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
              </Link>
            </>
          )}
        </div>

        {/* Cột phải: 3 Tabs + Sub-category strip (chỉ cho Phụ kiện & Thiết bị, ẩn ở Màn hình) + Brand Pills + Lưới 8 sản phẩm */}
        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--triple">
            <button
              type="button"
              className={`hcs-tab ${
                activeThirdTab === "pc-parts" ? "is-active" : ""
              }`}
              onClick={() => setActiveThirdTab("pc-parts")}
            >
              PHỤ KIỆN MÁY TÍNH
            </button>
            <button
              type="button"
              className={`hcs-tab ${
                activeThirdTab === "monitors" ? "is-active" : ""
              }`}
              onClick={() => setActiveThirdTab("monitors")}
            >
              MÀN HÌNH MÁY TÍNH
            </button>
            <button
              type="button"
              className={`hcs-tab ${
                activeThirdTab === "pc-gear" ? "is-active" : ""
              }`}
              onClick={() => setActiveThirdTab("pc-gear")}
            >
              THIẾT BỊ MÁY TÍNH
            </button>
          </div>

          {/* Thanh Sub-category có ảnh icon: Hiển thị cho PHỤ KIỆN MÁY TÍNH và THIẾT BỊ MÁY TÍNH, KHÔNG hiển thị cho MÀN HÌNH MÁY TÍNH */}
          {activeThirdTab === "pc-parts" && (
            <div className="hcs-subcats-strip">
              {PC_PARTS_SUBCATS.map((sc) => (
                <Link
                  key={sc.label}
                  to={`/category/${sc.slug}`}
                  className="hcs-subcat-chip"
                >
                  <img src={sc.image} alt={sc.label} />
                  <span>{sc.label}</span>
                </Link>
              ))}
            </div>
          )}

          {activeThirdTab === "pc-gear" && (
            <div className="hcs-subcats-strip">
              {PC_GEAR_SUBCATS.map((sc) => (
                <Link
                  key={sc.label}
                  to={`/category/${sc.slug}`}
                  className="hcs-subcat-chip"
                >
                  <img src={sc.image} alt={sc.label} />
                  <span>{sc.label}</span>
                </Link>
              ))}
            </div>
          )}

          {/* Brand Pills Row */}
          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {thirdTabBrands.map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={thirdTabViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {/* Lưới 8 sản phẩm */}
          <div className="hcs-products-grid">
            {thirdTabCards.map((item) => (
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
    </div>
  );
}

