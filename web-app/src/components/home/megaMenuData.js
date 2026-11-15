export const SIDEBAR_MENU_ITEMS = [
  // 4 mục đầu có Mega Menu / điều hướng
  {
    id: "phone",
    label: "Điện thoại",
    icon: "phone",
    categorySlug: "dien-thoai",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "laptop",
    label: "Laptop",
    icon: "laptop",
    categorySlug: "laptop",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "pc-parts",
    label: "Linh kiện, Màn hình",
    icon: "pc",
    categorySlug: null, // Chỉ hiển thị nhóm, mở Mega Menu chọn từng category con
    isGroupOnly: true,
    hasMegaMenu: true,
  },
  {
    id: "mouse-kb",
    label: "Chuột, Bàn phím",
    icon: "mouse",
    categorySlug: null, // Chỉ hiển thị nhóm, mở Mega Menu chọn từng category con
    isGroupOnly: true,
    hasMegaMenu: true,
  },

  // 4 mục ở giữa (hiển thị cho đẹp, chưa ấn vào được theo yêu cầu)
  {
    id: "audio",
    label: "Âm thanh, Mic thu âm",
    icon: "audio",
    disabled: true,
  },
  {
    id: "watch-cam",
    label: "Đồng hồ, Camera",
    icon: "watch",
    disabled: true,
  },
  {
    id: "home-appliance",
    label: "Đồ gia dụng, Làm đẹp",
    icon: "appliance",
    disabled: true,
  },
  {
    id: "tv",
    label: "Tivi, Điện máy",
    icon: "tv",
    disabled: true,
  },

  // 4 mục ở cuối (hiển thị cho đẹp, chưa ấn vào được theo yêu cầu)
  {
    id: "trade-in",
    label: "Thu cũ đổi mới",
    icon: "trade",
    disabled: true,
  },
  {
    id: "used",
    label: "Hàng cũ",
    icon: "used",
    disabled: true,
  },
  {
    id: "promo",
    label: "Khuyến mãi",
    icon: "promo",
    disabled: true,
  },
  {
    id: "tech-news",
    label: "Tin công nghệ",
    icon: "news",
    disabled: true,
  },
];

export const PHONE_MEGA_DATA = {
  categorySlug: "dien-thoai",
  brandTitle: "Thương hiệu điện thoại",
  brands: [
    { id: "apple", label: " iPhone", color: "#111827", fontWeight: 700 },
    { id: "samsung", label: "SAMSUNG", color: "#1d4ed8", fontWeight: 800 },
    { id: "xiaomi", label: "Xiaomi", color: "#ea580c", fontWeight: 800 },
  ],
  priceRanges: [
    { label: "Dưới 5 triệu", minPrice: 0, maxPrice: 5000000 },
    { label: "Từ 5 - 10 triệu", minPrice: 5000000, maxPrice: 10000000 },
    { label: "Từ 10 - 20 triệu", minPrice: 10000000, maxPrice: 20000000 },
    { label: "Từ 20 - 30 triệu", minPrice: 20000000, maxPrice: 30000000 },
    { label: "Trên 30 triệu", minPrice: 30000000, maxPrice: null },
  ],
};

export const LAPTOP_MEGA_DATA = {
  categorySlug: "laptop",
  brandTitle: "Thương hiệu laptop",
  brands: [
    { id: "apple", label: " MacBook", color: "#111827", fontWeight: 700 },
    { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800, letterSpacing: "0.06em" },
    { id: "lenovo", label: "Lenovo", color: "#dc2626", fontWeight: 800 },
    { id: "dell", label: "DELL", color: "#0369a1", fontWeight: 800 },
    { id: "hp", label: "hp", color: "#0284c7", fontWeight: 800 },
    { id: "acer", label: "acer", color: "#65a30d", fontWeight: 800, fontStyle: "italic" },
    { id: "lg", label: "LG", color: "#be123c", fontWeight: 800 },
    { id: "msi", label: "msi", color: "#dc2626", fontWeight: 800, fontStyle: "italic" },
    { id: "gigabyte", label: "GIGABYTE", color: "#1e3a8a", fontWeight: 800 },
  ],
  priceRanges: [
    { label: "Dưới 15 triệu", minPrice: 0, maxPrice: 15000000 },
    { label: "Từ 15 - 20 triệu", minPrice: 15000000, maxPrice: 20000000 },
    { label: "Từ 20 - 25 triệu", minPrice: 20000000, maxPrice: 25000000 },
    { label: "Từ 25 - 35 triệu", minPrice: 25000000, maxPrice: 35000000 },
    { label: "Trên 35 triệu", minPrice: 35000000, maxPrice: null },
  ],
};

