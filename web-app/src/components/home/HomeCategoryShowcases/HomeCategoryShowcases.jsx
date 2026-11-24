import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatVND,
  mapApiProductToCard,
} from "../../category/categoryData";
import { ALL_15_CATEGORIES } from "../megaMenuData";
import { getAllProducts } from "../../../services/productService";
import "./HomeCategoryShowcases.css";

const PARTS_TABS = [
  { id: "cpu", label: "CPU" },
  { id: "main", label: "MAINBOARD" },
  { id: "vga", label: "CARD MÀN HÌNH" },
  { id: "ram", label: "RAM" },
  { id: "o-cung-ssd", label: "Ổ CỨNG SSD" },
  { id: "o-cung-hdd", label: "Ổ CỨNG HDD" },
  { id: "case", label: "CASE MÁY TÍNH" },
  { id: "nguon", label: "NGUỒN PSU" },
  { id: "tan-nhiet-cpu", label: "TẢN NHIỆT CPU" },
  { id: "tan-nhiet-case", label: "TẢN NHIỆT CASE" },
];

const PARTS_BANNERS = {
  cpu: [
    {
      to: "/category/cpu",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "CPU INTEL & AMD",
      pricePrefix: "Chỉ từ",
      priceValue: "3.29",
      priceUnit: "Triệu",
      subtitle: "Hiệu năng vượt trội • Bảo hành 36 tháng",
      image:
        "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80",
      alt: "CPU Intel AMD",
    },
    {
      to: "/build-pc",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "BUILD PC GAMING",
      pricePrefix: "Miễn phí",
      priceValue: "100%",
      priceUnit: "Lắp ráp",
      subtitle: "Tư vấn cấu hình tối ưu theo ngân sách",
      image:
        "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80",
      alt: "Build PC Gaming",
    },
  ],
  main: [
    {
      to: "/category/main",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "MAINBOARD GAMING",
      pricePrefix: "Chỉ từ",
      priceValue: "2.49",
      priceUnit: "Triệu",
      subtitle: "ASUS • MSI • GIGABYTE chính hãng",
      image:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80",
      alt: "Mainboard Gaming",
    },
    {
      to: "/build-pc",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "COMBO MAIN + CPU",
      pricePrefix: "Giảm thêm",
      priceValue: "500K",
      priceUnit: "Build PC",
      subtitle: "Hỗ trợ cập nhật BIOS & lắp đặt miễn phí",
      image:
        "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80",
      alt: "Combo Main CPU",
    },
  ],
  vga: [
    {
      to: "/category/vga",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "CARD MÀN HÌNH RTX",
      pricePrefix: "Chỉ từ",
      priceValue: "8.69",
      priceUnit: "Triệu",
      subtitle: "Bảo hành chính hãng 36 tháng",
      image:
        "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=400&q=80",
      alt: "Card màn hình RTX",
    },
    {
      to: "/category/vga/asus",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "RTX 40 SERIES",
      pricePrefix: "Trả góp",
      priceValue: "0%",
      priceUnit: "Lãi suất",
      subtitle: "ASUS • MSI • GIGABYTE chính hãng",
      image:
        "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=400&q=80",
      alt: "RTX 40 Series",
    },
  ],
  ram: [
    {
      to: "/category/ram",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "RAM DDR4 & DDR5",
      pricePrefix: "Chỉ từ",
      priceValue: "990",
      priceUnit: "Nghìn",
      subtitle: "Kingston • Corsair • Bus cao ổn định",
      image:
        "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=400&q=80",
      alt: "RAM DDR5",
    },
    {
      to: "/build-pc",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "NÂNG CẤP PC",
      pricePrefix: "Hỗ trợ",
      priceValue: "0đ",
      priceUnit: "Công lắp",
      subtitle: "Lắp đặt trực tiếp tại PTechStore",
      image:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80",
      alt: "Nâng cấp PC",
    },
  ],
  "o-cung-ssd": [
    {
      to: "/category/o-cung-ssd",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "SSD NVMe GEN 4",
      pricePrefix: "Chỉ từ",
      priceValue: "1.29",
      priceUnit: "Triệu",
      subtitle: "Samsung • Kingston • Tốc độ 7450MB/s",
      image:
        "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80",
      alt: "SSD NVMe Gen 4",
    },
    {
      to: "/category/o-cung-hdd",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "LƯU TRỮ TỐC ĐỘ CAO",
      pricePrefix: "Bảo hành",
      priceValue: "60",
      priceUnit: "Tháng",
      subtitle: "Hỗ trợ cài Windows & chuyển dữ liệu",
      image:
        "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=400&q=80",
      alt: "Ổ cứng lưu trữ",
    },
  ],
  "o-cung-hdd": [
    {
      to: "/category/o-cung-hdd",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "Ổ CỨNG HDD 2TB - 4TB",
      pricePrefix: "Chỉ từ",
      priceValue: "1.49",
      priceUnit: "Triệu",
      subtitle: "Lưu trữ game & dữ liệu dung lượng lớn",
      image:
        "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=400&q=80",
      alt: "Ổ cứng HDD",
    },
    {
      to: "/category/o-cung-ssd",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "NÂNG CẤP Ổ CỨNG",
      pricePrefix: "Miễn phí",
      priceValue: "0đ",
      priceUnit: "Lắp đặt",
      subtitle: "Kiểm tra sức khỏe ổ cứng miễn phí",
      image:
        "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80",
      alt: "Nâng cấp ổ cứng",
    },
  ],
  case: [
    {
      to: "/category/case",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "CASE PC KÍNH CƯỜNG LỰC",
      pricePrefix: "Chỉ từ",
      priceValue: "1.19",
      priceUnit: "Triệu",
      subtitle: "Bể cá Panoramic • Hỗ trợ VGA dài",
      image:
        "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80",
      alt: "Case PC",
    },
    {
      to: "/build-pc",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "ĐI DÂY GỌN ĐẸP",
      pricePrefix: "Miễn phí",
      priceValue: "100%",
      priceUnit: "Lắp ráp",
      subtitle: "Build PC chuẩn thẩm mỹ tại PTechStore",
      image:
        "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=400&q=80",
      alt: "Đi dây PC",
    },
  ],
  nguon: [
    {
      to: "/category/nguon",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "NGUỒN PSU 80 PLUS GOLD",
      pricePrefix: "Chỉ từ",
      priceValue: "1.69",
      priceUnit: "Triệu",
      subtitle: "Chuẩn ATX 3.0 • Full Modular ổn định",
      image:
        "https://images.unsplash.com/photo-1587202372616-b43abea06c2a?auto=format&fit=crop&w=400&q=80",
      alt: "Nguồn máy tính PSU",
    },
    {
      to: "/build-pc",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "BẢO HÀNH CHÍNH HÃNG",
      pricePrefix: "Lên đến",
      priceValue: "10",
      priceUnit: "Năm",
      subtitle: "Corsair • Cooler Master • ASUS ROG",
      image:
        "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80",
      alt: "Bảo hành nguồn",
    },
  ],
  "tan-nhiet-cpu": [
    {
      to: "/category/tan-nhiet-cpu",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "TẢN NHIỆT NƯỚC AIO",
      pricePrefix: "Chỉ từ",
      priceValue: "1.59",
      priceUnit: "Triệu",
      subtitle: "Mát mẻ tối đa • LED ARGB cực đẹp",
      image:
        "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=400&q=80",
      alt: "Tản nhiệt CPU",
    },
    {
      to: "/category/tan-nhiet-case",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "COMBO TẢN + FAN CASE",
      pricePrefix: "Giảm thêm",
      priceValue: "5%",
      priceUnit: "Mua kèm",
      subtitle: "Tặng kèm keo tản nhiệt hiệu suất cao",
      image:
        "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80",
      alt: "Combo tản nhiệt",
    },
  ],
  "tan-nhiet-case": [
    {
      to: "/category/tan-nhiet-case",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "FAN CASE ARGB SIÊU ÊM",
      pricePrefix: "Chỉ từ",
      priceValue: "390",
      priceUnit: "Nghìn",
      subtitle: "Đồng bộ LED Mainboard • Tối ưu Airflow",
      image:
        "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80",
      alt: "Quạt tản nhiệt Case",
    },
    {
      to: "/category/tan-nhiet-cpu",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "TỐI ƯU NHIỆT ĐỘ PC",
      pricePrefix: "Hỗ trợ",
      priceValue: "0đ",
      priceUnit: "Lắp đặt",
      subtitle: "Vệ sinh & lắp đặt tận tâm tại PTechStore",
      image:
        "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=400&q=80",
      alt: "Tối ưu nhiệt độ PC",
    },
  ],
};

