// Seed dữ liệu mẫu qua REST API của backend-service.
// Chạy: node backend-service/scripts/seed.mjs   (backend phải đang chạy, cần Node 18+)
// Biến môi trường tuỳ chọn: API_URL, ADMIN_EMAIL, ADMIN_PASSWORD
// Script chạy lại nhiều lần được: dữ liệu đã tồn tại sẽ được đồng bộ lại attributes chuẩn ("Phiên bản" & "Màu sắc").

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
  ["Lenovo", "lenovo"], ["Sony", "sony"], ["Logitech", "logitech"], ["Xiaomi", "xiaomi"],
  ["Acer", "acer"], ["HP", "hp"], ["MSI", "msi"], ["GIGABYTE", "gigabyte"],
  ["LG", "lg"], ["Intel", "intel"], ["AMD", "amd"], ["Kingston", "kingston"],
  ["Corsair", "corsair"], ["Razer", "razer"], ["Akko", "akko"],
].map(([name, slug]) => ({ name, slug, logoUrl: img(name, "111827") }));

const categories = [
  ["Laptop", "laptop"],
  ["Điện thoại", "dien-thoai"],
  ["Máy tính bảng", "may-tinh-bang"],
  ["Màn hình", "man-hinh"],
  ["CPU", "cpu"],
  ["Mainboard", "main"],
  ["RAM", "ram"],
  ["Ổ cứng", "o-cung"],
  ["Nguồn máy tính", "nguon"],
  ["VGA - Card màn hình", "vga"],
  ["Tản nhiệt", "tan-nhiet"],
  ["Case - Vỏ máy tính", "case"],
  ["Chuột máy tính", "chuot"],
  ["Bàn phím", "ban-phim"],
  ["Lót chuột", "lot-chuot"],
  ["Tai nghe", "tai-nghe"],
  ["Phụ kiện", "phu-kien"],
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
  {
    name: "MacBook Air 13 M3", brand: "Apple", category: "Laptop",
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
    name: "MacBook Pro 14 M3 Pro", brand: "Apple", category: "Laptop",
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
    name: "Dell XPS 13 9340", brand: "Dell", category: "Laptop",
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
    name: "ASUS ROG Zephyrus G14", brand: "ASUS", category: "Laptop",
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
    name: "Lenovo ThinkPad X1 Carbon Gen 12", brand: "Lenovo", category: "Laptop",
    description: "Laptop doanh nhân siêu nhẹ, bàn phím ThinkPad huyền thoại.",
    specs: [["CPU", "Intel Core Ultra 7 155U", "Cấu hình"], ["Trọng lượng", "1.09 kg", "Thiết kế"]],
    variants: [
      ["X1C-G12-U7-16-512", 47990000, 10, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Black" }],
      ["X1C-G12-U7-32-1TB", 54990000, 7, { "Phiên bản": "32GB - 1TB", "Màu sắc": "Black" }],
    ],
  },
  {
    name: "iPhone 15 Pro Max", brand: "Apple", category: "Điện thoại",
    description: "Khung titan, chip A17 Pro, camera tele 5x.",
    specs: [["Chip", "A17 Pro", "Cấu hình"], ["Màn hình", "6.7 inch Super Retina XDR", "Màn hình"], ["Camera", "48MP + 12MP + 12MP", "Camera"]],
    variants: [
      ["IP15PM-256-NT", 29990000, 30, { "Phiên bản": "256GB", "Màu sắc": "Natural Titanium" }],
      ["IP15PM-256-BT", 29990000, 25, { "Phiên bản": "256GB", "Màu sắc": "Blue Titanium" }],
      ["IP15PM-512-NT", 35990000, 18, { "Phiên bản": "512GB", "Màu sắc": "Natural Titanium" }],
      ["IP15PM-512-BT", 35990000, 20, { "Phiên bản": "512GB", "Màu sắc": "Blue Titanium" }],
    ],
  },
  {
    name: "Samsung Galaxy S24 Ultra", brand: "Samsung", category: "Điện thoại",
    description: "Galaxy AI, bút S Pen, camera 200MP.",
    specs: [["Chip", "Snapdragon 8 Gen 3", "Cấu hình"], ["Màn hình", "6.8 inch Dynamic AMOLED 2X", "Màn hình"], ["Camera", "200MP + 50MP + 12MP + 10MP", "Camera"]],
    variants: [
      ["S24U-256-GRY", 28990000, 25, { "Phiên bản": "12GB - 256GB", "Màu sắc": "Titanium Gray" }],
      ["S24U-256-BLK", 28990000, 22, { "Phiên bản": "12GB - 256GB", "Màu sắc": "Titanium Black" }],
      ["S24U-512-GRY", 32990000, 16, { "Phiên bản": "12GB - 512GB", "Màu sắc": "Titanium Gray" }],
      ["S24U-512-BLK", 32990000, 18, { "Phiên bản": "12GB - 512GB", "Màu sắc": "Titanium Black" }],
    ],
  },
  {
    name: "Xiaomi 14T Pro", brand: "Xiaomi", category: "Điện thoại",
    description: "Camera Leica, sạc nhanh 120W.",
    specs: [["Chip", "Dimensity 9300+", "Cấu hình"], ["Sạc", "120W HyperCharge", "Pin"]],
    variants: [
      ["X14TP-12-256-BLK", 14990000, 40, { "Phiên bản": "12GB - 256GB", "Màu sắc": "Titan Black" }],
      ["X14TP-12-256-BLU", 14990000, 30, { "Phiên bản": "12GB - 256GB", "Màu sắc": "Titan Blue" }],
      ["X14TP-12-512-BLK", 16990000, 22, { "Phiên bản": "12GB - 512GB", "Màu sắc": "Titan Black" }],
      ["X14TP-12-512-BLU", 16990000, 25, { "Phiên bản": "12GB - 512GB", "Màu sắc": "Titan Blue" }],
    ],
  },
  {
    name: "iPhone 16 Pro Max Chính hãng VN/A", brand: "Apple", category: "Điện thoại",
    description: "Chip A18 Pro mạnh mẽ, nút Điều khiển Camera mới, màn hình 6.9 inch viền siêu mỏng.",
    specs: [["Chip", "Apple A18 Pro", "Cấu hình"], ["Màn hình", "6.9 inch Super Retina XDR", "Màn hình"]],
    variants: [
      ["IP16PM-256-DT", 34990000, 30, { "Phiên bản": "256GB", "Màu sắc": "Titan Sa Mạc" }],
      ["IP16PM-256-NT", 34990000, 25, { "Phiên bản": "256GB", "Màu sắc": "Titan Tự Nhiên" }],
      ["IP16PM-512-DT", 40990000, 18, { "Phiên bản": "512GB", "Màu sắc": "Titan Sa Mạc" }],
      ["IP16PM-512-NT", 40990000, 15, { "Phiên bản": "512GB", "Màu sắc": "Titan Tự Nhiên" }],
    ],
  },
  {
    name: "iPhone 16 Pro 128GB Chính hãng VN/A", brand: "Apple", category: "Điện thoại",
    description: "Thiết kế Titan cấp độ 5, quay video 4K 120fps Dolby Vision.",
    specs: [["Chip", "Apple A18 Pro", "Cấu hình"], ["Màn hình", "6.3 inch ProMotion 120Hz", "Màn hình"]],
    variants: [
      ["IP16P-128-DT", 28990000, 28, { "Phiên bản": "128GB", "Màu sắc": "Titan Sa Mạc" }],
      ["IP16P-256-DT", 31990000, 20, { "Phiên bản": "256GB", "Màu sắc": "Titan Sa Mạc" }],
    ],
  },
  {
    name: "iPhone 15 128GB Chính hãng VN/A", brand: "Apple", category: "Điện thoại",
    description: "Dynamic Island, camera chính 48MP, cổng kết nối USB-C tiện lợi.",
    specs: [["Chip", "Apple A16 Bionic", "Cấu hình"], ["Màn hình", "6.1 inch Super Retina XDR", "Màn hình"]],
    variants: [
      ["IP15-128-PNK", 19490000, 32, { "Phiên bản": "128GB", "Màu sắc": "Hồng" }],
      ["IP15-128-BLU", 19490000, 30, { "Phiên bản": "128GB", "Màu sắc": "Xanh Dương" }],
    ],
  },
  {
    name: "Samsung Galaxy Z Fold6 5G", brand: "Samsung", category: "Điện thoại",
    description: "Điện thoại gập đỉnh cao tích hợp quyền năng Galaxy AI, mỏng nhẹ bền bỉ.",
    specs: [["Chip", "Snapdragon 8 Gen 3 for Galaxy", "Cấu hình"], ["Màn hình", "7.6 inch Dynamic AMOLED 2X", "Màn hình"]],
    variants: [
      ["ZFOLD6-256-SLV", 39990000, 15, { "Phiên bản": "12GB - 256GB", "Màu sắc": "Xám ánh kim" }],
      ["ZFOLD6-512-SLV", 43990000, 10, { "Phiên bản": "12GB - 512GB", "Màu sắc": "Xám ánh kim" }],
    ],
  },
  {
    name: "Xiaomi 14 Ultra 5G (16GB - 512GB)", brand: "Xiaomi", category: "Điện thoại",
    description: "Hệ thống 4 camera Leica Summilux cảm biến 1 inch, Snapdragon 8 Gen 3.",
    specs: [["Chip", "Snapdragon 8 Gen 3", "Cấu hình"], ["Camera", "4 Camera Leica 50MP", "Camera"]],
    variants: [
      ["X14U-16-512-BLK", 27990000, 18, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
      ["X14U-16-512-WHT", 27990000, 16, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "iPad Air M2 11 inch", brand: "Apple", category: "Máy tính bảng",
    description: "iPad Air chip M2, hỗ trợ Apple Pencil Pro.",
    specs: [["Chip", "Apple M2", "Cấu hình"], ["Màn hình", "11 inch Liquid Retina", "Màn hình"]],
    variants: [
      ["IPA-M2-11-128-BLU", 16990000, 20, { "Phiên bản": "128GB WiFi", "Màu sắc": "Blue" }],
      ["IPA-M2-11-128-STL", 16990000, 18, { "Phiên bản": "128GB WiFi", "Màu sắc": "Starlight" }],
      ["IPA-M2-11-256-BLU", 19990000, 15, { "Phiên bản": "256GB WiFi", "Màu sắc": "Blue" }],
      ["IPA-M2-11-256-STL", 19990000, 14, { "Phiên bản": "256GB WiFi", "Màu sắc": "Starlight" }],
    ],
  },
  {
    name: "Samsung Galaxy Tab S9", brand: "Samsung", category: "Máy tính bảng",
    description: "Màn hình Dynamic AMOLED 2X 11 inch, kháng nước IP68.",
    specs: [["Chip", "Snapdragon 8 Gen 2", "Cấu hình"], ["Màn hình", "11 inch AMOLED 120Hz", "Màn hình"]],
    variants: [
      ["TABS9-8-128-GRA", 17990000, 16, { "Phiên bản": "8GB - 128GB", "Màu sắc": "Graphite" }],
    ],
  },
  {
    name: "Dell UltraSharp U2723QE", brand: "Dell", category: "Màn hình",
    description: "Màn hình 27 inch 4K IPS Black, USB-C hub.",
    specs: [["Kích thước", "27 inch", "Màn hình"], ["Độ phân giải", "4K UHD (3840x2160)", "Màn hình"], ["Tấm nền", "IPS Black", "Màn hình"]],
    variants: [
      ["U2723QE-BLK", 14990000, 12, { "Phiên bản": "27 inch 4K IPS", "Màu sắc": "Black" }],
    ],
  },
  {
    name: "Màn hình Gaming LG UltraGear 27GR75Q-B 27 inch 2K 165Hz", brand: "LG", category: "Màn hình",
    description: "Màn hình Gaming 27 inch QHD IPS 165Hz 1ms, tương thích G-SYNC & FreeSync.",
    specs: [["Kích thước", "27 inch 165Hz", "Màn hình"], ["Độ phân giải", "2K QHD IPS 1ms", "Màn hình"]],
    variants: [
      ["MON-LG-27GR75Q", 6490000, 22, { "Phiên bản": "27 inch 2K 165Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Gaming ASUS TUF VG27AQ3A 27 inch 2K 180Hz", brand: "ASUS", category: "Màn hình",
    description: "Màn hình Gaming Fast IPS 2K 180Hz 1ms GTG, sRGB 130%.",
    specs: [["Kích thước", "27 inch 180Hz", "Màn hình"], ["Độ phân giải", "2K Fast IPS 1ms", "Màn hình"]],
    variants: [
      ["MON-ASUS-VG27AQ3A", 5990000, 20, { "Phiên bản": "27 inch 2K 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Samsung Odyssey G5 G50D 27 inch 2K 180Hz IPS", brand: "Samsung", category: "Màn hình",
    description: "Màn hình phẳng Odyssey G5 tấm nền Fast IPS 180Hz, chân đế xoay dọc Ergonomic.",
    specs: [["Kích thước", "27 inch 180Hz", "Màn hình"], ["Độ phân giải", "2K QHD IPS", "Màn hình"]],
    variants: [
      ["MON-SS-G50D-27", 5690000, 18, { "Phiên bản": "27 inch 2K 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình MSI PRO MP251 24.5 inch FHD IPS 100Hz", brand: "MSI", category: "Màn hình",
    description: "Màn hình văn phòng 24.5 inch IPS 100Hz chống chói bảo vệ mắt EyesErgo.",
    specs: [["Kích thước", "24.5 inch 100Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS", "Màn hình"]],
    variants: [
      ["MON-MSI-MP251", 2390000, 35, { "Phiên bản": "24.5 inch 100Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Gaming Acer Nitro VG240Y M3 24 inch FHD IPS 180Hz", brand: "Acer", category: "Màn hình",
    description: "Màn hình Gaming 24 inch tần số quét 180Hz, phản hồi 0.5ms cực mượt.",
    specs: [["Kích thước", "24 inch 180Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS 0.5ms", "Màn hình"]],
    variants: [
      ["MON-ACER-VG240Y", 2890000, 30, { "Phiên bản": "24 inch 180Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Màn hình Đồ họa ASUS ProArt PA278CV 27 inch 2K 75Hz USB-C", brand: "ASUS", category: "Màn hình",
    description: "Màn hình chuẩn màu Calman Verified Delta E < 2, 100% sRGB & Rec.709.",
    specs: [["Kích thước", "27 inch USB-C", "Màn hình"], ["Độ chuẩn màu", "Delta E < 2 100% sRGB", "Màn hình"]],
    variants: [
      ["MON-ASUS-PA278CV", 8990000, 14, { "Phiên bản": "27 inch 2K ProArt", "Màu sắc": "Đen Bạc" }],
    ],
  },
  {
    name: "Màn hình LG 24MR400-B 24 inch FHD IPS 100Hz", brand: "LG", category: "Màn hình",
    description: "Màn hình 24 inch viền mỏng 3 cạnh, tấm nền IPS 100Hz sắc nét.",
    specs: [["Kích thước", "24 inch 100Hz", "Màn hình"], ["Độ phân giải", "Full HD IPS", "Màn hình"]],
    variants: [
      ["MON-LG-24MR400", 2190000, 40, { "Phiên bản": "24 inch 100Hz", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Sony WH-1000XM5", brand: "Sony", category: "Tai nghe",
    description: "Tai nghe chống ồn hàng đầu, pin 30 giờ.",
    specs: [["Kết nối", "Bluetooth 5.2", "Kết nối"], ["Pin", "30 giờ", "Pin"]],
    variants: [
      ["WH1000XM5-BLK", 7990000, 35, { "Màu sắc": "Black" }],
      ["WH1000XM5-SLV", 7990000, 28, { "Màu sắc": "Silver" }],
    ],
  },
  {
    name: "AirPods Pro 2 USB-C", brand: "Apple", category: "Tai nghe",
    description: "Chống ồn chủ động, âm thanh không gian.",
    specs: [["Kết nối", "Bluetooth 5.3", "Kết nối"], ["Chip", "H2", "Cấu hình"]],
    variants: [
      ["APP2-USBC-WHT", 5990000, 50, { "Phiên bản": "USB-C MagSafe", "Màu sắc": "White" }],
    ],
  },
  {
    name: "Logitech MX Master 3S", brand: "Logitech", category: "Phụ kiện",
    description: "Chuột không dây cao cấp, cảm biến 8000 DPI, click êm.",
    specs: [["Kết nối", "Bluetooth / Logi Bolt", "Kết nối"], ["DPI", "8000", "Cấu hình"]],
    variants: [
      ["MXM3S-GRA", 2490000, 60, { "Màu sắc": "Graphite" }],
      ["MXM3S-PAL", 2490000, 40, { "Màu sắc": "Pale Gray" }],
    ],
  },
  {
    name: "Logitech MX Keys S", brand: "Logitech", category: "Phụ kiện",
    description: "Bàn phím không dây có đèn nền thông minh.",
    specs: [["Kết nối", "Bluetooth / Logi Bolt", "Kết nối"], ["Pin", "Đến 10 ngày", "Pin"]],
    variants: [
      ["MXKS-GRA", 2790000, 45, { "Màu sắc": "Graphite" }],
    ],
  },
  // --- Linh kiện máy tính ---
  {
    name: "CPU Intel Core i7-14700K (20 Nhân 28 Luồng)", brand: "Intel", category: "CPU",
    description: "Bộ vi xử lý Intel thế hệ 14 hiệu năng cao cho Gaming và Đồ họa.",
    specs: [["Socket", "LGA1700", "Cấu hình"], ["Số nhân / luồng", "20 nhân / 28 luồng", "Cấu hình"], ["Xung nhịp", "Lên đến 5.6 GHz", "Cấu hình"]],
    variants: [
      ["CPU-I7-14700K", 10490000, 20, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },
  {
    name: "CPU AMD Ryzen 7 7800X3D (8 Nhân 16 Luồng)", brand: "AMD", category: "CPU",
    description: "CPU Gaming mạnh mẽ nhất với công nghệ 3D V-Cache.",
    specs: [["Socket", "AM5", "Cấu hình"], ["Bộ nhớ đệm", "96MB L3 Cache", "Cấu hình"]],
    variants: [
      ["CPU-R7-7800X3D", 10990000, 15, { "Phiên bản": "Fullbox Chính hãng" }],
    ],
  },
  {
    name: "Mainboard ASUS ROG Strix B760-F Gaming WiFi DDR5", brand: "ASUS", category: "Mainboard",
    description: "Bo mạch chủ ATX cao cấp hỗ trợ CPU Intel Gen 12/13/14.",
    specs: [["Chipset", "Intel B760", "Cấu hình"], ["Chuẩn RAM", "DDR5 (4 khe)", "Cấu hình"]],
    variants: [
      ["MB-B760F-WIFI", 6290000, 18, { "Phiên bản": "ATX DDR5" }],
    ],
  },
  {
    name: "Mainboard MSI MAG B650 Tomahawk WiFi", brand: "MSI", category: "Mainboard",
    description: "Bo mạch chủ AM5 bền bỉ cho CPU AMD Ryzen 7000/9000 Series.",
    specs: [["Chipset", "AMD B650", "Cấu hình"], ["Kết nối", "Wi-Fi 6E, 2.5G LAN", "Kết nối"]],
    variants: [
      ["MB-B650-TOMAHAWK", 5890000, 14, { "Phiên bản": "ATX DDR5" }],
    ],
  },
  {
    name: "RAM Kingston Fury Beast RGB 32GB (2x16GB) DDR5 6000MHz", brand: "Kingston", category: "RAM",
    description: "Kit RAM DDR5 tốc độ cao tích hợp đèn LED RGB rực rỡ.",
    specs: [["Dung lượng", "32GB (2x16GB)", "Cấu hình"], ["Bus RAM", "6000MHz DDR5", "Cấu hình"]],
    variants: [
      ["RAM-KF-32G-6000", 3190000, 30, { "Phiên bản": "32GB (2x16GB) 6000MHz", "Màu sắc": "Đen RGB" }],
    ],
  },
  {
    name: "Ổ cứng SSD Samsung 990 PRO 1TB PCIe Gen 4.0 NVMe M.2", brand: "Samsung", category: "Ổ cứng",
    description: "SSD NVMe tốc độ đọc lên đến 7450 MB/s chuyên cho Gaming & Đồ họa.",
    specs: [["Dung lượng", "1TB", "Cấu hình"], ["Tốc độ đọc", "7450 MB/s", "Hiệu năng"]],
    variants: [
      ["SSD-990PRO-1TB", 2890000, 40, { "Phiên bản": "1TB NVMe Gen 4" }],
      ["SSD-990PRO-2TB", 4990000, 20, { "Phiên bản": "2TB NVMe Gen 4" }],
    ],
  },
  {
    name: "Nguồn Corsair RM850e 850W 80 Plus Gold Full Modular ATX 3.0", brand: "Corsair", category: "Nguồn máy tính",
    description: "Nguồn máy tính chuẩn ATX 3.0 & PCIe 5.0 công suất thực 850W.",
    specs: [["Công suất", "850W", "Cấu hình"], ["Chứng nhận", "80 Plus Gold", "Hiệu năng"]],
    variants: [
      ["PSU-RM850E", 3290000, 22, { "Phiên bản": "850W 80 Plus Gold", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "VGA ASUS TUF Gaming GeForce RTX 4070 Super 12GB GDDR6X", brand: "ASUS", category: "VGA - Card màn hình",
    description: "Card đồ họa RTX 4070 Super 3 quạt tản nhiệt mát mẻ, chiến mượt 2K/4K.",
    specs: [["VRAM", "12GB GDDR6X", "Cấu hình"], ["Xung nhịp", "2595 MHz", "Hiệu năng"]],
    variants: [
      ["VGA-TUF-4070S-12G", 18490000, 10, { "Phiên bản": "OC Edition 12GB" }],
    ],
  },
  {
    name: "Tản nhiệt nước AIO Corsair iCUE LINK H150i RGB 360mm", brand: "Corsair", category: "Tản nhiệt",
    description: "Tản nhiệt nước AIO 360mm thế hệ mới chỉ dùng 1 dây kết nối thông minh.",
    specs: [["Kích thước Rad", "360mm (3 quạt 120mm)", "Thiết kế"]],
    variants: [
      ["COOL-H150I-BLK", 4690000, 12, { "Phiên bản": "Rad 360mm", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Case NZXT / Corsair 4000D Airflow Tempered Glass", brand: "Corsair", category: "Case - Vỏ máy tính",
    description: "Vỏ case Mid-Tower mặt lưới thoáng khí tối ưu nhiệt độ linh kiện.",
    specs: [["Chuẩn Main", "ATX / Micro-ATX / Mini-ITX", "Thiết kế"]],
    variants: [
      ["CASE-4000D-BLK", 2190000, 16, { "Phiên bản": "Mid-Tower Airflow", "Màu sắc": "Đen" }],
      ["CASE-4000D-WHT", 2290000, 12, { "Phiên bản": "Mid-Tower Airflow", "Màu sắc": "Trắng" }],
    ],
  },
  // --- Chuột, Bàn phím, Lót chuột ---
  {
    name: "Chuột Gaming Logitech G Pro X Superlight 2 Wireless", brand: "Logitech", category: "Chuột máy tính",
    description: "Chuột Esports siêu nhẹ 60g, cảm biến HERO 2 32.000 DPI, Polling Rate 4000Hz.",
    specs: [["Trọng lượng", "60g", "Thiết kế"], ["DPI", "32.000 DPI", "Cấu hình"]],
    variants: [
      ["MOUSE-GPX2-BLK", 3590000, 35, { "Phiên bản": "Superlight 2 Wireless", "Màu sắc": "Đen" }],
      ["MOUSE-GPX2-WHT", 3590000, 30, { "Phiên bản": "Superlight 2 Wireless", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Chuột Gaming Razer DeathAdder V3 Pro Wireless", brand: "Razer", category: "Chuột máy tính",
    description: "Chuột công thái học siêu nhẹ 63g chuyên FPS.",
    specs: [["Cảm biến", "Focus Pro 30K", "Cấu hình"]],
    variants: [
      ["MOUSE-DAV3P-BLK", 3390000, 25, { "Phiên bản": "Wireless 30K DPI", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Bàn phím cơ không dây Akko MonsGeek M1W V3 Nhôm CNC", brand: "Akko", category: "Bàn phím",
    description: "Bàn phím cơ Custom khung nhôm CNC nguyên khối, 3 chế độ kết nối, mạch xuôi Hotswap.",
    specs: [["Layout", "75% (82 phím)", "Thiết kế"], ["Kết nối", "Bluetooth / 2.4G / Type-C", "Kết nối"]],
    variants: [
      ["KB-M1WV3-SLV", 2590000, 28, { "Phiên bản": "Switch Piano Pro", "Màu sắc": "Bạc" }],
      ["KB-M1WV3-BLK", 2590000, 25, { "Phiên bản": "Switch Piano Pro", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Bàn phím cơ không dây Akko 3098B Plus World Tour Tokyo", brand: "Akko", category: "Bàn phím",
    description: "Bàn phím cơ 98 phím PBT Dye-Sub chủ đề Tokyo, Hotswap 5 pin, LED RGB.",
    specs: [["Layout", "98 phím (96%)", "Thiết kế"], ["Switch", "Akko CS Jelly Pink", "Cấu hình"]],
    variants: [
      ["KB-3098B-TKY", 1990000, 32, { "Phiên bản": "Switch Jelly Pink", "Màu sắc": "Hồng Trắng" }],
    ],
  },
  {
    name: "Bàn phím cơ Akko 5075B Plus Dragon Ball Super Goku", brand: "Akko", category: "Bàn phím",
    description: "Bàn phím cơ 75% có núm xoay âm lượng, đệm Gasket Mount êm ái.",
    specs: [["Layout", "75% + Núm xoay", "Thiết kế"], ["Kết nối", "3 Mode Không dây", "Kết nối"]],
    variants: [
      ["KB-5075B-GOKU", 2290000, 20, { "Phiên bản": "Switch Cream Yellow Pro", "Màu sắc": "Cam Goku" }],
    ],
  },
  {
    name: "Bàn phím cơ Gaming Corsair K70 RGB TKL Champion Series", brand: "Corsair", category: "Bàn phím",
    description: "Bàn phím cơ Esports TKL tần số phản hồi 8000Hz Axon, khung nhôm máy bay.",
    specs: [["Layout", "TKL (87 phím)", "Thiết kế"], ["Polling Rate", "8000Hz Hyper-Polling", "Hiệu năng"]],
    variants: [
      ["KB-K70-TKL-BLK", 3490000, 18, { "Phiên bản": "Switch CORSAIR OPX", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Bàn phím Apple Magic Keyboard 2024 Touch ID", brand: "Apple", category: "Bàn phím",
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
    name: "Chuột Gaming Không Dây ASUS ROG Harpe Ace Aim Lab Edition", brand: "ASUS", category: "Chuột máy tính",
    description: "Chuột Esports siêu nhẹ 54g hợp tác cùng Aim Lab, cảm biến ROG AimPoint 36.000 DPI.",
    specs: [["Trọng lượng", "54g", "Thiết kế"], ["Cảm biến", "36.000 DPI", "Cấu hình"]],
    variants: [
      ["MOUSE-ROG-HARPE-BLK", 2890000, 24, { "Phiên bản": "Aim Lab Edition", "Màu sắc": "Đen" }],
      ["MOUSE-ROG-HARPE-WHT", 2990000, 18, { "Phiên bản": "Aim Lab Edition", "Màu sắc": "Trắng" }],
    ],
  },
  {
    name: "Laptop ASUS Vivobook 15 OLED A1505VA-L1114W", brand: "ASUS", category: "Laptop",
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
    name: "Laptop ASUS TUF Gaming A15 FA506NC-HN017W", brand: "ASUS", category: "Laptop",
    description: "Laptop Gaming quốc dân bền bỉ chuẩn quân đội, màn hình 144Hz mượt mà.",
    specs: [["CPU", "Ryzen 5 7535HS", "Cấu hình"], ["GPU", "RTX 3050 4GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["ASUS-TUF-R5-16-512", 19990000, 25, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Graphite Black" }],
      ["ASUS-TUF-R7-16-1TB", 23990000, 14, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Graphite Black" }],
    ],
  },
  {
    name: "Laptop Acer Gaming Nitro V ANV15-51-58AN", brand: "Acer", category: "Laptop",
    description: "Laptop Gaming Acer Nitro V tản nhiệt 2 quạt, chiến mọi tựa game eSports & AAA.",
    specs: [["CPU", "Core i5-13420H", "Cấu hình"], ["GPU", "RTX 4050 6GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["ACER-NITROV-16-512", 23990000, 18, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop HP Pavilion 15-eg3091TU", brand: "HP", category: "Laptop",
    description: "Laptop văn phòng cao cấp vỏ kim loại sang trọng, âm thanh B&O.",
    specs: [["CPU", "Core i7-1355U", "Cấu hình"], ["GPU", "Intel Iris Xe", "Cấu hình"], ["Màn hình", "15.6 inch FHD IPS", "Màn hình"]],
    variants: [
      ["HP-PAV15-I7-16-512", 20990000, 16, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Vàng Gold" }],
      ["HP-PAV15-I7-16-512-SLV", 20990000, 14, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Bạc" }],
    ],
  },
  {
    name: "Laptop MSI Gaming Katana 15 B13VFK", brand: "MSI", category: "Laptop",
    description: "Laptop Gaming MSI Katana trang bị card đồ họa RTX 4060 8GB mạnh mẽ.",
    specs: [["CPU", "Core i7-13620H", "Cấu hình"], ["GPU", "RTX 4060 8GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["MSI-KATANA15-16-1TB", 28990000, 12, { "Phiên bản": "16GB - 1TB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop GIGABYTE Gaming G5 MF5", brand: "GIGABYTE", category: "Laptop",
    description: "Laptop Gaming mỏng nhẹ trang bị RTX 4050, màn hình 144Hz.",
    specs: [["CPU", "Core i7-13620H", "Cấu hình"], ["GPU", "RTX 4050 6GB", "Cấu hình"], ["Màn hình", "15.6 inch FHD 144Hz", "Màn hình"]],
    variants: [
      ["GIGA-G5-16-512", 24490000, 14, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Laptop LG Gram 14 2026 Siêu Nhẹ", brand: "LG", category: "Laptop",
    description: "Laptop doanh nhân siêu nhẹ chỉ 999g, pin 72Wh dùng cả ngày.",
    specs: [["CPU", "Core Ultra 7 155H", "Cấu hình"], ["GPU", "Intel Arc", "Cấu hình"], ["Màn hình", "14 inch WUXGA IPS", "Màn hình"]],
    variants: [
      ["LG-GRAM14-16-512", 29990000, 10, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Trắng" }],
      ["LG-GRAM14-16-512-BLK", 29990000, 8, { "Phiên bản": "16GB - 512GB", "Màu sắc": "Đen" }],
    ],
  },
  {
    name: "Lót chuột Gaming Razer Gigantus V2 Size XXL", brand: "Razer", category: "Lót chuột",
    description: "Bàn di chuột bề mặt vải dệt mật độ cao giúp di chuột chính xác, đế cao su chống trượt.",
    specs: [["Kích thước", "940 x 410 x 4 mm (XXL)", "Thiết kế"]],
    variants: [
      ["PAD-GIGANTUS-XXL", 790000, 50, { "Phiên bản": "Size XXL (940x410mm)", "Màu sắc": "Đen Xanh" }],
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

  console.log("Categories");
  const categoryMap = await ensureByName("category", await api("GET", "/categories"), "name", categories,
    (c) => api("POST", "/categories", c));

  console.log("Suppliers");
  await ensureByName("supplier", await api("GET", "/suppliers"), "name", suppliers,
    (s) => api("POST", "/suppliers", s));

  console.log("Tiers");
  await ensureByName("tier", await api("GET", "/tiers"), "tierName", tiers,
    (t) => api("POST", "/tiers", t));

  console.log("Products & Variants");
  const filterPage = await api("GET", "/products/filter-price?page=0&size=200");
  const existingProducts = filterPage?.content || [];
  const productMap = new Map(existingProducts.map((p) => [p.name, p]));
  const variantIdBySku = new Map();
  existingProducts.forEach((p) => (p.variants || []).forEach((v) => variantIdBySku.set(v.sku, v.id)));

  for (const p of products) {
    let currentProduct = productMap.get(p.name);
    if (!currentProduct) {
      currentProduct = await api("POST", "/products", {
        name: p.name,
        description: p.description,
        status: "ACTIVE",
        categoryId: categoryMap.get(p.category).id,
        brandId: brandMap.get(p.brand).id,
      });
      productMap.set(p.name, currentProduct);

      await api("POST", `/product-images/product/${currentProduct.id}`, { url: img(p.name) });
      await api("POST", `/product-images/product/${currentProduct.id}`, { url: img(`${p.name} 2`, "374151") });
      await api("POST", `/product-specifications/product/${currentProduct.id}`, {
        specifications: p.specs.map(([name, value, groupName]) => ({ name, value, groupName })),
      });
      console.log(`  + product: ${p.name}`);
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
      name: "Ưu đãi Laptop & Điện thoại",
      description: "Giảm giá các dòng máy bán chạy",
      startDate: isoDate(-1),
      endDate: isoDate(30),
      items: [
        ["MBA13-M3-8-256-MID", "FIXED", 2000000],
        ["S24U-256-GRY", "PERCENTAGE", 8],
        ["X14TP-12-256-BLK", "PERCENTAGE", 12],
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
