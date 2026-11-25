// Seed dữ liệu mẫu qua REST API của backend-service.
// Chạy: node backend-service/scripts/seed.mjs   (backend phải đang chạy, cần Node 18+)
// Biến môi trường tuỳ chọn: API_URL, ADMIN_EMAIL, ADMIN_PASSWORD
// Script chạy lại nhiều lần được: đồng bộ đầy đủ 15 danh mục chuẩn PTechStore (Laptop, Linh kiện PC, Màn hình, Gaming Gear) và loại bỏ sản phẩm ngoài scope.

const API_URL = process.env.API_URL || "http://localhost:8080/ptech";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@ptechstore.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin12345";

let token = "";

async function api(method, path, body) {
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`${method} ${path} -> HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  if (!res.ok || (json.code !== undefined && json.code !== 1000)) {
    throw new Error(`${method} ${path} -> ${json.code ?? res.status}: ${json.message ?? text.slice(0, 200)}`);
  }
  return json.result;
}

const img = (label, color = "1f2937") =>
  `https://placehold.co/800x800/${color}/ffffff/png?text=${encodeURIComponent(label)}`;

const today = new Date();
const isoDate = (offsetDays) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

async function ensureByName(label, existing, key, items, create) {
  const map = new Map(existing.map((e) => [e[key], e]));
  for (const item of items) {
    if (map.has(item[key])) continue;
    map.set(item[key], await create(item));
    console.log(`  + ${label}: ${item[key]}`);
  }
  return map;
}

const brands = [
  ["Apple", "apple"], ["Samsung", "samsung"], ["Dell", "dell"], ["ASUS", "asus"],
  ["Lenovo", "lenovo"], ["Sony", "sony"], ["Logitech", "logitech"], ["Acer", "acer"],
  ["HP", "hp"], ["MSI", "msi"], ["GIGABYTE", "gigabyte"], ["LG", "lg"],
  ["Intel", "intel"], ["AMD", "amd"], ["Kingston", "kingston"], ["Corsair", "corsair"],
  ["Razer", "razer"], ["Akko", "akko"], ["Seagate", "seagate"],
].map(([name, slug]) => ({ name, slug, logoUrl: img(name, "111827") }));

const categories = [
  ["Laptop", "laptop"],
  ["CPU", "cpu"],
  ["Mainboard", "main"],
  ["VGA - Card màn hình", "vga"],
  ["RAM", "ram"],
  ["Ổ cứng SSD", "o-cung-ssd"],
  ["Ổ cứng HDD", "o-cung-hdd"],
  ["Case máy tính", "case"],
  ["Nguồn máy tính", "nguon"],
  ["Tản nhiệt CPU", "tan-nhiet-cpu"],
  ["Tản nhiệt Case", "tan-nhiet-case"],
  ["Màn hình", "man-hinh"],
  ["Chuột", "chuot"],
  ["Bàn phím", "ban-phim"],
  ["Tai nghe", "tai-nghe"],
].map(([name, slug]) => ({ name, slug }));

const suppliers = [
  { name: "FPT Trading", contactInfo: "0281234567", address: "Quận 7, TP.HCM" },
  { name: "Digiworld", contactInfo: "0287654321", address: "Quận 3, TP.HCM" },
];

const tiers = [
  { tierName: "Bronze", minPoints: 0, discountRate: 0, description: "Hạng mặc định" },
  { tierName: "Silver", minPoints: 500, discountRate: 2, description: "Giảm 2%" },
  { tierName: "Gold", minPoints: 2000, discountRate: 5, description: "Giảm 5%" },
  { tierName: "Platinum", minPoints: 5000, discountRate: 8, description: "Giảm 8%" },
];

// Quy chuẩn: Mỗi variant chỉ dùng tối đa 2 attribute là "Phiên bản" và/hoặc "Màu sắc"
// variants: [sku, price, stock, attributes]
const products = [
  // --- 1. Laptop ---
  {
    name: "MacBook Air 13 M3", brand: "Apple", categorySlug: "laptop",
    description: "Laptop mỏng nhẹ, chip Apple M3, pin đến 18 giờ.",
    specs: [["Chip", "Apple M3", "Cấu hình"], ["Màn hình", "13.6 inch Liquid Retina", "Màn hình"], ["Pin", "Đến 18 giờ", "Pin"]],
    variants: [
      ["MBA13-M3-8-256-MID", 27990000, 25, { "Phiên bản": "8GB - 256GB", "Màu sắc": "Midnight" }],
      ["MBA13-M3-8-256-SLV", 27990000, 20, { "Phiên bản": "8GB - 256GB", "Màu sắc": "Silver" }],
      ["MBA13-M3-16-512-MID", 34990000, 12, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Midnight" }],
      ["MBA13-M3-16-512-SLV", 34990000, 15, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Silver" }],
    ],
  },
  {
    name: "MacBook Pro 14 M3 Pro", brand: "Apple", categorySlug: "laptop",
    description: "Hiệu năng chuyên nghiệp với chip M3 Pro, màn hình Liquid Retina XDR.",
    specs: [["Chip", "Apple M3 Pro", "Cấu hình"], ["Màn hình", "14.2 inch XDR", "Màn hình"]],
    variants: [
      ["MBP14-M3P-18-512-SG", 49990000, 10, { "Phiên bản": "18GB - 512GB", "Màu sắc": "Space Gray" }],
      ["MBP14-M3P-18-512-SB", 49990000, 8, { "Phiên bản": "18GB - 512GB", "Màu sắc": "Space Black" }],
      ["MBP14-M3P-36-1TB-SG", 64990000, 5, { "Phiên bản": "36GB - 1TB", "Màu sắc": "Space Gray" }],
      ["MBP14-M3P-36-1TB-SB", 64990000, 6, { "Phiên bản": "36GB - 1TB", "Màu sắc": "Space Black" }],
    ],
  },
  {
    name: "Dell XPS 13 9340", brand: "Dell", categorySlug: "laptop",
    description: "Laptop cao cấp viền siêu mỏng, Intel Core Ultra.",
    specs: [["CPU", "Intel Core Ultra 7 155H", "Cấu hình"], ["Màn hình", "13.4 inch FHD+", "Màn hình"]],
    variants: [
      ["XPS13-U7-16-512", 41990000, 12, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Platinum" }],
      ["XPS13-U7-16-512-GRA", 41990000, 10, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Graphite" }],
      ["XPS13-U7-32-1TB-PLA", 47990000, 7, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Platinum" }],
      ["XPS13-U7-32-1TB", 47990000, 8, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Graphite" }],
    ],
  },
  {
    name: "ASUS ROG Zephyrus G14", brand: "ASUS", categorySlug: "laptop",
    description: "Laptop gaming 14 inch mạnh mẽ, RTX 4060.",
    specs: [["CPU", "Ryzen 9 8945HS", "Cấu hình"], ["GPU", "RTX 4060 8GB", "Cấu hình"], ["Màn hình", "14 inch 2.8K OLED 120Hz", "Màn hình"]],
    variants: [
      ["G14-R9-16-1TB-GRY", 46990000, 8, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Eclipse Gray" }],
      ["G14-R9-16-1TB-WHT", 46990000, 6, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Platinum White" }],
      ["G14-R9-32-1TB-GRY", 52990000, 5, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Eclipse Gray" }],
      ["G14-R9-32-1TB-WHT", 52990000, 5, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Platinum White" }],
    ],
  },
  {
    name: "Lenovo ThinkPad X1 Carbon Gen 12", brand: "Lenovo", categorySlug: "laptop",
    description: "Laptop doanh nhân siêu nhẹ, bàn phím ThinkPad huyền thoại.",
    specs: [["CPU", "Intel Core Ultra 7 155U", "Cấu hình"], ["Trọng lượng", "1.09 kg", "Thiết kế"]],
    variants: [
      ["X1C-G12-U7-16-512", 47990000, 10, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Black" }],
      ["X1C-G12-U7-32-1TB", 54990000, 7, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Black" }],
    ],
  },
  {
    name: "Laptop ASUS Vivobook 15 OLED A1505VA-L1114W", brand: "ASUS", categorySlug: "laptop",
    description: "Laptop văn phòng màn hình OLED rực rỡ, vi xử lý Intel Core i5 Gen 13.",
    specs: [["CPU", "Core i5-13500H", "Cấu hình"], ["GPU", "Intel Iris Xe", "Cấu hình"], ["Màn hình", "15.6 inch FHD OLED", "Màn hình"]],
    variants: [
      ["ASUS-V15-I5-16-512", 18490000, 20, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Bạc" }],
      ["ASUS-V15-I5-16-512-BLK", 18490000, 18, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
      ["ASUS-V15-I5-16-1TB-SLV", 20490000, 14, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Bạc" }],
      ["ASUS-V15-I5-16-1TB", 20490000, 15, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop ASUS TUF Gaming A15 FA506NC-HN017W", brand: "ASUS", categorySlug: "laptop",
    description: "Laptop Gaming quốc dân bền bỉ chuẩn quân đội, màn hình 144Hz mượt mà.",
    specs: [["CPU", "Ryzen 5 7535HS", "Cấu hình"], ["GPU", "RTX 3050 4GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["ASUS-TUF-R5-16-512", 19990000, 25, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Graphite Black" }],
      ["ASUS-TUF-R7-16-1TB", 23990000, 14, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Graphite Black" }],
    ],
  },
  {
    name: "Laptop Acer Gaming Nitro V ANV15-51-58AN", brand: "Acer", categorySlug: "laptop",
    description: "Laptop Gaming Acer Nitro V tản nhiệt 2 quạt, chiến mọi tựa game eSports & AAA.",
    specs: [["CPU", "Core i5-13420H", "Cấu hình"], ["GPU", "RTX 4050 6GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["ACER-NITROV-16-512", 23990000, 18, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop HP Pavilion 15-eg3091TU", brand: "HP", categorySlug: "laptop",
    description: "Laptop văn phòng cao cấp vỏ kim loại sang trọng, âm thanh B&O.",
    specs: [["CPU", "Core i7-1355U", "Cấu hình"], ["GPU", "Intel Iris Xe", "Cấu hình"], ["Màn hình", "15.6 inch FHD IPS", "Màn hình"]],
    variants: [
      ["HP-PAV15-I7-16-512", 20990000, 16, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Vàng Gold" }],
      ["HP-PAV15-I7-16-512-SLV", 20990000, 14, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Bạc" }],
    ],
  },
  {
    name: "Laptop MSI Gaming Katana 15 B13VFK", brand: "MSI", categorySlug: "laptop",
    description: "Laptop Gaming MSI Katana trang bị card đồ họa RTX 4060 8GB mạnh mẽ.",
    specs: [["CPU", "Core i7-13620H", "Cấu hình"], ["GPU", "RTX 4060 8GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["MSI-KATANA15-16-1TB", 28990000, 12, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop GIGABYTE Gaming G5 MF5", brand: "GIGABYTE", categorySlug: "laptop",
    description: "Laptop Gaming mỏng nhẹ trang bị RTX 4050, màn hình 144Hz.",
    specs: [["CPU", "Core i7-13620H", "Cấu hình"], ["GPU", "RTX 4050 6GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["GIGA-G5-16-512", 24490000, 14, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop LG Gram 14 2026 Siêu Nhẹ", brand: "LG", categorySlug: "laptop",
    description: "Laptop doanh nhân siêu nhẹ chỉ 999g, pin 72Wh dùng cả ngày.",
    specs: [["CPU", "Core Ultra 7 155H", "Cấu hình"], ["GPU", "Intel Arc", "Cấu hình"], ["Màn hình", "14 inch WUXGA IPS", "Màn hình"]],
    variants: [
      ["LG-GRAM14-16-512", 29990000, 10, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Trắng" }],
      ["LG-GRAM14-16-512-BLK", 29990000, 8, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },

  // --- 2. CPU ---
  {
    name: "CPU Intel Core i7-14700K (20 Nhân 28 Luồng)", brand: "Intel", categorySlug: "cpu",
    description: "Bộ vi xử lý Intel thế hệ 14 hiệu năng cao cho Gaming và Đồ họa.",
    specs: [["Socket", "LGA1700", "Cấu hình"], ["Số nhân / luồng", "20 nhân / 28 luồng", "Cấu hình"], ["Xung nhịp", "Lên đến 5.6 GHz", "Cấu hình"]],
    variants: [
      ["CPU-I7-14700K", 10490000, 20, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },
  {
    name: "CPU AMD Ryzen 7 7800X3D (8 Nhân 16 Luồng)", brand: "AMD", categorySlug: "cpu",
    description: "CPU Gaming mạnh mẽ nhất với công nghệ 3D V-Cache.",
    specs: [["Socket", "AM5", "Cấu hình"], ["Bộ nhớ đệm", "96MB L3 Cache", "Cấu hình"]],
    variants: [
      ["CPU-R7-7800X3D", 10990000, 15, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },
  {
    name: "CPU Intel Core i5-14600K (14 Nhân 20 Luồng)", brand: "Intel", categorySlug: "cpu",
    description: "CPU tầm trung quốc dân cho Build PC Gaming & Làm việc đa nhiệm.",
    specs: [["Socket", "LGA1700", "Cấu hình"], ["Số nhân / luồng", "14 nhân / 20 luồng", "Cấu hình"], ["Xung nhịp", "Lên đến 5.3 GHz", "Cấu hình"]],
    variants: [
      ["CPU-I5-14600K", 7490000, 25, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },
  {
    name: "CPU AMD Ryzen 5 7600X (6 Nhân 12 Luồng)", brand: "AMD", categorySlug: "cpu",
    description: "Bộ vi xử lý AMD AM5 hỗ trợ DDR5 & PCIe 5.0 xung nhịp cao.",
    specs: [["Socket", "AM5", "Cấu hình"], ["Xung nhịp", "Lên đến 5.3 GHz", "Cấu hình"]],
    variants: [
      ["CPU-R5-7600X", 5490000, 22, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },

  // --- 3. Mainboard ---
  {
    name: "Mainboard ASUS ROG Strix B760-F Gaming WiFi DDR5", brand: "ASUS", categorySlug: "main",
    description: "Bo mạch chủ ATX cao cấp hỗ trợ CPU Intel Gen 12/13/14.",
    specs: [["Chipset", "Intel B760", "Cấu hình"], ["Chuẩn RAM", "DDR5 (4 khe)", "Cấu hình"]],
    variants: [
      ["MB-B760F-WIFI", 6290000, 18, { "Phiên bản": "ATX DDR5" }],
    ],
  },
  {
    name: "Mainboard MSI MAG B650 Tomahawk WiFi", brand: "MSI", categorySlug: "main",
    description: "Bo mạch chủ AM5 bền bỉ cho CPU AMD Ryzen 7000/9000 Series.",
    specs: [["Chipset", "AMD B650", "Cấu hình"], ["Kết nối", "Wi-Fi 6E, 2.5G LAN", "Kết nối"]],
    variants: [
      ["MB-B650-TOMAHAWK", 5890000, 14, { "Phiên bản": "ATX DDR5" }],
    ],
  },
  {
    name: "Mainboard GIGABYTE B760M AORUS Elite AX DDR5", brand: "GIGABYTE", categorySlug: "main",
    description: "Bo mạch chủ mATX VRM mạnh mẽ tích hợp Wi-Fi 6E, 2 khe M.2 NVMe.",
    specs: [["Chipset", "Intel B760", "Cấu hình"], ["Form Factor", "Micro-ATX DDR5", "Thiết kế"]],
    variants: [
      ["MB-GIGA-B760M-AORUS", 4490000, 20, { "Phiên bản": "mATX DDR5 WiFi" }],
    ],
  },

  // --- 4. Card màn hình (VGA) ---
  {
    name: "VGA ASUS TUF Gaming GeForce RTX 4070 Super 12GB GDDR6X", brand: "ASUS", categorySlug: "vga",
    description: "Card đồ họa RTX 4070 Super 3 quạt tản nhiệt mát mẻ, chiến mượt 2K/4K.",
    specs: [["VRAM", "12GB GDDR6X", "Cấu hình"], ["Xung nhịp", "2595 MHz", "Hiệu năng"]],
    variants: [
      ["VGA-TUF-4070S-12G", 18490000, 10, { "Phiên bản": "OC Edition 12GB" }],
    ],
  },
  {
    name: "VGA MSI GeForce RTX 4060 GAMING X 8GB GDDR6", brand: "MSI", categorySlug: "vga",
    description: "Card màn hình RTX 4060 TWIN FROZR 9 êm ái, hỗ trợ DLSS 3 Frame Generation.",
    specs: [["VRAM", "8GB GDDR6", "Cấu hình"], ["Kiến trúc", "NVIDIA Ada Lovelace", "Hiệu năng"]],
    variants: [
      ["VGA-MSI-4060-GX", 8690000, 18, { "Phiên bản": "GAMING X 8GB" }],
    ],
  },
  {
    name: "VGA GIGABYTE GeForce RTX 4070 Ti Super Eagle OC 16GB", brand: "GIGABYTE", categorySlug: "vga",
    description: "Card đồ họa 16GB VRAM chuyên dụng cho Render 3D, AI và Gaming 4K.",
    specs: [["VRAM", "16GB GDDR6X", "Cấu hình"], ["Tản nhiệt", "WINDFORCE 3X", "Thiết kế"]],
    variants: [
      ["VGA-GIGA-4070TIS-16G", 23990000, 8, { "Phiên bản": "Eagle OC 16GB" }],
    ],
  },

  // --- 5. RAM ---
  {
    name: "RAM Kingston Fury Beast RGB 32GB (2x16GB) DDR5 6000MHz", brand: "Kingston", categorySlug: "ram",
    description: "Kit RAM DDR5 tốc độ cao tích hợp đèn LED RGB rực rỡ.",
    specs: [["Dung lượng", "32GB (2x16GB)", "Cấu hình"], ["Bus RAM", "6000MHz DDR5", "Cấu hình"]],
    variants: [
      ["RAM-KF-32G-6000", 3190000, 30, { "Phiên bản": "32GB (2x16GB) 6000MHz", "Màu sắc": "Đen RGB" }],
    ],
  },
  {
    name: "RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz", brand: "Corsair", categorySlug: "ram",
    description: "RAM DDR5 hỗ trợ Intel XMP 3.0 & AMD EXPO, đồng bộ LED iCUE.",
    specs: [["Dung lượng", "32GB (2x16GB)", "Cấu hình"], ["Bus RAM", "6000MHz DDR5", "Cấu hình"]],
    variants: [
      ["RAM-COR-VENG-32G-BLK", 3490000, 24, { "Phiên bản": "32GB (2x16GB) 6000MHz", "Màu sắc": "Đen" }],
      ["RAM-COR-VENG-32G-WHT", 3590000, 18, { "Phiên bản": "32GB (2x16GB) 6000MHz", "Màu sắc": "Trắng" }],
    ],
  },

  // --- 6. Ổ cứng SSD ---
  {
    name: "Ổ cứng SSD Samsung 990 PRO 1TB PCIe Gen 4.0 NVMe M.2", brand: "Samsung", categorySlug: "o-cung-ssd",
    description: "SSD NVMe tốc độ đọc lên đến 7450 MB/s chuyên cho Gaming & Đồ họa.",
    specs: [["Dung lượng", "1TB", "Cấu hình"], ["Tốc độ đọc", "7450 MB/s", "Hiệu năng"]],
    variants: [
      ["SSD-990PRO-1TB", 2890000, 40, { "Phiên bản": "1TB NVMe Gen 4" }],
      ["SSD-990PRO-2TB", 4990000, 20, { "Phiên bản": "2TB NVMe Gen 4" }],
    ],
  },
  {
    name: "Ổ cứng SSD Kingston NV2 1TB M.2 2280 PCIe 4.0 NVMe", brand: "Kingston", categorySlug: "o-cung-ssd",
    description: "SSD NVMe Gen 4 giá tốt, nâng cấp tốc độ cho PC và Laptop.",
    specs: [["Dung lượng", "1TB", "Cấu hình"], ["Tốc độ đọc", "3500 MB/s", "Hiệu năng"]],
    variants: [
      ["SSD-KING-NV2-1TB", 1590000, 45, { "Phiên bản": "1TB NVMe Gen 4" }],
      ["SSD-KING-NV2-500G", 990000, 50, { "Phiên bản": "500GB NVMe Gen 4" }],
    ],
  },

  // --- 7. Ổ cứng HDD ---
  {
    name: "Ổ cứng HDD Seagate Barracuda 2TB 3.5 inch SATA III 7200RPM", brand: "Seagate", categorySlug: "o-cung-hdd",
    description: "Ổ cứng HDD lưu trữ dung lượng lớn ổn định cho PC để bàn.",
    specs: [["Dung lượng", "2TB", "Cấu hình"], ["Tốc độ vòng quay", "7200 RPM • 256MB Cache", "Hiệu năng"]],
    variants: [
      ["HDD-SG-2TB-7200", 1690000, 30, { "Phiên bản": "2TB 3.5 inch" }],
      ["HDD-SG-4TB-5400", 2590000, 20, { "Phiên bản": "4TB 3.5 inch" }],
    ],
  },
  {
    name: "Ổ cứng HDD Seagate IronWolf 4TB 3.5 inch SATA III", brand: "Seagate", categorySlug: "o-cung-hdd",
    description: "Ổ cứng chuyên dụng cho Workstation và hệ thống lưu trữ dữ liệu 24/7.",
    specs: [["Dung lượng", "4TB", "Cấu hình"], ["Chuẩn kết nối", "SATA III 6Gb/s", "Kết nối"]],
    variants: [
      ["HDD-SG-IW-4TB", 3290000, 15, { "Phiên bản": "4TB IronWolf" }],
    ],
  },

  // --- 8. Case máy tính ---
  {
    name: "Case NZXT / Corsair 4000D Airflow Tempered Glass", brand: "Corsair", categorySlug: "case",
    description: "Vỏ case Mid-Tower mặt lưới thoáng khí tối ưu nhiệt độ linh kiện.",
    specs: [["Chuẩn Main", "ATX / Micro-ATX / Mini-ITX", "Thiết kế"]],
    variants: [
      ["CASE-4000D-BLK", 2190000, 16, { "Phiên bản": "Mid-Tower Airflow", "Màu sắc": "Đen" }],
      ["CASE-4000D-WHT", 2290000, 12, { "Phiên bản": "Mid-Tower Airflow", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Case ASUS TUF Gaming GT301 Mid-Tower ARGB", brand: "ASUS", categorySlug: "case",
    description: "Vỏ máy tính tặng kèm 4 quạt tản nhiệt và mặt kính cường lực bền bỉ.",
    specs: [["Chuẩn Main", "ATX / Micro-ATX", "Thiết kế"], ["Quạt kèm sẵn", "3 quạt ARGB + 1 quạt sau", "Thiết kế"]],
    variants: [
      ["CASE-ASUS-GT301", 1990000, 20, { "Phiên bản": "Mid-Tower ARGB", "Màu sắc": "Đen" }],
    ],
  },

  // --- 9. Nguồn máy tính ---
  {
    name: "Nguồn Corsair RM850e 850W 80 Plus Gold Full Modular ATX 3.0", brand: "Corsair", categorySlug: "nguon",
    description: "Nguồn máy tính chuẩn ATX 3.0 & PCIe 5.0 công suất thực 850W.",
    specs: [["Công suất", "850W", "Cấu hình"], ["Chứng nhận", "80 Plus Gold", "Hiệu năng"]],
    variants: [
      ["PSU-RM850E", 3290000, 22, { "Phiên bản": "850W 80 Plus Gold", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Nguồn MSI MAG A750GL PCIE5 750W 80 Plus Gold Full Modular", brand: "MSI", categorySlug: "nguon",
    description: "Nguồn 750W chuẩn ATX 3.0 tích hợp cáp 12VHPWR cho VGA RTX 40 Series.",
    specs: [["Công suất", "750W", "Cấu hình"], ["Chứng nhận", "80 Plus Gold Full Modular", "Hiệu năng"]],
    variants: [
      ["PSU-MSI-A750GL", 2590000, 26, { "Phiên bản": "750W ATX 3.0", "Màu sắc": "Đen" }],
    ],
  },

  // --- 10. Tản nhiệt CPU ---
  {
    name: "Tản nhiệt nước AIO Corsair iCUE LINK H150i RGB 360mm", brand: "Corsair", categorySlug: "tan-nhiet-cpu",
    description: "Tản nhiệt nước AIO 360mm thế hệ mới chỉ dùng 1 dây kết nối thông minh.",
    specs: [["Kích thước Rad", "360mm (3 quạt 120mm)", "Thiết kế"]],
    variants: [
      ["COOL-H150I-BLK", 4690000, 12, { "Phiên bản": "Rad 360mm", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Tản nhiệt nước AIO ASUS ROG Strix LC II 240 ARGB", brand: "ASUS", categorySlug: "tan-nhiet-cpu",
    description: "Tản nhiệt nước CPU 240mm bơm Asetek thế hệ 7, tương thích Intel & AMD.",
    specs: [["Kích thước Rad", "240mm (2 quạt 120mm)", "Thiết kế"], ["Hỗ trợ Socket", "LGA1700 / AM5", "Cấu hình"]],
    variants: [
      ["COOL-ASUS-LC240", 3490000, 16, { "Phiên bản": "Rad 240mm ARGB", "Màu sắc": "Đen" }],
    ],
  },

  // --- 11. Tản nhiệt Case ---
  {
    name: "Tản nhiệt Case Corsair iCUE AR120 RGB 120mm (Pack 3 Quạt)", brand: "Corsair", categorySlug: "tan-nhiet-case",
    description: "Bộ 3 quạt tản nhiệt vỏ case 120mm lưu lượng gió cao, 8 LED ARGB.",
    specs: [["Kích thước", "120mm x 3 Quạt", "Thiết kế"], ["Tốc độ", "400 - 1850 RPM PWM", "Hiệu năng"]],
    variants: [
      ["FAN-COR-AR120-3PK", 1190000, 30, { "Phiên bản": "Pack 3 Quạt 120mm", "Màu sắc": "Đen RGB" }],
    ],
  },
  {
    name: "Tản nhiệt Case ASUS TUF Gaming TF120 ARGB (Pack 3 Quạt)", brand: "ASUS", categorySlug: "tan-nhiet-case",
    description: "Quạt Case trục FDB siêu bền áp suất tĩnh cao, kèm Controller ARGB.",
    specs: [["Kích thước", "120mm x 3 Quạt", "Thiết kế"], ["Độ ồn", "29 dBA", "Hiệu năng"]],
    variants: [
      ["FAN-ASUS-TF120-3PK", 1090000, 25, { "Phiên bản": "Pack 3 Quạt + Hub", "Màu sắc": "Đen RGB" }],
    ],
  },

  // --- 12. Màn hình ---
  {
    name: "Dell UltraSharp U2723QE", brand: "Dell", categorySlug: "man-hinh",
    description: "Màn hình 27 inch 4K IPS Black, USB-C hub.",
    specs: [["Kích thước", "27 inch", "Màn hình"], ["Độ phân giải", "4K UHD (3840x2160)", "Màn hình"], ["Tấm nền", "IPS Black", "Màn hình"]],
    variants: [
      ["U2723QE-BLK", 14990000, 12, { "Phiên bản": "27 inch 4K IPS", "Màu sắc": "Black" }],
    ],
  },
  {
    name: "Màn hình Gaming LG UltraGear 27GR75Q-B 27 inch 2K 165Hz", brand: "LG", categorySlug: "man-hinh",
    description: "Màn hình Gaming 27 inch QHD IPS 165Hz 1ms, tương thích G-SYNC & FreeSync.",
    specs: [["Kích thước", "27 inch 165Hz", "Màn hình"], ["Độ phân giải", "2K QHD IPS 1ms", "Màn hình"]],
    variants: [
      ["MON-LG-27GR75Q", 6490000, 22, { "Phiên bản": "27 inch 2K 165Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Gaming ASUS TUF VG27AQ3A 27 inch 2K 180Hz", brand: "ASUS", categorySlug: "man-hinh",
    description: "Màn hình Gaming Fast IPS 2K 180Hz 1ms GTG, sRGB 130%.",
    specs: [["Kích thước", "27 inch 180Hz", "Màn hình"], ["Độ phân giải", "2K Fast IPS 1ms", "Màn hình"]],
    variants: [
      ["MON-ASUS-VG27AQ3A", 5990000, 20, { "Phiên bản": "27 inch 2K 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Samsung Odyssey G5 G50D 27 inch 2K 180Hz IPS", brand: "Samsung", categorySlug: "man-hinh",
    description: "Màn hình phẳng Odyssey G5 tấm nền Fast IPS 180Hz, chân đế xoay dọc Ergonomic.",
    specs: [["Kích thước", "27 inch 180Hz", "Màn hình"], ["Độ phân giải", "2K QHD IPS", "Màn hình"]],
    variants: [
      ["MON-SS-G50D-27", 5690000, 18, { "Phiên bản": "27 inch 2K 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình MSI PRO MP251 24.5 inch FHD IPS 100Hz", brand: "MSI", categorySlug: "man-hinh",
    description: "Màn hình văn phòng 24.5 inch IPS 100Hz chống chói bảo vệ mắt EyesErgo.",
    specs: [["Kích thước", "24.5 inch 100Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS", "Màn hình"]],
    variants: [
      ["MON-MSI-MP251", 2390000, 35, { "Phiên bản": "24.5 inch 100Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Gaming Acer Nitro VG240Y M3 24 inch FHD IPS 180Hz", brand: "Acer", categorySlug: "man-hinh",
    description: "Màn hình Gaming 24 inch tần số quét 180Hz, phản hồi 0.5ms cực mượt.",
    specs: [["Kích thước", "24 inch 180Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS 0.5ms", "Màn hình"]],
    variants: [
      ["MON-ACER-VG240Y", 2890000, 30, { "Phiên bản": "24 inch 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Đồ họa ASUS ProArt PA278CV 27 inch 2K 75Hz USB-C", brand: "ASUS", categorySlug: "man-hinh",
    description: "Màn hình chuẩn màu Calman Verified Delta E < 2, 100% sRGB & Rec.709.",
    specs: [["Kích thước", "27 inch USB-C", "Màn hình"], ["Độ chuẩn màu", "Delta E < 2 100% sRGB", "Màn hình"]],
    variants: [
      ["MON-ASUS-PA278CV", 8990000, 14, { "Phiên bản": "27 inch 2K ProArt", "Màu sắc": "Đen Bạc" }],
    ],
  },
  {
    name: "Màn hình LG 24MR400-B 24 inch FHD IPS 100Hz", brand: "LG", categorySlug: "man-hinh",
    description: "Màn hình 24 inch viền mỏng 3 cạnh, tấm nền IPS 100Hz sắc nét.",
    specs: [["Kích thước", "24 inch 100Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS", "Màn hình"]],
    variants: [
      ["MON-LG-24MR400", 2190000, 40, { "Phiên bản": "24 inch 100Hz", "Màu sắc": "Đen" }],
    ],
  },

  // --- 13. Chuột ---
  {
    name: "Chuột Gaming Logitech G Pro X Superlight 2 Wireless", brand: "Logitech", categorySlug: "chuot",
    description: "Chuột Esports siêu nhẹ 60g, cảm biến HERO 2 32.000 DPI, Polling Rate 4000Hz.",
    specs: [["Trọng lượng", "60g", "Thiết kế"], ["DPI", "32.000 DPI", "Cấu hình"]],
    variants: [
      ["MOUSE-GPX2-BLK", 3590000, 35, { "Phiên bản": "Superlight 2 Wireless", "Màu sắc": "Đen" }],
      ["MOUSE-GPX2-WHT", 3590000, 30, { "Phiên bản": "Superlight 2 Wireless", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Chuột Gaming Razer DeathAdder V3 Pro Wireless", brand: "Razer", categorySlug: "chuot",
    description: "Chuột công thái học siêu nhẹ 63g chuyên FPS.",
    specs: [["Cảm biến", "Focus Pro 30K", "Cấu hình"]],
    variants: [
      ["MOUSE-DAV3P-BLK", 3390000, 25, { "Phiên bản": "Wireless 30K DPI", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Chuột Gaming Không Dây ASUS ROG Harpe Ace Aim Lab Edition", brand: "ASUS", categorySlug: "chuot",
    description: "Chuột Esports siêu nhẹ 54g hợp tác cùng Aim Lab, cảm biến ROG AimPoint 36.000 DPI.",
    specs: [["Trọng lượng", "54g", "Thiết kế"], ["Cảm biến", "36.000 DPI", "Cấu hình"]],
    variants: [
      ["MOUSE-ROG-HARPE-BLK", 2890000, 24, { "Phiên bản": "Aim Lab Edition", "Màu sắc": "Đen" }],
      ["MOUSE-ROG-HARPE-WHT", 2990000, 18, { "Phiên bản": "Aim Lab Edition", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Logitech MX Master 3S", brand: "Logitech", categorySlug: "chuot",
    description: "Chuột không dây cao cấp, cảm biến 8000 DPI, click êm.",
    specs: [["Kết nối", "Bluetooth / Logi Bolt", "Kết nối"], ["DPI", "8000", "Cấu hình"]],
    variants: [
      ["MXM3S-GRA", 2490000, 60, { "Màu sắc": "Graphite" }],
      ["MXM3S-PAL", 2490000, 40, { "Màu sắc": "Pale Gray" }],
    ],
  },

  // --- 14. Bàn phím ---
  {
    name: "Bàn phím cơ không dây Akko MonsGeek M1W V3 Nhôm CNC", brand: "Akko", categorySlug: "ban-phim",
    description: "Bàn phím cơ Custom khung nhôm CNC nguyên khối, 3 chế độ kết nối, mạch xuôi Hotswap.",
    specs: [["Layout", "75% (82 phím)", "Thiết kế"], ["Kết nối", "Bluetooth / 2.4G / Type-C", "Kết nối"]],
    variants: [
      ["KB-M1WV3-SLV", 2590000, 28, { "Phiên bản": "Switch Piano Pro", "Màu sắc": "Bạc" }],
      ["KB-M1WV3-BLK", 2590000, 25, { "Phiên bản": "Switch Piano Pro", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Bàn phím cơ không dây Akko 3098B Plus World Tour Tokyo", brand: "Akko", categorySlug: "ban-phim",
    description: "Bàn phím cơ 98 phím PBT Dye-Sub chủ đề Tokyo, Hotswap 5 pin, LED RGB.",
    specs: [["Layout", "98 phím (96%)", "Thiết kế"], ["Switch", "Akko CS Jelly Pink", "Cấu hình"]],
    variants: [
      ["KB-3098B-TKY", 1990000, 32, { "Phiên bản": "Switch Jelly Pink", "Màu sắc": "Hồng Trắng" }],
    ],
  },
  {
    name: "Bàn phím cơ Akko 5075B Plus Dragon Ball Super Goku", brand: "Akko", categorySlug: "ban-phim",
    description: "Bàn phím cơ 75% có núm xoay âm lượng, đệm Gasket Mount êm ái.",
    specs: [["Layout", "75% + Núm xoay", "Thiết kế"], ["Kết nối", "3 Mode Không dây", "Kết nối"]],
    variants: [
      ["KB-5075B-GOKU", 2290000, 20, { "Phiên bản": "Switch Cream Yellow Pro", "Màu sắc": "Cam Goku" }],
    ],
  },
  {
    name: "Bàn phím cơ Gaming Corsair K70 RGB TKL Champion Series", brand: "Corsair", categorySlug: "ban-phim",
    description: "Bàn phím cơ Esports TKL tần số phản hồi 8000Hz Axon, khung nhôm máy bay.",
    specs: [["Layout", "TKL (87 phím)", "Thiết kế"], ["Polling Rate", "8000Hz Hyper-Polling", "Hiệu năng"]],
    variants: [
      ["KB-K70-TKL-BLK", 3490000, 18, { "Phiên bản": "Switch CORSAIR OPX", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Bàn phím Apple Magic Keyboard 2024 Touch ID", brand: "Apple", categorySlug: "ban-phim",
    description: "Bàn phím không dây chính hãng Apple tích hợp cảm biến vân tay Touch ID cho Mac.",
    specs: [["Kết nối", "Bluetooth / USB-C", "Kết nối"], ["Bảo mật", "Touch ID", "Tính năng"]],
    variants: [
      ["KB-MAGIC-TID-SLV", 3690000, 22, { "Phiên bản": "Touch ID USB-C", "Màu sắc": "Bạc" }],
      ["KB-MAGIC-TID-USBC-BLK", 3690000, 18, { "Phiên bản": "Touch ID USB-C", "Màu sắc": "Đen" }],
      ["KB-MAGIC-TID-NUM-SLV", 4190000, 15, { "Phiên bản": "Touch ID Numeric", "Màu sắc": "Bạc" }],
      ["KB-MAGIC-TID-BLK", 4190000, 15, { "Phiên bản": "Touch ID Numeric", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Logitech MX Keys S", brand: "Logitech", categorySlug: "ban-phim",
    description: "Bàn phím không dây có đèn nền thông minh.",
    specs: [["Kết nối", "Bluetooth / Logi Bolt", "Kết nối"], ["Pin", "Đến 10 ngày", "Pin"]],
    variants: [
      ["MXKS-GRA", 2790000, 45, { "Màu sắc": "Graphite" }],
    ],
  },

  // --- 15. Tai nghe ---
  {
    name: "Sony WH-1000XM5", brand: "Sony", categorySlug: "tai-nghe",
    description: "Tai nghe chống ồn hàng đầu, pin 30 giờ.",
    specs: [["Kết nối", "Bluetooth 5.2", "Kết nối"], ["Pin", "30 giờ", "Pin"]],
    variants: [
      ["WH1000XM5-BLK", 7990000, 35, { "Màu sắc": "Black" }],
      ["WH1000XM5-SLV", 7990000, 28, { "Màu sắc": "Silver" }],
    ],
  },
  {
    name: "AirPods Pro 2 USB-C", brand: "Apple", categorySlug: "tai-nghe",
    description: "Chống ồn chủ động, âm thanh không gian.",
    specs: [["Kết nối", "Bluetooth 5.3", "Kết nối"], ["Chip", "H2", "Cấu hình"]],
    variants: [
      ["APP2-USBC-WHT", 5990000, 50, { "Phiên bản": "USB-C MagSafe", "Màu sắc": "White" }],
    ],
  },
  {
    name: "Tai nghe Gaming Razer BlackShark V2 Pro Wireless", brand: "Razer", categorySlug: "tai-nghe",
    description: "Tai nghe Esports không dây driver TriForce Titanium 50mm, pin 70 giờ.",
    specs: [["Kết nối", "HyperSpeed 2.4G / Bluetooth", "Kết nối"], ["Pin", "70 giờ", "Pin"]],
    variants: [
      ["HS-RAZER-BSV2P-BLK", 4290000, 20, { "Phiên bản": "Wireless 2023", "Màu sắc": "Đen" }],
      ["HS-RAZER-BSV2P-WHT", 4290000, 15, { "Phiên bản": "Wireless 2023", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Tai nghe Gaming Logitech G Pro X 2 Lightspeed", brand: "Logitech", categorySlug: "tai-nghe",
    description: "Tai nghe Gaming màng loa Graphene 50mm âm thanh vòm DTS:X 2.0.",
    specs: [["Kết nối", "Lightspeed / Bluetooth / 3.5mm", "Kết nối"], ["Driver", "50mm Graphene", "Cấu hình"]],
    variants: [
      ["HS-LOGI-GPX2-BLK", 5190000, 18, { "Phiên bản": "Lightspeed Wireless", "Màu sắc": "Đen" }],
    ],
  },
];

async function main() {
  console.log(`Seeding ${API_URL}`);
  const auth = await api("POST", "/auth/token", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  token = auth.token;
  console.log("Đăng nhập admin thành công");

  console.log("Brands");
  const brandMap = await ensureByName("brand", await api("GET", "/brands"), "name", brands,
    (b) => api("POST", "/brands", b));

  console.log("Categories (15 danh mục chuẩn)");
  const existingCats = await api("GET", "/categories");
  const categoryBySlug = new Map(existingCats.map((c) => [c.slug, c]));
  for (const c of categories) {
    const existing = categoryBySlug.get(c.slug);
    if (!existing) {
      const created = await api("POST", "/categories", c);
      categoryBySlug.set(c.slug, created);
      console.log(`  + category: ${c.name} (${c.slug})`);
    } else if (existing.name !== c.name) {
      try {
        const updated = await api("PUT", `/categories/${existing.id}`, c);
        categoryBySlug.set(c.slug, updated);
        console.log(`  ~ category renamed: ${existing.name} -> ${c.name}`);
      } catch (e) {
        console.log(`  ! skip rename category ${existing.slug}: ${e.message}`);
      }
    }
  }

  console.log("Suppliers");
  await ensureByName("supplier", await api("GET", "/suppliers"), "name", suppliers,
    (s) => api("POST", "/suppliers", s));

  console.log("Tiers");
  await ensureByName("tier", await api("GET", "/tiers"), "tierName", tiers,
    (t) => api("POST", "/tiers", t));

  console.log("Cleanup off-scope products (Điện thoại / Máy tính bảng)");
  const allExistingAdmin = await api("GET", "/products/admin");
  const productMap = new Map(allExistingAdmin.map((p) => [p.name, p]));
  const variantIdBySku = new Map();
  allExistingAdmin.forEach((p) => (p.variants || []).forEach((v) => variantIdBySku.set(v.sku, v.id)));

  for (const p of allExistingAdmin) {
    const slug = (p.category?.slug || "").toLowerCase();
    if (["dien-thoai", "may-tinh-bang"].includes(slug) && p.status !== "INACTIVE") {
      try {
        await api("DELETE", `/products/${p.id}`);
        console.log(`  - deactivated off-scope product: ${p.name} (${slug})`);
      } catch (e) {
        console.log(`  ! could not deactivate ${p.name}: ${e.message}`);
      }
    }
  }

  console.log("Products & Variants");
  for (const p of products) {
    const targetCategory = categoryBySlug.get(p.categorySlug);
    const targetBrand = brandMap.get(p.brand);
    let currentProduct = productMap.get(p.name);

    if (!currentProduct) {
      currentProduct = await api("POST", "/products", {
        name: p.name,
        description: p.description,
        status: "ACTIVE",
        categoryId: targetCategory.id,
        brandId: targetBrand.id,
      });
      productMap.set(p.name, currentProduct);

      await api("POST", `/product-images/product/${currentProduct.id}`, { url: img(p.name) });
      await api("POST", `/product-images/product/${currentProduct.id}`, { url: img(`${p.name} 2`, "374151") });
      await api("POST", `/product-specifications/product/${currentProduct.id}`, {
        specifications: p.specs.map(([name, value, groupName]) => ({ name, value, groupName })),
      });
      console.log(`  + product: ${p.name}`);
    } else if (
      currentProduct.category?.id !== targetCategory.id ||
      currentProduct.status !== "ACTIVE"
    ) {
      currentProduct = await api("PUT", `/products/${currentProduct.id}`, {
        name: p.name,
        description: p.description,
        status: "ACTIVE",
        categoryId: targetCategory.id,
        brandId: targetBrand.id,
      });
      productMap.set(p.name, currentProduct);
      console.log(`  ~ synced product category/status: ${p.name} -> ${p.categorySlug}`);
    }

    for (const [sku, price, stock, attrs] of p.variants) {
      let variantId = variantIdBySku.get(sku);
      if (!variantId) {
        const variant = await api("POST", `/product-variants/product/${currentProduct.id}`, {
          sku, price, stock, imageUrl: img(`${p.name} ${Object.values(attrs)[0]}`),
        });
        variantId = variant.id;
        variantIdBySku.set(sku, variantId);
        console.log(`    + variant: ${sku}`);
      }
      // Đồng bộ lại attributes của tất cả variant (cả cũ lẫn mới) theo chuẩn "Phiên bản" & "Màu sắc"
      await api("PUT", `/variant-attributes/variant/${variantId}`, {
        attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })),
      });
    }
  }

  console.log("Promotions");
  const promotions = [
    {
      name: "Flash Sale cuối tuần",
      description: "Giảm giá phụ kiện và tai nghe",
      startDate: isoDate(-1),
      endDate: isoDate(60),
      items: [
        ["WH1000XM5-BLK", "PERCENTAGE", 15],
        ["WH1000XM5-SLV", "PERCENTAGE", 15],
        ["MXM3S-GRA", "FIXED", 300000],
        ["APP2-USBC-WHT", "PERCENTAGE", 10],
      ],
    },
    {
      name: "Ưu đãi Laptop & Linh kiện PC",
      description: "Giảm giá các dòng Laptop và linh kiện Build PC bán chạy",
      startDate: isoDate(-1),
      endDate: isoDate(30),
      items: [
        ["MBA13-M3-8-256-MID", "FIXED", 2000000],
        ["VGA-TUF-4070S-12G", "PERCENTAGE", 8],
        ["CPU-I7-14700K", "PERCENTAGE", 10],
      ],
    },
  ];
  await ensureByName("promotion", await api("GET", "/promotions"), "name", promotions, (pr) =>
    api("POST", "/promotions", {
      name: pr.name,
      description: pr.description,
      startDate: pr.startDate,
      endDate: pr.endDate,
      items: pr.items
        .filter(([sku]) => variantIdBySku.has(sku))
        .map(([sku, type, value]) => ({ variantId: variantIdBySku.get(sku), type, value })),
    }));

  console.log("Vouchers");
  const vouchers = [
    { code: "WELCOME10", type: "PERCENTAGE", value: 10, minOrderValue: 1000000, maxDiscount: 500000, usageLimit: 1000, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "GIAM200K", type: "FIXED", value: 200000, minOrderValue: 2000000, maxDiscount: 200000, usageLimit: 500, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "VIP15", type: "PERCENTAGE", value: 15, minOrderValue: 10000000, maxDiscount: 3000000, usageLimit: 100, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "LAPTOP6", type: "PERCENTAGE", value: 6, minOrderValue: 10000000, maxDiscount: 600000, usageLimit: 300, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "BUILDPC500", type: "FIXED", value: 500000, minOrderValue: 15000000, maxDiscount: 500000, usageLimit: 200, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "GEAR100K", type: "FIXED", value: 100000, minOrderValue: 1000000, maxDiscount: 100000, usageLimit: 500, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
    { code: "PTECH8", type: "PERCENTAGE", value: 8, minOrderValue: 5000000, maxDiscount: 1000000, usageLimit: 400, startDate: isoDate(-1), endDate: isoDate(90), isActive: true },
  ];
  await ensureByName("voucher", await api("GET", "/vouchers"), "code", vouchers, (v) => api("POST", "/vouchers", v));

  console.log("Customer mẫu");
  const customerEmail = "customer@ptechstore.com";
  const users = await api("GET", "/users");
  let customer = users.find((u) => u.email === customerEmail);
  if (!customer) {
    customer = await api("POST", "/users", {
      fullName: "Nguyễn Văn Khách",
      email: customerEmail,
      phone: "0901234567",
      password: "12345678",
    });
    await api("POST", "/addresses", {
      userId: customer.id,
      recipientName: "Nguyễn Văn Khách",
      phone: "0901234567",
      province: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Phường Bến Nghé",
      detailAddress: "1 Lê Lợi",
      isDefault: true,
    });
    console.log(`  + user: ${customerEmail} / 12345678`);
  }

  console.log("\nHoàn tất.");
  console.log(`Admin:    ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(`Customer: ${customerEmail} / 12345678`);
}

main().catch((err) => {
  console.error("Seed thất bại:", err.message);
  process.exit(1);
});