const PERIPHERAL_BANNERS = {
  "man-hinh": [
    {
      to: "/category/man-hinh/lg",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__white-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "Màn Hình LG Gaming",
      pricePrefix: "Chỉ từ",
      priceValue: "2.19",
      priceUnit: "Triệu",
      subtitle: "Tần số quét 165Hz - 180Hz siêu mượt",
      image:
        "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80",
      alt: "Màn hình LG Gaming",
    },
    {
      to: "/category/man-hinh/asus",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__white-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "Màn Hình Đồ Họa & Văn Phòng",
      pricePrefix: "Giá từ",
      priceValue: "2.39",
      priceUnit: "Triệu",
      subtitle: "Giảm thêm 500K khi mua kèm PC",
      image:
        "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&w=400&q=80",
      alt: "Màn hình Đồ họa và Văn phòng",
    },
  ],
  chuot: [
    {
      to: "/category/chuot",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "CHUỘT GAMING KHÔNG DÂY",
      pricePrefix: "Chỉ từ",
      priceValue: "2.19",
      priceUnit: "Triệu",
      subtitle: "Logitech • Razer • ASUS siêu nhẹ",
      image:
        "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&q=80",
      alt: "Chuột Gaming không dây",
    },
    {
      to: "/category/chuot/logitech",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "LOGITECH PRO SERIES",
      pricePrefix: "Giảm thêm",
      priceValue: "5%",
      priceUnit: "Mua kèm",
      subtitle: "Cảm biến HERO 2 • Pin đến 95 giờ",
      image:
        "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=400&q=80",
      alt: "Logitech Pro Series",
    },
  ],
  "ban-phim": [
    {
      to: "/category/ban-phim",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "BÀN PHÍM CƠ CUSTOM",
      pricePrefix: "Chỉ từ",
      priceValue: "1.99",
      priceUnit: "Triệu",
      subtitle: "Akko • Corsair • Apple Magic",
      image:
        "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=400&q=80",
      alt: "Bàn phím cơ",
    },
    {
      to: "/category/ban-phim/akko",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "HOTSWAP • LED RGB",
      pricePrefix: "Trả góp",
      priceValue: "0%",
      priceUnit: "Lãi suất",
      subtitle: "Đa dạng Switch • Kết nối 3 chế độ",
      image:
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80",
      alt: "Bàn phím cơ Hotswap",
    },
  ],
  "tai-nghe": [
    {
      to: "/category/tai-nghe",
      theme: "hcs-vbanner--dark-purple",
      titleClass: "hcs-vbanner__cyber-title hcs-vbanner__cyber-title--yellow",
      priceClass: "hcs-vbanner__cyber-price hcs-vbanner__cyber-price--yellow",
      title: "TAI NGHE CHỐNG ỒN & GAMING",
      pricePrefix: "Chỉ từ",
      priceValue: "2.49",
      priceUnit: "Triệu",
      subtitle: "Sony • Apple • Razer • Logitech",
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80",
      alt: "Tai nghe chống ồn và Gaming",
    },
    {
      to: "/category/tai-nghe/sony",
      theme: "hcs-vbanner--dark",
      titleClass: "hcs-vbanner__cyber-title",
      priceClass: "hcs-vbanner__cyber-price",
      title: "ÂM THANH HI-RES",
      pricePrefix: "Bảo hành",
      priceValue: "24",
      priceUnit: "Tháng",
      subtitle: "Chống ồn chủ động ANC thế hệ mới",
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80",
      alt: "Âm thanh Hi-Res",
    },
  ],
};

