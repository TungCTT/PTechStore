export const ALL_15_CATEGORIES = [
  {
    slug: "laptop",
    label: "Laptop",
    shortLabel: "Laptop",
    group: "laptop",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "cpu",
    label: "CPU",
    shortLabel: "CPU",
    group: "core",
    image:
      "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "main",
    label: "Mainboard",
    shortLabel: "Mainboard",
    group: "core",
    image:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "vga",
    label: "Card màn hình",
    shortLabel: "Card màn hình",
    group: "core",
    image:
      "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "ram",
    label: "RAM",
    shortLabel: "RAM",
    group: "core",
    image:
      "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "o-cung-ssd",
    fallbackSlug: "o-cung",
    label: "Ổ cứng SSD",
    shortLabel: "Ổ cứng SSD",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "o-cung-hdd",
    fallbackSlug: "o-cung",
    label: "Ổ cứng HDD",
    shortLabel: "Ổ cứng HDD",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "case",
    label: "Case máy tính",
    shortLabel: "Case máy tính",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "nguon",
    label: "Nguồn máy tính",
    shortLabel: "Nguồn máy tính",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1587202372616-b43abea06c2a?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "tan-nhiet-cpu",
    fallbackSlug: "tan-nhiet",
    label: "Tản nhiệt CPU",
    shortLabel: "Tản nhiệt CPU",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "tan-nhiet-case",
    fallbackSlug: "tan-nhiet",
    label: "Tản nhiệt Case",
    shortLabel: "Tản nhiệt Case",
    group: "storage-power-cool",
    image:
      "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "man-hinh",
    label: "Màn hình",
    shortLabel: "Màn hình",
    group: "monitor",
    image:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "chuot",
    label: "Chuột",
    shortLabel: "Chuột",
    group: "gear",
    image:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "ban-phim",
    label: "Bàn phím",
    shortLabel: "Bàn phím",
    group: "gear",
    image:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=240&q=80",
  },
  {
    slug: "tai-nghe",
    label: "Tai nghe",
    shortLabel: "Tai nghe",
    group: "gear",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80",
  },
];

export const SIDEBAR_MENU_ITEMS = [
  {
    id: "laptop",
    label: "Laptop",
    icon: "laptop",
    categorySlug: "laptop",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "cpu",
    label: "CPU - Bộ vi xử lý",
    icon: "cpu",
    categorySlug: "cpu",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "main",
    label: "Mainboard - Bo mạch chủ",
    icon: "main",
    categorySlug: "main",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "vga",
    label: "Card màn hình (VGA)",
    icon: "vga",
    categorySlug: "vga",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "ram",
    label: "RAM - Bộ nhớ trong",
    icon: "ram",
    categorySlug: "ram",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "storage",
    label: "Ổ cứng SSD, HDD",
    icon: "storage",
    categorySlug: null,
    isGroupOnly: true,
    hasMegaMenu: true,
  },
  {
    id: "case-psu",
    label: "Case, Nguồn máy tính",
    icon: "case",
    categorySlug: null,
    isGroupOnly: true,
    hasMegaMenu: true,
  },
  {
    id: "cooling",
    label: "Tản nhiệt CPU, Case",
    icon: "cooling",
    categorySlug: null,
    isGroupOnly: true,
    hasMegaMenu: true,
  },
  {
    id: "monitor",
    label: "Màn hình máy tính",
    icon: "monitor",
    categorySlug: "man-hinh",
    isGroupOnly: false,
    hasMegaMenu: true,
  },
  {
    id: "gear",
    label: "Chuột, Bàn phím, Tai nghe",
    icon: "mouse",
    categorySlug: null,
    isGroupOnly: true,
    hasMegaMenu: true,
  },
  {
    id: "build-pc",
    label: "Xây dựng cấu hình (Build PC)",
    icon: "build",
    customPath: "/build-pc",
    isGroupOnly: false,
    hasMegaMenu: false,
  },
];

