export const formatVND = (amount) => {
  if (amount == null || Number.isNaN(Number(amount))) return "0đ";
  return `${Number(amount).toLocaleString("vi-VN")}đ`;
};

export const SUB_CATEGORIES = [
  { id: "laptop", name: "Laptop", icon: "laptop" },
  { id: "cpu", name: "CPU", icon: "chip" },
  { id: "vga", name: "Card màn hình", icon: "pc" },
  { id: "man-hinh", name: "Màn hình", icon: "monitor" },
  { id: "build-pc", name: "Build PC", icon: "build" },
  { id: "ban-phim", name: "Gaming Gear", icon: "chip" },
];

export const PROMO_BANNERS = [
  {
    id: "banner-asus",
    brand: "ASUS",
    title: "Laptop ASUS Vivobook",
    priceLabel: "Chỉ từ 17.890.000đ",
    tradeInAmount: "4 Triệu",
    studentAmount: "1 Triệu",
    installmentText: "Trả góp 0% kỳ hạn 12 tháng",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
    bgGradient: "linear-gradient(95deg, #060b19 0%, #0d2664 52%, #1d4ed8 100%)",
  },
  {
    id: "banner-acer",
    brand: "acer",
    title: "Laptop Acer Gaming Aspire 7",
    priceLabel: "Giá từ 25.990.000đ",
    tradeInAmount: "4 Triệu",
    studentAmount: "1 Triệu",
    installmentText: "Trả góp 0% kỳ hạn 12 tháng",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
    bgGradient: "linear-gradient(95deg, #070d1f 0%, #0f3178 52%, #0284c7 100%)",
  },
];

export const LAPTOP_BRANDS = [
  { id: "all", label: "Tất cả", color: "#1e293b", isText: true },
  { id: "apple", label: "MacBook", color: "#334155", fontWeight: 700 },
  { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800, letterSpacing: "0.06em" },
  { id: "lenovo", label: "Lenovo", color: "#dc2626", fontWeight: 800 },
  { id: "msi", label: "msi", color: "#111827", fontWeight: 800, fontStyle: "italic" },
  { id: "acer", label: "acer", color: "#65a30d", fontWeight: 800, fontStyle: "italic" },
  { id: "hp", label: "hp", color: "#0284c7", fontWeight: 800 },
  { id: "dell", label: "DELL", color: "#0369a1", fontWeight: 800 },
  { id: "gigabyte", label: "GIGABYTE", color: "#1e3a8a", fontWeight: 800 },
  { id: "lg", label: "LG", color: "#be123c", fontWeight: 800 },
];

export const VOUCHERS = [
  {
    id: "v-1",
    percent: "6%",
    title: "Voucher laptop 6%",
    desc: "Tối đa 600k, áp dụng toàn bộ Laptop (trừ...",
    expiry: "22:30 30/11/2026",
  },
  {
    id: "v-2",
    percent: "6%",
    title: "Giảm không giới hạn",
    desc: "Áp dụng toàn bộ Laptop (trừ Macbook)",
    expiry: "22:30 30/11/2026",
  },
];

export const USAGE_NEEDS = [
  {
    id: "office",
    name: "Văn phòng",
    keyword: "Văn phòng",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "gaming",
    name: "Gaming",
    keyword: "Gaming",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "thin-light",
    name: "Mỏng nhẹ",
    keyword: "Slim",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "graphics",
    name: "Đồ họa - kỹ thuật",
    keyword: "Đồ họa",
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "student",
    name: "Sinh viên",
    keyword: "Aspire",
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "touch",
    name: "Cảm ứng",
    keyword: "Cảm ứng",
    image:
      "https://images.unsplash.com/photo-1585790050230-5dd28404ccb9?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "ai",
    name: "Laptop AI",
    keyword: "AI",
    image:
      "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=240&q=80",
  },
];

