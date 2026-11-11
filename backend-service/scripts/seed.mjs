// Seed dữ liệu mẫu qua REST API của backend-service.
// Chạy: node backend-service/scripts/seed.mjs   (backend phải đang chạy, cần Node 18+)
// Biến môi trường tuỳ chọn: API_URL, ADMIN_EMAIL, ADMIN_PASSWORD
// Script chạy lại nhiều lần được: dữ liệu đã tồn tại sẽ được bỏ qua.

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
].map(([name, slug]) => ({ name, slug, logoUrl: img(name, "111827") }));

const categories = [
  ["Laptop", "laptop"], ["Điện thoại", "dien-thoai"], ["Máy tính bảng", "may-tinh-bang"],
  ["Màn hình", "man-hinh"], ["Tai nghe", "tai-nghe"], ["Phụ kiện", "phu-kien"],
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

// variants: [sku, price, stock, attributes]
const products = [
  {
    name: "MacBook Air 13 M3", brand: "Apple", category: "Laptop",
    description: "Laptop mỏng nhẹ, chip Apple M3, pin đến 18 giờ.",
    specs: [["Chip", "Apple M3", "Cấu hình"], ["Màn hình", "13.6 inch Liquid Retina", "Màn hình"], ["Pin", "Đến 18 giờ", "Pin"]],
    variants: [
      ["MBA13-M3-8-256-MID", 27990000, 25, { "Màu sắc": "Midnight", "RAM": "8GB", "Ổ cứng": "256GB" }],
      ["MBA13-M3-16-512-SLV", 34990000, 15, { "Màu sắc": "Silver", "RAM": "16GB", "Ổ cứng": "512GB" }],
    ],
  },
  {
    name: "MacBook Pro 14 M3 Pro", brand: "Apple", category: "Laptop",
    description: "Hiệu năng chuyên nghiệp với chip M3 Pro, màn hình Liquid Retina XDR.",
    specs: [["Chip", "Apple M3 Pro", "Cấu hình"], ["Màn hình", "14.2 inch XDR", "Màn hình"]],
    variants: [
      ["MBP14-M3P-18-512-SG", 49990000, 10, { "Màu sắc": "Space Gray", "RAM": "18GB", "Ổ cứng": "512GB" }],
      ["MBP14-M3P-36-1TB-SB", 64990000, 6, { "Màu sắc": "Space Black", "RAM": "36GB", "Ổ cứng": "1TB" }],
    ],
  },
  {
    name: "Dell XPS 13 9340", brand: "Dell", category: "Laptop",
    description: "Laptop cao cấp viền siêu mỏng, Intel Core Ultra.",
    specs: [["CPU", "Intel Core Ultra 7 155H", "Cấu hình"], ["Màn hình", "13.4 inch FHD+", "Màn hình"]],
    variants: [
      ["XPS13-U7-16-512", 41990000, 12, { "Màu sắc": "Platinum", "RAM": "16GB", "Ổ cứng": "512GB" }],
    ],
  },
  {
    name: "ASUS ROG Zephyrus G14", brand: "ASUS", category: "Laptop",
    description: "Laptop gaming 14 inch mạnh mẽ, RTX 4060.",
    specs: [["CPU", "Ryzen 9 8945HS", "Cấu hình"], ["GPU", "RTX 4060 8GB", "Cấu hình"], ["Màn hình", "14 inch 2.8K OLED 120Hz", "Màn hình"]],
    variants: [
      ["G14-R9-16-1TB-GRY", 46990000, 8, { "Màu sắc": "Eclipse Gray", "RAM": "16GB", "Ổ cứng": "1TB" }],
      ["G14-R9-32-1TB-WHT", 52990000, 5, { "Màu sắc": "Platinum White", "RAM": "32GB", "Ổ cứng": "1TB" }],
    ],
  },
  {
    name: "Lenovo ThinkPad X1 Carbon Gen 12", brand: "Lenovo", category: "Laptop",
    description: "Laptop doanh nhân siêu nhẹ, bàn phím ThinkPad huyền thoại.",
    specs: [["CPU", "Intel Core Ultra 7 155U", "Cấu hình"], ["Trọng lượng", "1.09 kg", "Thiết kế"]],
    variants: [
      ["X1C-G12-U7-32-1TB", 54990000, 7, { "Màu sắc": "Black", "RAM": "32GB", "Ổ cứng": "1TB" }],
    ],
  },
  {
    name: "iPhone 15 Pro Max", brand: "Apple", category: "Điện thoại",
    description: "Khung titan, chip A17 Pro, camera tele 5x.",
    specs: [["Chip", "A17 Pro", "Cấu hình"], ["Màn hình", "6.7 inch Super Retina XDR", "Màn hình"], ["Camera", "48MP + 12MP + 12MP", "Camera"]],
    variants: [
      ["IP15PM-256-NT", 29990000, 30, { "Màu sắc": "Natural Titanium", "Dung lượng": "256GB" }],
      ["IP15PM-512-BT", 35990000, 20, { "Màu sắc": "Blue Titanium", "Dung lượng": "512GB" }],
    ],
  },
  {
    name: "Samsung Galaxy S24 Ultra", brand: "Samsung", category: "Điện thoại",
    description: "Galaxy AI, bút S Pen, camera 200MP.",
    specs: [["Chip", "Snapdragon 8 Gen 3", "Cấu hình"], ["Màn hình", "6.8 inch Dynamic AMOLED 2X", "Màn hình"], ["Camera", "200MP + 50MP + 12MP + 10MP", "Camera"]],
    variants: [
      ["S24U-256-GRY", 28990000, 25, { "Màu sắc": "Titanium Gray", "Dung lượng": "256GB" }],
      ["S24U-512-BLK", 32990000, 18, { "Màu sắc": "Titanium Black", "Dung lượng": "512GB" }],
    ],
  },
  {
    name: "Xiaomi 14T Pro", brand: "Xiaomi", category: "Điện thoại",
    description: "Camera Leica, sạc nhanh 120W.",
    specs: [["Chip", "Dimensity 9300+", "Cấu hình"], ["Sạc", "120W HyperCharge", "Pin"]],
    variants: [
      ["X14TP-12-256-BLK", 14990000, 40, { "Màu sắc": "Titan Black", "Dung lượng": "256GB" }],
    ],
  },
  {
    name: "iPad Air M2 11 inch", brand: "Apple", category: "Máy tính bảng",
    description: "iPad Air chip M2, hỗ trợ Apple Pencil Pro.",
    specs: [["Chip", "Apple M2", "Cấu hình"], ["Màn hình", "11 inch Liquid Retina", "Màn hình"]],
    variants: [
      ["IPA-M2-11-128-BLU", 16990000, 20, { "Màu sắc": "Blue", "Dung lượng": "128GB" }],
      ["IPA-M2-11-256-STL", 19990000, 14, { "Màu sắc": "Starlight", "Dung lượng": "256GB" }],
    ],
  },
  {
    name: "Samsung Galaxy Tab S9", brand: "Samsung", category: "Máy tính bảng",
    description: "Màn hình Dynamic AMOLED 2X 11 inch, kháng nước IP68.",
    specs: [["Chip", "Snapdragon 8 Gen 2", "Cấu hình"], ["Màn hình", "11 inch AMOLED 120Hz", "Màn hình"]],
    variants: [
      ["TABS9-8-128-GRA", 17990000, 16, { "Màu sắc": "Graphite", "Dung lượng": "128GB" }],
    ],
  },
  {
    name: "Dell UltraSharp U2723QE", brand: "Dell", category: "Màn hình",
    description: "Màn hình 27 inch 4K IPS Black, USB-C hub.",
    specs: [["Kích thước", "27 inch", "Màn hình"], ["Độ phân giải", "3840x2160", "Màn hình"], ["Tấm nền", "IPS Black", "Màn hình"]],
    variants: [
      ["U2723QE-BLK", 14990000, 12, { "Màu sắc": "Black" }],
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
      ["APP2-USBC-WHT", 5990000, 50, { "Màu sắc": "White" }],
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

  console.log("Products");
  const existingProducts = await api("GET", "/products");
  const productMap = new Map(existingProducts.map((p) => [p.name, p]));
  const variantIdBySku = new Map();
  existingProducts.forEach((p) => (p.variants || []).forEach((v) => variantIdBySku.set(v.sku, v.id)));

  for (const p of products) {
    if (productMap.has(p.name)) continue;
    const created = await api("POST", "/products", {
      name: p.name,
      description: p.description,
      status: "ACTIVE",
      categoryId: categoryMap.get(p.category).id,
      brandId: brandMap.get(p.brand).id,
    });
    productMap.set(p.name, created);

    await api("POST", `/product-images/product/${created.id}`, { url: img(p.name) });
    await api("POST", `/product-images/product/${created.id}`, { url: img(`${p.name} 2`, "374151") });
    await api("POST", `/product-specifications/product/${created.id}`, {
      specifications: p.specs.map(([name, value, groupName]) => ({ name, value, groupName })),
    });

    for (const [sku, price, stock, attrs] of p.variants) {
      const variant = await api("POST", `/product-variants/product/${created.id}`, {
        sku, price, stock, imageUrl: img(`${p.name} ${Object.values(attrs)[0]}`),
      });
      variantIdBySku.set(sku, variant.id);
      await api("POST", `/variant-attributes/variant/${variant.id}`, {
        attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })),
      });
    }
    console.log(`  + product: ${p.name} (${p.variants.length} variant)`);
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