// Nhóm "Linh kiện, Màn hình": Màn hình được gộp chung làm 1 category con cùng với các linh kiện.
// Khi di chuột vào bất kỳ category con nào sẽ hiển thị Thương hiệu & Phân khúc giá của category con đó.
export const PC_PARTS_MEGA_DATA = {
  title: "Linh kiện máy tính & Màn hình",
  categories: [
    {
      slug: "cpu",
      label: "CPU",
      image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "intel", label: "Intel", color: "#0284c7", fontWeight: 800 },
        { id: "amd", label: "AMD", color: "#dc2626", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 5 triệu", minPrice: 0, maxPrice: 5000000 },
        { label: "Từ 5 - 10 triệu", minPrice: 5000000, maxPrice: 10000000 },
        { label: "Từ 10 - 15 triệu", minPrice: 10000000, maxPrice: 15000000 },
        { label: "Trên 15 triệu", minPrice: 15000000, maxPrice: null },
      ],
    },
    {
      slug: "main",
      label: "Main",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
        { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 3 triệu", minPrice: 0, maxPrice: 3000000 },
        { label: "Từ 3 - 6 triệu", minPrice: 3000000, maxPrice: 6000000 },
        { label: "Từ 6 - 10 triệu", minPrice: 6000000, maxPrice: 10000000 },
        { label: "Trên 10 triệu", minPrice: 10000000, maxPrice: null },
      ],
    },
    {
      slug: "ram",
      label: "RAM",
      image: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "kingston", label: "Kingston", color: "#dc2626", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
        { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
        { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
        { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
      ],
    },
    {
      slug: "o-cung",
      label: "Ổ cứng",
      image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "samsung", label: "SAMSUNG", color: "#1d4ed8", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
        { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
        { label: "Từ 3 - 6 triệu", minPrice: 3000000, maxPrice: 6000000 },
        { label: "Trên 6 triệu", minPrice: 6000000, maxPrice: null },
      ],
    },
    {
      slug: "nguon",
      label: "Nguồn",
      image: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
        { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
        { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
        { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
      ],
    },
    {
      slug: "vga",
      label: "VGA",
      image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 8 triệu", minPrice: 0, maxPrice: 8000000 },
        { label: "Từ 8 - 15 triệu", minPrice: 8000000, maxPrice: 15000000 },
        { label: "Từ 15 - 25 triệu", minPrice: 15000000, maxPrice: 25000000 },
        { label: "Trên 25 triệu", minPrice: 25000000, maxPrice: null },
      ],
    },
    {
      slug: "tan-nhiet",
      label: "Tản nhiệt",
      image: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 1 triệu", minPrice: 0, maxPrice: 1000000 },
        { label: "Từ 1 - 3 triệu", minPrice: 1000000, maxPrice: 3000000 },
        { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
        { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
      ],
    },
    {
      slug: "case",
      label: "Case",
      image: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 1 triệu", minPrice: 0, maxPrice: 1000000 },
        { label: "Từ 1 - 2.5 triệu", minPrice: 1000000, maxPrice: 2500000 },
        { label: "Từ 2.5 - 5 triệu", minPrice: 2500000, maxPrice: 5000000 },
        { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
      ],
    },
    {
      slug: "man-hinh",
      label: "Màn hình",
      image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "dell", label: "DELL", color: "#0369a1", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 3 triệu", minPrice: 0, maxPrice: 3000000 },
        { label: "Từ 3 - 6 triệu", minPrice: 3000000, maxPrice: 6000000 },
        { label: "Từ 6 - 12 triệu", minPrice: 6000000, maxPrice: 12000000 },
        { label: "Trên 12 triệu", minPrice: 12000000, maxPrice: null },
      ],
    },
  ],
};

// Nhóm "Chuột, Bàn phím": Khi di chuột vào từng category con sẽ hiển thị Thương hiệu & Phân khúc giá của category con đó.
export const MOUSE_KB_MEGA_DATA = {
  title: "Chuột, Bàn phím & Lót chuột",
  categories: [
    {
      slug: "chuot",
      label: "Chuột máy tính",
      image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "logitech", label: "Logitech", color: "#0284c7", fontWeight: 800 },
        { id: "razer", label: "Razer", color: "#16a34a", fontWeight: 800 },
        { id: "asus", label: "ASUS ROG", color: "#dc2626", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 500 nghìn", minPrice: 0, maxPrice: 500000 },
        { label: "Từ 500 nghìn - 1.5 triệu", minPrice: 500000, maxPrice: 1500000 },
        { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
        { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: null },
      ],
    },
    {
      slug: "ban-phim",
      label: "Bàn phím",
      image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "akko", label: "Akko", color: "#7c3aed", fontWeight: 800 },
        { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
        { id: "apple", label: " Apple", color: "#111827", fontWeight: 700 },
      ],
      priceRanges: [
        { label: "Dưới 1 triệu", minPrice: 0, maxPrice: 1000000 },
        { label: "Từ 1 - 2 triệu", minPrice: 1000000, maxPrice: 2000000 },
        { label: "Từ 2 - 3.5 triệu", minPrice: 2000000, maxPrice: 3500000 },
        { label: "Trên 3.5 triệu", minPrice: 3500000, maxPrice: null },
      ],
    },
    {
      slug: "lot-chuot",
      label: "Lót chuột",
      image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=160&q=80",
      brands: [
        { id: "razer", label: "Razer", color: "#16a34a", fontWeight: 800 },
      ],
      priceRanges: [
        { label: "Dưới 300 nghìn", minPrice: 0, maxPrice: 300000 },
        { label: "Từ 300 - 600 nghìn", minPrice: 300000, maxPrice: 600000 },
        { label: "Từ 600 nghìn - 1 triệu", minPrice: 600000, maxPrice: 1000000 },
        { label: "Trên 1 triệu", minPrice: 1000000, maxPrice: null },
      ],
    },
  ],
};

export const HERO_SLIDES = [
  {
    id: "slide-z8",
    tabTop: "GALAXY Z8 SERIES",
    tabSub: "Gập mở đẳng cấp",
    brand: "SAMSUNG",
    title: "Galaxy Z Fold8 Ultra | Fold8 | Flip8",
    priceText: "Giá từ 26.99 Triệu",
    perks: [
      { top: "Lên đời trợ giá", big: "5 Triệu" },
      { top: "Tặng gói Google AI pro", big: "3 Triệu" },
      { top: "Trả Góp", big: "0% Tối đa 24 tháng" },
    ],
    studentNote: "S-Student | S-Teacher Giảm thêm 500.000đ",
    ctaLink: "/category/dien-thoai/samsung",
    image:
      "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-ip",
    tabTop: "IPHONE 15 PRO MAX",
    tabSub: "Sẵn hàng. Giao liền tay!",
    brand: " APPLE",
    title: "iPhone 15 Pro Max Khung Titan",
    priceText: "Giá từ 29.99 Triệu",
    perks: [
      { top: "Thu cũ lên đời", big: "4 Triệu" },
      { top: "Giảm thanh toán", big: "1 Triệu" },
      { top: "Trả Góp", big: "0% Lãi suất" },
    ],
    studentNote: "Smember giảm thêm đến 500.000đ",
    ctaLink: "/category/dien-thoai/apple",
    image:
      "https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-mac",
    tabTop: "MACBOOK PRO M6",
    tabSub: "Hiệu năng đỉnh cao",
    brand: " MacBook",
    title: "MacBook Pro 14 M6 2026 Chính Hãng",
    priceText: "Giá từ 54.99 Triệu",
    perks: [
      { top: "Trợ giá lên đời", big: "5 Triệu" },
      { top: "S-Student giảm", big: "1.5 Triệu" },
      { top: "Trả Góp", big: "0% Kỳ hạn 12T" },
    ],
    studentNote: "Tặng kèm Voucher phụ kiện 500.000đ",
    ctaLink: "/product-detail",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-asus",
    tabTop: "LAPTOP GAMING",
    tabSub: "Quà tặng đến 12 triệu",
    brand: "ASUS ROG",
    title: "ASUS ROG Zephyrus G14 OLED RTX 4060",
    priceText: "Giá từ 46.99 Triệu",
    perks: [
      { top: "Trợ giá lên đời", big: "4 Triệu" },
      { top: "Quà tặng ROG", big: "3 Triệu" },
      { top: "Trả Góp", big: "0% Lãi suất" },
    ],
    studentNote: "S-Student | S-Teacher Giảm thêm 1.000.000đ",
    ctaLink: "/category/laptop/asus",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-pc",
    tabTop: "LINH KIỆN & MÀN HÌNH",
    tabSub: "Build PC cực chất",
    brand: "CUSTOM PC",
    title: "Linh Kiện Máy Tính & Màn Hình Đồ Họa",
    priceText: "Ưu đãi đến 25%",
    perks: [
      { top: "Tặng tản nhiệt", big: "1.5 Triệu" },
      { top: "Miễn phí", big: "Lắp Ráp" },
      { top: "Bảo hành", big: "36 Tháng" },
    ],
    studentNote: "Giảm thêm 500K khi mua kèm Màn hình",
    ctaLink: "/category/vga",
    image:
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=85",
  },
];