export const LAPTOP_MEGA_DATA = {
  categorySlug: "laptop",
  brandTitle: "Thương hiệu Laptop",
  priceTitle: "Phân khúc giá Laptop",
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

export const SINGLE_MEGA_CONFIGS = {
  laptop: LAPTOP_MEGA_DATA,
  cpu: {
    categorySlug: "cpu",
    brandTitle: "Thương hiệu CPU",
    priceTitle: "Phân khúc giá CPU",
    brands: [
      { id: "intel", label: "Intel Core", color: "#0284c7", fontWeight: 800 },
      { id: "amd", label: "AMD Ryzen", color: "#dc2626", fontWeight: 800 },
    ],
    priceRanges: [
      { label: "Dưới 4 triệu", minPrice: 0, maxPrice: 4000000 },
      { label: "Từ 4 - 8 triệu", minPrice: 4000000, maxPrice: 8000000 },
      { label: "Từ 8 - 12 triệu", minPrice: 8000000, maxPrice: 12000000 },
      { label: "Trên 12 triệu", minPrice: 12000000, maxPrice: null },
    ],
  },
  main: {
    categorySlug: "main",
    brandTitle: "Thương hiệu Mainboard",
    priceTitle: "Phân khúc giá Mainboard",
    brands: [
      { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
      { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
      { id: "gigabyte", label: "GIGABYTE", color: "#1e3a8a", fontWeight: 800 },
    ],
    priceRanges: [
      { label: "Dưới 3 triệu", minPrice: 0, maxPrice: 3000000 },
      { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
      { label: "Từ 5 - 8 triệu", minPrice: 5000000, maxPrice: 8000000 },
      { label: "Trên 8 triệu", minPrice: 8000000, maxPrice: null },
    ],
  },
  vga: {
    categorySlug: "vga",
    brandTitle: "Thương hiệu Card màn hình",
    priceTitle: "Phân khúc giá VGA",
    brands: [
      { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
      { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
      { id: "gigabyte", label: "GIGABYTE", color: "#1e3a8a", fontWeight: 800 },
    ],
    priceRanges: [
      { label: "Dưới 8 triệu", minPrice: 0, maxPrice: 8000000 },
      { label: "Từ 8 - 15 triệu", minPrice: 8000000, maxPrice: 15000000 },
      { label: "Từ 15 - 25 triệu", minPrice: 15000000, maxPrice: 25000000 },
      { label: "Trên 25 triệu", minPrice: 25000000, maxPrice: null },
    ],
  },
  ram: {
    categorySlug: "ram",
    brandTitle: "Thương hiệu RAM",
    priceTitle: "Phân khúc giá RAM",
    brands: [
      { id: "kingston", label: "Kingston", color: "#dc2626", fontWeight: 800 },
      { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
    ],
    priceRanges: [
      { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
      { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
      { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
      { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
    ],
  },
  monitor: {
    categorySlug: "man-hinh",
    brandTitle: "Thương hiệu Màn hình",
    priceTitle: "Phân khúc giá Màn hình",
    brands: [
      { id: "dell", label: "DELL", color: "#0369a1", fontWeight: 800 },
      { id: "lg", label: "LG", color: "#be123c", fontWeight: 800 },
      { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
      { id: "samsung", label: "SAMSUNG", color: "#1d4ed8", fontWeight: 800 },
      { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
      { id: "acer", label: "Acer", color: "#65a30d", fontWeight: 800 },
    ],
    priceRanges: [
      { label: "Dưới 3 triệu", minPrice: 0, maxPrice: 3000000 },
      { label: "Từ 3 - 6 triệu", minPrice: 3000000, maxPrice: 6000000 },
      { label: "Từ 6 - 10 triệu", minPrice: 6000000, maxPrice: 10000000 },
      { label: "Trên 10 triệu", minPrice: 10000000, maxPrice: null },
    ],
  },
};

export const GROUP_MEGA_CONFIGS = {
  storage: {
    title: "Ổ cứng SSD & HDD",
    categories: [
      {
        slug: "o-cung-ssd",
        label: "Ổ cứng SSD",
        image:
          "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "samsung", label: "SAMSUNG", color: "#1d4ed8", fontWeight: 800 },
          { id: "kingston", label: "Kingston", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
          { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
          { label: "Từ 3 - 6 triệu", minPrice: 3000000, maxPrice: 6000000 },
          { label: "Trên 6 triệu", minPrice: 6000000, maxPrice: null },
        ],
      },
      {
        slug: "o-cung-hdd",
        label: "Ổ cứng HDD",
        image:
          "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "samsung", label: "SAMSUNG", color: "#1d4ed8", fontWeight: 800 },
          { id: "kingston", label: "Kingston", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
          { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
          { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: null },
        ],
      },
    ],
  },
  "case-psu": {
    title: "Case & Nguồn máy tính",
    categories: [
      {
        slug: "case",
        label: "Case máy tính",
        image:
          "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
          { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
          { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
          { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
          { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: null },
        ],
      },
      {
        slug: "nguon",
        label: "Nguồn máy tính",
        image:
          "https://images.unsplash.com/photo-1587202372616-b43abea06c2a?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
          { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
          { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
          { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
          { label: "Từ 3 - 5 triệu", minPrice: 3000000, maxPrice: 5000000 },
          { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
        ],
      },
    ],
  },
  cooling: {
    title: "Tản nhiệt CPU & Tản nhiệt Case",
    categories: [
      {
        slug: "tan-nhiet-cpu",
        label: "Tản nhiệt CPU",
        image:
          "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
          { id: "asus", label: "ASUS ROG", color: "#dc2626", fontWeight: 800 },
          { id: "msi", label: "MSI", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1 triệu", minPrice: 0, maxPrice: 1000000 },
          { label: "Từ 1 - 3 triệu", minPrice: 1000000, maxPrice: 3000000 },
          { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: null },
        ],
      },
      {
        slug: "tan-nhiet-case",
        label: "Tản nhiệt Case",
        image:
          "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
          { id: "asus", label: "ASUS", color: "#0f172a", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 500 nghìn", minPrice: 0, maxPrice: 500000 },
          { label: "Từ 500 nghìn - 1.5 triệu", minPrice: 500000, maxPrice: 1500000 },
          { label: "Trên 1.5 triệu", minPrice: 1500000, maxPrice: null },
        ],
      },
    ],
  },
  gear: {
    title: "Chuột, Bàn phím & Tai nghe",
    categories: [
      {
        slug: "chuot",
        label: "Chuột",
        image:
          "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "logitech", label: "Logitech", color: "#0284c7", fontWeight: 800 },
          { id: "razer", label: "Razer", color: "#16a34a", fontWeight: 800 },
          { id: "asus", label: "ASUS ROG", color: "#dc2626", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 1 triệu", minPrice: 0, maxPrice: 1000000 },
          { label: "Từ 1 - 2.5 triệu", minPrice: 1000000, maxPrice: 2500000 },
          { label: "Trên 2.5 triệu", minPrice: 2500000, maxPrice: null },
        ],
      },
      {
        slug: "ban-phim",
        label: "Bàn phím",
        image:
          "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "akko", label: "Akko", color: "#7c3aed", fontWeight: 800 },
          { id: "corsair", label: "Corsair", color: "#0f172a", fontWeight: 800 },
          { id: "apple", label: " Apple", color: "#111827", fontWeight: 700 },
        ],
        priceRanges: [
          { label: "Dưới 1.5 triệu", minPrice: 0, maxPrice: 1500000 },
          { label: "Từ 1.5 - 3 triệu", minPrice: 1500000, maxPrice: 3000000 },
          { label: "Trên 3 triệu", minPrice: 3000000, maxPrice: null },
        ],
      },
      {
        slug: "tai-nghe",
        label: "Tai nghe",
        image:
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=160&q=80",
        brands: [
          { id: "sony", label: "Sony", color: "#0f172a", fontWeight: 800 },
          { id: "apple", label: " Apple", color: "#111827", fontWeight: 700 },
          { id: "razer", label: "Razer", color: "#16a34a", fontWeight: 800 },
          { id: "logitech", label: "Logitech", color: "#0284c7", fontWeight: 800 },
        ],
        priceRanges: [
          { label: "Dưới 2 triệu", minPrice: 0, maxPrice: 2000000 },
          { label: "Từ 2 - 5 triệu", minPrice: 2000000, maxPrice: 5000000 },
          { label: "Trên 5 triệu", minPrice: 5000000, maxPrice: null },
        ],
      },
    ],
  },
};

export const PC_PARTS_MEGA_DATA = {
  title: "Linh kiện PC & Màn hình",
  categories: ALL_15_CATEGORIES.filter((c) => c.slug !== "laptop" && !["chuot", "ban-phim", "tai-nghe"].includes(c.slug)),
};

export const MOUSE_KB_MEGA_DATA = GROUP_MEGA_CONFIGS.gear;

export const HERO_SLIDES = [
  {
    id: "slide-build-pc",
    tabTop: "TỰ BUILD CẤU HÌNH PC",
    tabSub: "Lắp ráp miễn phí, BH 36T",
    brand: "CUSTOM PC",
    title: "Xây Dựng Cấu Hình PC Gaming & Đồ Họa",
    priceText: "Ưu đãi linh kiện đến 25%",
    perks: [
      { top: "Tặng tản nhiệt", big: "1.5 Triệu" },
      { top: "Miễn phí", big: "Lắp Ráp" },
      { top: "Bảo hành", big: "36 Tháng" },
    ],
    studentNote: "Giảm thêm 500K khi mua kèm Màn hình",
    ctaLink: "/build-pc",
    image:
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-gaming-laptop",
    tabTop: "LAPTOP GAMING & ĐỒ HỌA",
    tabSub: "Quà tặng đến 5 triệu",
    brand: "ASUS ROG / MSI",
    title: "ASUS ROG Zephyrus G14 OLED RTX 4060",
    priceText: "Giá từ 46.99 Triệu",
    perks: [
      { top: "Ưu đãi P-Member", big: "2 Triệu" },
      { top: "Quà tặng Gear", big: "3 Triệu" },
      { top: "Trả Góp", big: "0% Lãi suất" },
    ],
    studentNote: "P-Student | P-Teacher Giảm thêm 1.000.000đ",
    ctaLink: "/category/laptop",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-macbook",
    tabTop: "MACBOOK & ULTRABOOK",
    tabSub: "Mỏng nhẹ, hiệu năng đỉnh",
    brand: " MacBook",
    title: "MacBook Pro 14 & MacBook Air M3 Chính Hãng",
    priceText: "Giá từ 27.99 Triệu",
    perks: [
      { top: "P-Member giảm", big: "1 Triệu" },
      { top: "P-Student giảm", big: "1.5 Triệu" },
      { top: "Trả Góp", big: "0% Kỳ hạn 12T" },
    ],
    studentNote: "Tặng kèm Voucher Gear & Phụ kiện 500.000đ",
    ctaLink: "/category/laptop/apple",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-cpu-vga",
    tabTop: "NÂNG CẤP CPU & VGA",
    tabSub: "Chiến mượt mọi tựa game",
    brand: "NVIDIA / INTEL / AMD",
    title: "Combo Card Đồ Họa RTX 4070 Super & Core i7 / Ryzen 7",
    priceText: "Chỉ từ 10.49 Triệu",
    perks: [
      { top: "Giảm combo", big: "1.2 Triệu" },
      { top: "Miễn phí", big: "Cài đặt & Test" },
      { top: "Bảo hành", big: "36 Tháng" },
    ],
    studentNote: "Hỗ trợ trả góp 0% - Bảo hành chính hãng 36 tháng",
    ctaLink: "/category/vga",
    image:
      "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "slide-monitor-gear",
    tabTop: "MÀN HÌNH & GAMING GEAR",
    tabSub: "Chuột, Phím, Tai nghe -30%",
    brand: "PRO GEAR SETUP",
    title: "Màn Hình Gaming 180Hz & Gear Logitech / Razer / Akko",
    priceText: "Chỉ từ 1.99 Triệu",
    perks: [
      { top: "Ưu đãi Gear", big: "Đến 30%" },
      { top: "Đổi mới", big: "Trong 30 ngày" },
      { top: "Giao nhanh", big: "Nội thành 2H" },
    ],
    studentNote: "Combo Chuột + Phím cơ + Tai nghe giảm thêm 15%",
    ctaLink: "/category/man-hinh",
    image:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=85",
  },
];
