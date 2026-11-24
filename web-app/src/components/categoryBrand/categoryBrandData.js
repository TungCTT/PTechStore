import { formatVND } from "../category/categoryData";

export { formatVND };

export const BRAND_CONFIGS = {
  asus: {
    id: "asus",
    name: "ASUS",
    heading: "Laptop ASUS",
    totalRemaining: 143,
    banners: [
      {
        id: "asus-b1",
        brand: "ASUS",
        title: "Laptop ASUS Zenbook",
        priceLabel: "Chỉ từ 30.990.000đ",
        tradeInAmount: "4 Triệu",
        studentAmount: "1 Triệu",
        installmentText: "Trả góp 0% kỳ hạn 12 tháng",
        image:
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #060b19 0%, #0d2664 52%, #1d4ed8 100%)",
      },
      {
        id: "asus-b2",
        brand: "ASUS",
        title: "Laptop ASUS Gaming ROG Strix",
        priceLabel: "Chỉ từ 46.590.000đ",
        tradeInAmount: "4 Triệu",
        studentAmount: "1 Triệu",
        installmentText: "Trả góp 0% kỳ hạn 12 tháng",
        image:
          "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #070d1f 0%, #112a6e 52%, #1e40af 100%)",
      },
    ],
    series: [
      { id: "vivobook", label: "VIVOBOOK" },
      { id: "vivobook-s", label: "VIVOBOOK S" },
      { id: "gaming", label: "GAMING" },
      { id: "zenbook", label: "ZENBOOK" },
      { id: "expertbook", label: "EXPERTBOOK" },
      { id: "rog", label: "ROG" },
      { id: "tuf", label: "TUF" },
    ],
    highlightTitle: "Các dòng laptop Asus nổi bật:",
    highlightTags: [
      "Asus Vivobook S16",
      "Asus Vivobook S14",
      "Asus Rog Strix G16",
      "Asus Rog Zephyrus G14",
    ],
    seoTitle: "Laptop Asus",
    seoDescription:
      "hẳn đã là thương hiệu không quá xa lạ với nhiều người, bởi đây là một trong những hãng sản xuất máy tính xách tay hàng đầu Việt Nam. Asus laptop hiện nay có mẫu mã vô cùng đa dạng với cấu hình khác nhau, thích hợp cho học sinh sinh viên, dân văn phòng và cả các game thủ. Để sở hữu cho mình chiếc máy tính xách tay Asus chính hãng mạnh mẽ & cao cấp, hãy đến với hệ thống PTechStore.",
    news: [
      {
        id: "an-1",
        title:
          "Đánh giá ASUS ProArt P14: Chi trăm củ mua chip Spark làm content, bạn sẽ được gì?",
        image:
          "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=240&q=80",
      },
      {
        id: "an-2",
        title:
          'So sánh Acer Swift Go 14 AI và ASUS Zenbook S14: Đâu là ultrabook "chân ái" cho...',
        image:
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=240&q=80",
      },
      {
        id: "an-3",
        title:
          "ASUS Zenbook chiếm 50% thị phần laptop Windows cao cấp tại Việt Nam, con số gây bất...",
        image:
          "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=240&q=80",
      },
      {
        id: "an-4",
        title:
          "ASUS ra mắt Zenbook 14 (2026): Thiết kế mỏng nhẹ, pin lâu, màu sắc trẻ trung",
        image:
          "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=240&q=80",
      },
    ],
  },
  macbook: {
    id: "macbook",
    name: "MacBook",
    heading: "Apple MacBook",
    totalRemaining: 68,
    banners: [
      {
        id: "mac-b1",
        brand: "APPLE",
        title: "MacBook Air M4 2026",
        priceLabel: "Chỉ từ 26.990.000đ",
        tradeInAmount: "4 Triệu",
        studentAmount: "1 Triệu",
        installmentText: "Trả góp 0% kỳ hạn 12 tháng",
        image:
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #0f172a 0%, #1e293b 52%, #334155 100%)",
      },
      {
        id: "mac-b2",
        brand: "APPLE",
        title: "MacBook Pro 14 & 16 M6",
        priceLabel: "Chỉ từ 49.990.000đ",
        tradeInAmount: "5 Triệu",
        studentAmount: "1.5 Triệu",
        installmentText: "Trả góp 0% kỳ hạn 12 tháng",
        image:
          "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #090d16 0%, #1e3a8a 52%, #2563eb 100%)",
      },
    ],
    series: [
      { id: "macbook-air", label: "MACBOOK AIR" },
      { id: "macbook-pro", label: "MACBOOK PRO" },
      { id: "macbook-m6", label: "CHIP M6 MỚI" },
      { id: "macbook-m5", label: "CHIP M5" },
      { id: "macbook-m4", label: "CHIP M4" },
    ],
    highlightTitle: "Các dòng MacBook nổi bật:",
    highlightTags: [
      "MacBook Pro 14 M6",
      "MacBook Air 13 M5",
      "MacBook Air 15 M4",
      "MacBook Pro 16 M5 Max",
    ],
    seoTitle: "Apple MacBook",
    seoDescription:
      "luôn là lựa chọn hàng đầu cho người dùng yêu thích thiết kế sang trọng, màn hình Liquid Retina chuẩn màu và hiệu năng vượt trội từ dòng chip Apple Silicon thế hệ mới.",
    news: [
      {
        id: "mn-1",
        title: "Đánh giá MacBook Pro 14 M6 2026: Hiệu năng AI và thời lượng pin 24 giờ ấn tượng",
        image:
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=240&q=80",
      },
      {
        id: "mn-2",
        title: "Nên mua MacBook Air 13 inch hay 15 inch cho công việc văn phòng & sáng tạo?",
        image:
          "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=240&q=80",
      },
    ],
  },
};