function VerticalPromoBanner({ banner }) {
  return (
    <Link to={banner.to} className={`hcs-vbanner ${banner.theme}`}>
      <div className="hcs-vbanner__top">
        <span className={banner.titleClass}>{banner.title}</span>
        <div className={banner.priceClass}>
          <span>{banner.pricePrefix}</span>
          <strong>{banner.priceValue}</strong>
          <em>{banner.priceUnit}</em>
        </div>
        <span className="hcs-vbanner__student-light">{banner.subtitle}</span>
      </div>
      <img
        src={banner.image}
        alt={banner.alt}
        className="hcs-vbanner__img-framed"
        loading="lazy"
      />
      <span className="hcs-vbanner__dark-cta">MUA NGAY</span>
    </Link>
  );
}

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
  const [activePartsTab, setActivePartsTab] = useState("cpu");
  const [activeBottomTab, setActiveBottomTab] = useState("man-hinh");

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

  // Khối 2 (Full 10 linh kiện PC): CPU • Mainboard • VGA • RAM • SSD • HDD • Case • Nguồn • Tản nhiệt CPU • Tản nhiệt Case
  const topPartsProducts = useMemo(() => {
    const matchers = {
      cpu: (p) => (p.category?.slug || "").toLowerCase() === "cpu",
      main: (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        return s === "main" || s === "mainboard";
      },
      vga: (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        return s === "vga" || s === "graphics-card" || s === "card-man-hinh";
      },
      ram: (p) => (p.category?.slug || "").toLowerCase() === "ram",
      "o-cung-ssd": (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        if (s === "o-cung-ssd") return true;
        if (s === "o-cung") {
          const name = (p.name || "").toLowerCase();
          return name.includes("ssd") || !name.includes("hdd");
        }
        return false;
      },
      "o-cung-hdd": (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        if (s === "o-cung-hdd") return true;
        if (s === "o-cung") {
          const name = (p.name || "").toLowerCase();
          return name.includes("hdd");
        }
        return false;
      },
      case: (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        return s === "case" || s === "case-may-tinh";
      },
      nguon: (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        return s === "nguon" || s === "nguon-may-tinh";
      },
      "tan-nhiet-cpu": (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        if (s === "tan-nhiet-cpu") return true;
        if (s === "tan-nhiet") {
          const name = (p.name || "").toLowerCase();
          return !name.includes("case") && !name.includes("quạt case");
        }
        return false;
      },
      "tan-nhiet-case": (p) => {
        const s = (p.category?.slug || "").toLowerCase();
        if (s === "tan-nhiet-case") return true;
        if (s === "tan-nhiet") {
          const name = (p.name || "").toLowerCase();
          return name.includes("case") || name.includes("quạt");
        }
        return false;
      },
    };
    const matcher = matchers[activePartsTab] || matchers.cpu;
    return allProducts.filter(matcher);
  }, [allProducts, activePartsTab]);

  const topPartsCards = useMemo(
    () => topPartsProducts.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx)),
    [topPartsProducts]
  );

  // Khi tab linh kiện chỉ có <= 4 sản phẩm (1 hàng), lấy thêm 4 linh kiện PC khác làm hàng "Gợi ý mua kèm" để cân đối 2 hàng với 2 banner trái
  const topPartsRelatedCards = useMemo(() => {
    if (topPartsCards.length === 0 || topPartsCards.length > 4) return [];
    const currentIds = new Set(topPartsCards.map((c) => c.id));
    const pcSlugs = new Set([
      "cpu",
      "main",
      "mainboard",
      "vga",
      "graphics-card",
      "card-man-hinh",
      "ram",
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
    ]);
    return allProducts
      .filter(
        (p) =>
          !currentIds.has(p.id) &&
          pcSlugs.has((p.category?.slug || "").toLowerCase())
      )
      .slice(0, 4)
      .map((p, idx) => mapApiProductToCard(p, idx + 4));
  }, [allProducts, topPartsCards]);

  // Khối 3 (Phần dưới): MÀN HÌNH • CHUỘT • BÀN PHÍM • TAI NGHE
  const bottomPeripheralCards = useMemo(() => {
    const tabSlugsMap = {
      "man-hinh": new Set(["man-hinh", "monitor"]),
      chuot: new Set(["chuot", "chuot-may-tinh"]),
      "ban-phim": new Set(["ban-phim"]),
      "tai-nghe": new Set(["tai-nghe"]),
    };
    const allowed = tabSlugsMap[activeBottomTab] || tabSlugsMap["man-hinh"];
    const list = allProducts.filter((p) =>
      allowed.has((p.category?.slug || "").toLowerCase())
    );
    return list.slice(0, 8).map((p, idx) => mapApiProductToCard(p, idx));
  }, [allProducts, activeBottomTab]);

  // Khi tab phụ kiện chỉ có <= 4 sản phẩm (1 hàng), lấy thêm 4 phụ kiện/màn hình khác làm hàng "Gợi ý mua kèm"
  const bottomRelatedCards = useMemo(() => {
    if (bottomPeripheralCards.length === 0 || bottomPeripheralCards.length > 4) {
      return [];
    }
    const currentIds = new Set(bottomPeripheralCards.map((c) => c.id));
    const gearSlugs = new Set([
      "man-hinh",
      "monitor",
      "chuot",
      "chuot-may-tinh",
      "ban-phim",
      "tai-nghe",
    ]);
    return allProducts
      .filter(
        (p) =>
          !currentIds.has(p.id) &&
          gearSlugs.has((p.category?.slug || "").toLowerCase())
      )
      .slice(0, 4)
      .map((p, idx) => mapApiProductToCard(p, idx + 4));
  }, [allProducts, bottomPeripheralCards]);

  const topPartsBrands = useMemo(() => {
    const brandMap = new Map();
    topPartsProducts.forEach((p) => {
      const name = p.brand?.name;
      if (!name) return;
      const slug = (p.brand?.slug || name).toLowerCase();
      if (!brandMap.has(slug)) {
        brandMap.set(slug, { slug, label: name, cat: activePartsTab });
      }
    });
    return Array.from(brandMap.values());
  }, [topPartsProducts, activePartsTab]);

  const bottomBrands = useMemo(() => {
    if (activeBottomTab === "man-hinh") {
      return [
        { slug: "asus", label: "ASUS", cat: "man-hinh" },
        { slug: "lg", label: "LG", cat: "man-hinh" },
        { slug: "samsung", label: "Samsung", cat: "man-hinh" },
        { slug: "msi", label: "MSI", cat: "man-hinh" },
        { slug: "dell", label: "Dell", cat: "man-hinh" },
        { slug: "acer", label: "Acer", cat: "man-hinh" },
      ];
    }
    if (activeBottomTab === "chuot") {
      return [
        { slug: "logitech", label: "Logitech", cat: "chuot" },
        { slug: "razer", label: "Razer", cat: "chuot" },
        { slug: "asus", label: "ASUS", cat: "chuot" },
      ];
    }
    if (activeBottomTab === "ban-phim") {
      return [
        { slug: "akko", label: "Akko", cat: "ban-phim" },
        { slug: "corsair", label: "Corsair", cat: "ban-phim" },
        { slug: "apple", label: "Apple", cat: "ban-phim" },
        { slug: "logitech", label: "Logitech", cat: "ban-phim" },
      ];
    }
    return [
      { slug: "sony", label: "Sony", cat: "tai-nghe" },
      { slug: "apple", label: "Apple", cat: "tai-nghe" },
      { slug: "razer", label: "Razer", cat: "tai-nghe" },
      { slug: "logitech", label: "Logitech", cat: "tai-nghe" },
    ];
  }, [activeBottomTab]);

  const topPartsViewAllLink = `/category/${activePartsTab}`;
  const bottomViewAllLink = `/category/${activeBottomTab}`;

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
          KHỐI 2 (PHẦN TRÊN): FULL LINH KIỆN PC (10 DANH MỤC)
         ================================================================= */}
      <section className="hcs-block">
        <div className="hcs-banners-col">
          {(PARTS_BANNERS[activePartsTab] || PARTS_BANNERS.cpu).map(
            (banner, idx) => (
              <VerticalPromoBanner
                key={`${activePartsTab}-${idx}`}
                banner={banner}
              />
            )
          )}
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--parts">
            {PARTS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`hcs-tab ${
                  activePartsTab === tab.id ? "is-active" : ""
                }`}
                onClick={() => setActivePartsTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {topPartsBrands.map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={topPartsViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {topPartsCards.length > 0 ? (
            <>
              <div className="hcs-products-grid">
                {topPartsCards.map((item) => (
                  <ShowcaseProductCard
                    key={item.id}
                    item={item}
                    isLiked={Boolean(likedIds[item.id])}
                    onToggleLike={toggleLike}
                  />
                ))}
              </div>
              {topPartsRelatedCards.length > 0 && (
                <div className="hcs-related-block">
                  <div className="hcs-related-head">
                    <span>Linh kiện PC gợi ý mua kèm</span>
                    <Link to="/build-pc" className="hcs-viewall-link">
                      Build PC ngay ›
                    </Link>
                  </div>
                  <div className="hcs-products-grid">
                    {topPartsRelatedCards.map((item) => (
                      <ShowcaseProductCard
                        key={item.id}
                        item={item}
                        isLiked={Boolean(likedIds[item.id])}
                        onToggleLike={toggleLike}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="hcs-empty-state">
              Chưa có sản phẩm trong nhóm này. Hãy xem danh mục hoặc Build PC ngay!
            </div>
          )}
        </div>
      </section>

      {/* =================================================================
          KHỐI 3 (PHẦN DƯỚI): MÀN HÌNH • CHUỘT • BÀN PHÍM • TAI NGHE
         ================================================================= */}
      <section className="hcs-block">
        <div className="hcs-banners-col">
          {(PERIPHERAL_BANNERS[activeBottomTab] || PERIPHERAL_BANNERS["man-hinh"]).map(
            (banner, idx) => (
              <VerticalPromoBanner
                key={`${activeBottomTab}-${idx}`}
                banner={banner}
              />
            )
          )}
        </div>

        <div className="hcs-content-col">
          <div className="hcs-tabs-bar hcs-tabs-bar--quad">
            {[
              { id: "man-hinh", label: "MÀN HÌNH" },
              { id: "chuot", label: "CHUỘT" },
              { id: "ban-phim", label: "BÀN PHÍM" },
              { id: "tai-nghe", label: "TAI NGHE" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`hcs-tab ${
                  activeBottomTab === tab.id ? "is-active" : ""
                }`}
                onClick={() => setActiveBottomTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hcs-brands-row">
            <div className="hcs-brand-pills">
              {bottomBrands.map((b) => (
                <Link
                  key={b.label}
                  to={`/category/${b.cat}/${b.slug}`}
                  className="hcs-brand-pill"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <Link to={bottomViewAllLink} className="hcs-viewall-link">
              Xem tất cả ›
            </Link>
          </div>

          {bottomPeripheralCards.length > 0 ? (
            <>
              <div className="hcs-products-grid">
                {bottomPeripheralCards.map((item) => (
                  <ShowcaseProductCard
                    key={item.id}
                    item={item}
                    isLiked={Boolean(likedIds[item.id])}
                    onToggleLike={toggleLike}
                  />
                ))}
              </div>
              {bottomRelatedCards.length > 0 && (
                <div className="hcs-related-block">
                  <div className="hcs-related-head">
                    <span>Gaming Gear &amp; Màn hình gợi ý mua kèm</span>
                    <Link to="/category/man-hinh" className="hcs-viewall-link">
                      Xem thêm ›
                    </Link>
                  </div>
                  <div className="hcs-products-grid">
                    {bottomRelatedCards.map((item) => (
                      <ShowcaseProductCard
                        key={item.id}
                        item={item}
                        isLiked={Boolean(likedIds[item.id])}
                        onToggleLike={toggleLike}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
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