export const FEATURED_PRODUCTS = [
  {
    id: "feat-1",
    brand: "asus",
    name: "Laptop ASUS Vivobook Go 14 E1404FA-EB1941W",
    cpuTag: "R5-40",
    gpuTag: "AMD Radeon",
    specLine: '8GB  512GB  14" Full HD',
    price: 18890000,
    oldPrice: 22990000,
    discountPercent: 18,
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "feat-2",
    brand: "asus",
    name: "Laptop ASUS Vivobook 16 X1607CA-MB399W",
    cpuTag: "U7-255H",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  16" WUXGA',
    price: 28990000,
    oldPrice: 36490000,
    discountPercent: 21,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "feat-3",
    brand: "dell",
    name: "Laptop Dell 14 DC14250 DC4C5375W1 - Bảo hành 2...",
    cpuTag: "CORE 5-120U",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  14" Full HD+',
    price: 28990000,
    oldPrice: 31390000,
    discountPercent: 8,
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "feat-4",
    brand: "acer",
    name: "Laptop Acer Swift Air 14 SFA14-I31-55NR",
    cpuTag: "CORE 5-320",
    gpuTag: "Intel Graphics",
    specLine: '12GB  512GB  14" WUXGA',
    price: 24990000,
    oldPrice: null,
    discountPercent: null,
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "feat-5",
    brand: "lenovo",
    name: "Laptop Lenovo LOQ 15IRH11E 83Y9003VVN",
    cpuTag: "CORE 5-205H",
    gpuTag: "RTX 3050",
    specLine: '8GB  512GB  15.3" WUXGA',
    price: 26990000,
    oldPrice: 36990000,
    discountPercent: 27,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
];

export const FILTER_CHIPS_COMMON = [
  { id: "filter-all", label: "Bộ lọc", icon: "funnel", isPrimary: true },
  { id: "in-stock", label: "Sẵn hàng", icon: "truck" },
  { id: "new-arrival", label: "Hàng mới về", icon: "sparkles" },
  { id: "by-price", label: "Xem theo giá", icon: "price", hasDropdown: true },
  { id: "brand", label: "Hãng sản xuất", hasDropdown: true },
];

export const PRICE_RANGE_OPTIONS = [
  { id: "all", label: "Tất cả mức giá", min: null, max: null },
  { id: "under-2m", label: "Dưới 2 triệu", min: null, max: 2000000 },
  { id: "2m-5m", label: "2 - 5 triệu", min: 2000000, max: 5000000 },
  { id: "5m-15m", label: "5 - 15 triệu", min: 5000000, max: 15000000 },
  { id: "15m-25m", label: "15 - 25 triệu", min: 15000000, max: 25000000 },
  { id: "over-25m", label: "Trên 25 triệu", min: 25000000, max: null },
];

export const SORT_OPTIONS = [
  { id: "popular", label: "Phổ biến", icon: "star" },
  { id: "hot-promo", label: "Khuyến mãi HOT", icon: "percent" },
  { id: "price-asc", label: "Giá Thấp - Cao", icon: "asc" },
  { id: "price-desc", label: "Giá Cao - Thấp", icon: "desc" },
];

export const CATEGORY_PRODUCTS = [
  {
    id: "cat-p1",
    brand: "lenovo",
    need: "gaming",
    name: "Laptop Lenovo LOQ 15IRH11E 83Y9003VVN",
    cpuTag: "CORE 5-205H",
    gpuTag: "RTX 3050",
    specLine: '8GB  512GB  15.3" WUXGA',
    price: 26990000,
    oldPrice: 36990000,
    discountPercent: 27,
    smemberText: "P-Member giảm đến 270.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    rating: null,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p2",
    brand: "lenovo",
    need: "ai",
    name: "Laptop Lenovo IdeaPad Slim 3 14IPH11 83UQ003NVN",
    cpuTag: "U5-322",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  14" WUXGA',
    price: 24990000,
    oldPrice: 27990000,
    discountPercent: 11,
    smemberText: "P-Member giảm đến 250.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: "AI",
    rating: null,
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p3",
    brand: "asus",
    need: "thin-light",
    name: "Laptop ASUS Zenbook 14 UX3405CA-ST1713W",
    cpuTag: "U5-225H",
    gpuTag: "Intel Arc",
    specLine: '16GB  512GB  14.0" 3K',
    price: 32490000,
    oldPrice: 38990000,
    discountPercent: 17,
    smemberText: "P-Member giảm đến 325.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: "AI",
    rating: null,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p4",
    brand: "lenovo",
    need: "office",
    name: "Laptop Lenovo IdeaPad Slim 3 14AHP10 83K9004RVN",
    cpuTag: "R7-155",
    gpuTag: "AMD Radeon",
    specLine: '8GB  512GB  14" WUXGA',
    price: 22990000,
    oldPrice: 27990000,
    discountPercent: 18,
    smemberText: "P-Member giảm đến 230.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: "Office",
    rating: null,
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p5",
    brand: "acer",
    need: "student",
    name: "Laptop Acer Aspire Go 15 AI AG15-52P-52WT",
    cpuTag: "U5-115U",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  15.6" Full HD',
    price: 22990000,
    oldPrice: 29990000,
    discountPercent: 23,
    smemberText: "P-Member giảm đến 230.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    rating: null,
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p6",
    brand: "acer",
    need: "gaming",
    name: "Laptop Acer Gaming Nitro ProPanel ANV15-52-50VA",
    cpuTag: "CORE 5-210H",
    gpuTag: "RTX 3050",
    specLine: '16GB  512GB  15.6" Full HD',
    price: 27990000,
    oldPrice: 29990000,
    discountPercent: 7,
    smemberText: "P-Member giảm đến 280.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: null,
    rating: null,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p7",
    brand: "asus",
    need: "gaming",
    name: "Laptop ASUS TUF Gaming A15 FA506NCG-HN329W",
    cpuTag: "R7-8845HS",
    gpuTag: "RTX 3050",
    specLine: '16GB  512GB  15.6" Full HD',
    price: 27990000,
    oldPrice: 37490000,
    discountPercent: 25,
    smemberText: "P-Member giảm đến 280.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: null,
    rating: null,
    image:
      "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p8",
    brand: "macbook",
    need: "graphics",
    name: "MacBook Air M5 13 inch 2026 10CPU 8GPU 16GB 512GB Sạ...",
    cpuTag: "Apple M5",
    gpuTag: "8 nhân GPU",
    specLine: '16GB  512GB  13.6" 2.5K',
    price: 33490000,
    oldPrice: 36590000,
    discountPercent: 8,
    smemberText: "P-Member giảm đến 335.000đ",
    studentText: "P-Student giảm thêm 500.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    rating: 5,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p9",
    brand: "msi",
    need: "gaming",
    name: "Laptop MSI Katana 15 B13VEK-2440VN",
    cpuTag: "i7-13620H",
    gpuTag: "RTX 4050",
    specLine: '16GB  1TB  15.6" Full HD',
    price: 34990000,
    oldPrice: 35490000,
    discountPercent: 1,
    smemberText: "P-Member giảm đến 350.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    rating: null,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "cat-p10",
    brand: "hp",
    need: "ai",
    name: "Laptop HP Omnibook 5 16-AG1069AU BZ7T1PA",
    cpuTag: "R5 AI 340",
    gpuTag: "AMD Radeon",
    specLine: '16GB  512GB  16" WUXGA',
    price: 25990000,
    oldPrice: 27690000,
    discountPercent: 6,
    smemberText: "P-Member giảm đến 260.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Trả góp 0% - 0đ phụ phí - 0đ trả trước - kỳ hạn đến 18 tháng",
    badgeOverlay: "AI",
    rating: null,
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
  },
];

export const SEO_TOC = [
  { id: "1", text: "1. Laptop (máy tính xách tay) là gì?", level: 1 },
  { id: "2", text: "2. Giá laptop bao nhiêu tiền?", level: 1 },
  { id: "2.1", text: "2.1. Bảng giá laptop theo nhu cầu", level: 2 },
  { id: "2.2", text: "2.2. Bảng giá laptop theo thương hiệu", level: 2 },
  { id: "2.3", text: "2.3. Bảng giá laptop theo phân khúc", level: 2 },
  { id: "2.4", text: "2.4. Cập nhật giá các mẫu laptop mới", level: 2 },
  { id: "3", text: "3. Laptop - Phục vụ công việc, học tập, giải trí", level: 1 },
  { id: "4", text: "4. Lợi ích khi sử dụng máy tính laptop là gì?", level: 1 },
  { id: "5", text: "5. Một số thông số kỹ thuật cần biết về laptop", level: 1 },
  { id: "5.1", text: "5.1. CPU", level: 2 },
  { id: "5.2", text: "5.2. RAM", level: 2 },
  { id: "5.3", text: "5.3. Ổ cứng", level: 2 },
  { id: "5.4", text: "5.4. GPU", level: 2 },
  { id: "5.5", text: "5.5. NPU", level: 2 },
  { id: "5.6", text: "5.6. Màn hình", level: 2 },
  { id: "5.7", text: "5.7. Pin", level: 2 },
  { id: "5.8", text: "5.8. Hệ điều hành", level: 2 },
  { id: "5.9", text: "5.9. Cổng kết nối", level: 2 },
  { id: "5.10", text: "5.10. Kích thước và trọng lượng", level: 2 },
  { id: "6", text: "6. Các loại laptop theo nhu cầu sử dụng", level: 1 },
];

export const NEWS_ARTICLES = [
  {
    id: "n-1",
    title:
      'So sánh Acer Swift Go 14 AI và ASUS Zenbook S14: Đâu là ultrabook "chân ái" cho...',
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "n-2",
    title:
      "ASUS Zenbook chiếm 50% thị phần laptop Windows cao cấp tại Việt Nam, con số gây bất...",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "n-3",
    title:
      "ASUS ra mắt Zenbook 14 (2026): Thiết kế mỏng nhẹ, pin lâu, màu sắc trẻ trung",
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "n-4",
    title:
      'Trên tay ASUS Zenbook 14 UX3480: Vỏ gốm màu "độc bản", đưa Core Ultra 9 386H...',
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "n-5",
    title:
      "Đánh giá hiệu năng Acer Gaming Nitro ProPanel ANV15-52-50RB: RTX 4050 liệu có đ...",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=240&q=80",
  },
];

const CATEGORY_IMAGE_POOLS = {
  "ban-phim": [
    "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=500&q=80",
  ],
  chuot: [
    "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=500&q=80",
  ],
  cpu: [
    "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=500&q=80",
  ],
  main: [
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80",
  ],
  ram: [
    "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=500&q=80",
  ],
  "o-cung-ssd": [
    "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=500&q=80",
  ],
  "o-cung-hdd": [
    "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=500&q=80",
  ],
  "o-cung": [
    "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=500&q=80",
  ],
  nguon: [
    "https://images.unsplash.com/photo-1587202372616-b43abea06c2a?auto=format&fit=crop&w=500&q=80",
  ],
  vga: [
    "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=500&q=80",
  ],
  "graphics-card": [
    "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=500&q=80",
  ],
  "tan-nhiet-cpu": [
    "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=500&q=80",
  ],
  "tan-nhiet-case": [
    "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=500&q=80",
  ],
  "tan-nhiet": [
    "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=500&q=80",
  ],
  case: [
    "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=500&q=80",
  ],
  "man-hinh": [
    "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&w=500&q=80",
  ],
  "tai-nghe": [
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80",
  ],
  laptop: [
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80",
  ],
};

export const resolveProductImage = (p, index = 0) => {
  const firstVariant = p?.variants?.[0];
  const rawUrl = p?.images?.[0]?.url || firstVariant?.imageUrl || "";
  if (rawUrl && !rawUrl.includes("placehold.co")) {
    return rawUrl;
  }

  const catSlug = (p?.category?.slug || "").toLowerCase();
  const nameLower = (p?.name || "").toLowerCase();

  let poolKey = catSlug;
  if (!CATEGORY_IMAGE_POOLS[poolKey]) {
    if (nameLower.includes("bàn phím") || nameLower.includes("keyboard")) poolKey = "ban-phim";
    else if (nameLower.includes("chuột") || nameLower.includes("mouse")) poolKey = "chuot";
    else if (nameLower.includes("cpu") || nameLower.includes("ryzen") || nameLower.includes("core i")) poolKey = "cpu";
    else if (nameLower.includes("mainboard")) poolKey = "main";
    else if (nameLower.includes("ram ")) poolKey = "ram";
    else if (nameLower.includes("hdd")) poolKey = "o-cung-hdd";
    else if (nameLower.includes("ssd") || nameLower.includes("ổ cứng")) poolKey = "o-cung-ssd";
    else if (nameLower.includes("nguồn")) poolKey = "nguon";
    else if (nameLower.includes("vga") || nameLower.includes("rtx")) poolKey = "vga";
    else if (nameLower.includes("tản nhiệt case") || nameLower.includes("quạt case")) poolKey = "tan-nhiet-case";
    else if (nameLower.includes("tản nhiệt")) poolKey = "tan-nhiet-cpu";
    else if (nameLower.includes("case")) poolKey = "case";
    else if (nameLower.includes("màn hình") || nameLower.includes("ultrasharp")) poolKey = "man-hinh";
    else if (nameLower.includes("tai nghe") || nameLower.includes("airpods") || nameLower.includes("wh-")) poolKey = "tai-nghe";
    else poolKey = "laptop";
  }

  const pool = CATEGORY_IMAGE_POOLS[poolKey] || CATEGORY_IMAGE_POOLS.laptop;
  return pool[index % pool.length];
};

export const mapApiProductToCard = (p, index = 0) => {
  const fallback = CATEGORY_PRODUCTS[index % CATEGORY_PRODUCTS.length];
  const firstVariant = p.variants?.[0];

  const rawPrice = Number(firstVariant?.price) || fallback.price;
  const rawDiscounted = Number(firstVariant?.discountedPrice);
  const hasRealPromo =
    rawDiscounted > 0 && rawDiscounted < rawPrice;

  const price = hasRealPromo ? rawDiscounted : rawPrice;
  const oldPrice = hasRealPromo
    ? rawPrice
    : Math.round((price * 1.15) / 10000) * 10000;
  const discountPercent =
    oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 12;

  const catSlug = (p.category?.slug || "").toLowerCase();
  const catName = p.category?.name || "";
  const isLaptop =
    catSlug === "laptop" || catName.toLowerCase() === "laptop";

  const specs = Array.isArray(p.specifications) ? p.specifications : [];
  const cpuTag = specs[0]?.value || p.brand?.name || "Chính hãng";
  const gpuTag = specs[1]?.value || catName || "Mới 100%";

  const firstVariantAttrs = (firstVariant?.attributes || [])
    .map((a) => a.value)
    .filter(Boolean);
  const specLine =
    firstVariantAttrs.length > 0
      ? firstVariantAttrs.join("  •  ")
      : specs[2]?.value || `${p.brand?.name || ""} ${catName}`.trim();

  // Gather unique attribute chips across variants for this product
  const chipSet = new Set();
  (p.variants || []).forEach((v) => {
    (v.attributes || []).forEach((attr) => {
      if (attr?.value && chipSet.size < 4) {
        chipSet.add(attr.value);
      }
    });
  });
  const specChips = Array.from(chipSet);

  const variants = Array.isArray(p.variants) ? p.variants : [];
  const totalStock = variants.reduce(
    (sum, v) => sum + (Number(v?.stock) || 0),
    0
  );
  const inStock = variants.length > 0 ? totalStock > 0 : true;

  return {
    id: p.id,
    brand: (p.brand?.slug || p.brand?.name || fallback.brand).toLowerCase(),
    brandName: p.brand?.name || fallback.brand,
    categorySlug: catSlug,
    isLaptop,
    totalStock,
    inStock,
    need: fallback.need,
    name: p.name,
    cpuTag,
    gpuTag,
    specLine,
    specChips,
    price,
    oldPrice,
    discountPercent,
    smemberText: `P-Member giảm đến ${formatVND(Math.round(price * 0.01))}`,
    studentText: isLaptop
      ? "P-Student giảm thêm đến 1.000.000đ"
      : "Bảo hành chính hãng 12 - 36 tháng",
    promoNote:
      price >= 300000
        ? "Tích điểm P-Member & dùng Voucher giảm đến 500.000đ"
        : "Tích điểm P-Member · Bảo hành chính hãng 1 đổi 1",
    badgeOverlay: isLaptop ? fallback.badgeOverlay : null,
    rating:
      Number(p.reviewCount) > 0 && Number(p.averageRating) > 0
        ? Number(Number(p.averageRating).toFixed(1))
        : null,
    reviewCount: Number(p.reviewCount) || 0,
    comingSoon: false,
    image: resolveProductImage(p, index),
  };
};