export const getBrandConfig = (
  brandSlug = "asus",
  categoryName = "Laptop",
  categorySlug = "laptop"
) => {
  const key = brandSlug.toLowerCase();
  const isLaptop = categorySlug.toLowerCase() === "laptop";

  if (isLaptop && BRAND_CONFIGS[key]) {
    return BRAND_CONFIGS[key];
  }

  const displayName =
    key === "apple" || key === "macbook"
      ? isLaptop
        ? "MacBook"
        : "Apple"
      : brandSlug.toUpperCase();

  const fullTitle = `${categoryName} ${displayName}`;

  return {
    ...BRAND_CONFIGS.asus,
    id: key,
    name: displayName,
    heading: fullTitle,
    banners: [
      {
        id: `${categorySlug}-${key}-b1`,
        brand: displayName,
        title: `${fullTitle} Chính Hãng`,
        priceLabel: "Ưu đãi giảm đến 25%",
        tradeInAmount: "2 Triệu",
        studentAmount: "500K",
        installmentText: "Trả góp 0% lãi suất - Bảo hành uy tín",
        image:
          "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #060b19 0%, #0d2664 52%, #1d4ed8 100%)",
      },
      {
        id: `${categorySlug}-${key}-b2`,
        brand: displayName,
        title: `Bộ sưu tập ${fullTitle} Mới Nhất`,
        priceLabel: "Sẵn hàng giao nhanh 2H",
        tradeInAmount: "2 Triệu",
        studentAmount: "500K",
        installmentText: "Cam kết chính hãng 100% xuất VAT",
        image:
          "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=500&q=80",
        bgGradient: "linear-gradient(95deg, #070d1f 0%, #112a6e 52%, #1e40af 100%)",
      },
    ],
    series: [],
    highlightTitle: `Các dòng ${fullTitle} nổi bật:`,
    highlightTags: [
      `${fullTitle} Chính hãng`,
      `${fullTitle} Giá tốt`,
      `${fullTitle} Mới 2026`,
    ],
    seoTitle: fullTitle,
    seoDescription: `chính hãng đang được phân phối tại hệ thống PTechStore với mức giá ưu đãi, đầy đủ chế độ bảo hành chính hãng 1 đổi 1, hỗ trợ trả góp 0% và giao hàng nhanh trong 2 giờ.`,
  };
};

export const BRAND_PRODUCTS = [
  {
    id: "asus-p1",
    brand: "asus",
    series: "zenbook",
    name: "Laptop ASUS Zenbook 14 UX3405CA-ST1713W",
    cpuTag: "U5-225H",
    gpuTag: "Intel Arc",
    specLine: '16GB  512GB  14.0" 3K',
    specChips: ["16GB", "512GB", "14 inches"],
    price: 32490000,
    oldPrice: 38990000,
    discountPercent: 17,
    smemberText: "P-Member giảm đến 325.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: "AI",
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p2",
    brand: "asus",
    series: "tuf",
    name: "Laptop ASUS TUF Gaming A15 FA506NCG-HN329W",
    cpuTag: "R7-8845HS",
    gpuTag: "RTX 3050",
    specLine: '16GB  512GB  15.6" Full HD',
    specChips: ["16GB", "512GB", "15.6 inches"],
    price: 27990000,
    oldPrice: 37490000,
    discountPercent: 25,
    smemberText: "P-Member giảm đến 280.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p3",
    brand: "asus",
    series: "vivobook",
    name: "Laptop ASUS Vivobook 16 X1607CA-MB399W",
    cpuTag: "U5-225H",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  16" WUXGA',
    specChips: ["16GB", "512GB", "16 inches"],
    price: 28990000,
    oldPrice: 31490000,
    discountPercent: 8,
    smemberText: "P-Member giảm đến 290.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p4",
    brand: "asus",
    series: "vivobook",
    name: "Laptop ASUS Vivobook Go 15 E1504FA-NJ454W",
    cpuTag: "CORE 3-304",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  15.6" Full HD',
    specChips: ["16GB", "512GB", "15.6 inches"],
    price: 16990000,
    oldPrice: 22990000,
    discountPercent: 26,
    smemberText: "P-Member giảm đến 170.000đ",
    studentText: "P-Student giảm thêm 800.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p5",
    brand: "asus",
    series: "vivobook-s",
    name: "Laptop ASUS Vivobook S 15 S5507QA-MA089WS",
    cpuTag: "CORE 7-150U",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  15.6" 3K OLED',
    specChips: ["16GB", "512GB", "15.6 inches"],
    price: 26490000,
    oldPrice: 29990000,
    discountPercent: 12,
    smemberText: "P-Member giảm đến 265.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p6",
    brand: "asus",
    series: "expertbook",
    name: "Laptop ASUS ExpertBook P1 P1403CVA-C5H16-63WS",
    cpuTag: "CORE 5-210H",
    gpuTag: "Intel Graphics",
    specLine: '16GB  512GB  14" Full HD',
    specChips: ["16GB", "512GB", "14 inches"],
    price: 24190000,
    oldPrice: 26990000,
    discountPercent: 10,
    smemberText: "P-Member giảm đến 242.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p7",
    brand: "asus",
    series: "rog",
    name: "Laptop ASUS ROG Strix G16 G614PH-TS118W",
    cpuTag: "R9-8940HX",
    gpuTag: "RTX 5050",
    specLine: '16GB  512GB  16" WQXGA',
    specChips: ["16GB", "512GB", "16 inches"],
    price: 49990000,
    oldPrice: 52990000,
    discountPercent: 6,
    smemberText: "P-Member giảm đến 500.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng Balo PTech + Giảm 20% khi mua kèm Chuột, Bàn phím cơ, Tai nghe",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p8",
    brand: "asus",
    series: "expertbook",
    name: "Laptop ASUS ExpertBook P3 PM3406CHA-LY0089W",
    cpuTag: "R7-8840HS",
    gpuTag: "AMD Radeon",
    specLine: '16GB  512GB  14" WUXGA',
    specChips: ["16GB", "512GB", "14 inches"],
    price: 25790000,
    oldPrice: 29990000,
    discountPercent: 14,
    smemberText: "P-Member giảm đến 258.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Mua kèm Chuột Asus Marshmallow MD100 giảm 50%",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p9",
    brand: "asus",
    series: "zenbook",
    name: "Laptop ASUS Zenbook A14 UX3407QA-QD299WS",
    cpuTag: "X PLUS X1P",
    gpuTag: "Adreno",
    specLine: '16GB  512GB  14" WUXGA',
    specChips: ["16GB", "512GB", "14 inches"],
    price: 28490000,
    oldPrice: 31990000,
    discountPercent: 11,
    smemberText: "P-Member giảm đến 285.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Giảm 5% tối đa 1.000.000đ cho thành viên P-Student, P-Teacher",
    badgeOverlay: null,
    comingSoon: true,
    image:
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "asus-p10",
    brand: "asus",
    series: "vivobook-s",
    name: "Laptop ASUS Vivobook S16 S3607CA-SH080W",
    cpuTag: "U5-225H",
    gpuTag: "Intel Arc",
    specLine: '16GB  512GB  16" Full HD',
    specChips: ["16GB", "512GB", "16 inches"],
    price: 27490000,
    oldPrice: 35990000,
    discountPercent: 24,
    smemberText: "P-Member giảm đến 275.000đ",
    studentText: "P-Student giảm thêm 1.000.000đ",
    promoNote: "Tặng ngay 1 chuột Bluetooth Asus MD102 khi đặt mua tại PTechStore",
    badgeOverlay: null,
    comingSoon: false,
    image:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80",
  },
];

