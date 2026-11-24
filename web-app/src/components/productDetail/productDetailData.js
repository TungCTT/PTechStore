import { resolveProductImage } from "../category/categoryData";

export const formatVND = (amount) => {
  if (amount == null || Number.isNaN(Number(amount))) return "0đ";
  return `${Number(amount).toLocaleString("vi-VN")}đ`;
};

export const FALLBACK_PRODUCT = {
  id: "demo-macbook-pro-14-m6",
  name: "Apple MacBook Pro 14 M6 12 CPU 12 GPU 16GB 1TB 2026",
  breadcrumbs: [
    "Trang chủ",
    "Laptop",
    "Mac",
    "MacBook Pro",
    "MacBook Pro M6",
    "Apple MacBook Pro 14 M6 12 CPU 12 GPU 16GB 1TB 2026",
  ],
  price: 54990000,
  smemberDiscount: 550000,
  versions: [
    { id: "16GB - 1TB", label: "16GB - 1TB", price: 54990000 },
    { id: "24GB - 1TB", label: "24GB - 1TB", price: 64990000 },
    { id: "32GB - 1TB", label: "32GB - 1TB", price: 74990000 },
  ],
  colors: [
    {
      id: "Bạc",
      name: "Bạc",
      price: 54990000,
      thumb:
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=300&q=80",
    },
    {
      id: "Đen Không Gian",
      name: "Đen Không Gian",
      price: 54990000,
      thumb:
        "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=300&q=80",
    },
  ],
  variants: [
    {
      id: "demo-v1",
      price: 54990000,
      attributes: [
        { name: "Phiên bản", value: "16GB - 1TB" },
        { name: "Màu sắc", value: "Bạc" },
      ],
    },
    {
      id: "demo-v2",
      price: 54990000,
      attributes: [
        { name: "Phiên bản", value: "16GB - 1TB" },
        { name: "Màu sắc", value: "Đen Không Gian" },
      ],
    },
    {
      id: "demo-v3",
      price: 64990000,
      attributes: [
        { name: "Phiên bản", value: "24GB - 1TB" },
        { name: "Màu sắc", value: "Bạc" },
      ],
    },
    {
      id: "demo-v4",
      price: 64990000,
      attributes: [
        { name: "Phiên bản", value: "24GB - 1TB" },
        { name: "Màu sắc", value: "Đen Không Gian" },
      ],
    },
    {
      id: "demo-v5",
      price: 74990000,
      attributes: [
        { name: "Phiên bản", value: "32GB - 1TB" },
        { name: "Màu sắc", value: "Bạc" },
      ],
    },
    {
      id: "demo-v6",
      price: 74990000,
      attributes: [
        { name: "Phiên bản", value: "32GB - 1TB" },
        { name: "Màu sắc", value: "Đen Không Gian" },
      ],
    },
  ],
  images: [
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=85",
    "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=1000&q=85",
    "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=1000&q=85",
    "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85",
    "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=1000&q=85",
    "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1000&q=85",
  ],
  commitments: [
    {
      icon: "device",
      content: (
        <>
          Máy mới 100%, đầy đủ phụ kiện từ nhà sản xuất. Sản phẩm có mã SA/A (được Apple Việt Nam
          phân phối chính thức).
        </>
      ),
    },
    {
      icon: "shield",
      content: (
        <>
          1 ĐỔI 1 trong 30 ngày nếu có lỗi phần cứng nhà sản xuất. Bảo hành 12 tháng tại trung tâm
          bảo hành chính hãng Apple &amp; PTechStore <a href="#warranty">Xem chi tiết</a>
          <br />
          Xem thông tin kích hoạt bảo hành các sản phẩm Apple{" "}
          <a href="#warranty-info">Chi tiết tại đây</a>
        </>
      ),
    },
    {
      icon: "box",
      content: (
        <>
          MacBook Pro 14 inch
          <br />
          Bộ Tiếp Hợp Nguồn USB-C 70W
          <br />
          Cáp USB-C sang MagSafe 3 (2 m)
          <br />
          Khăn lau màn hình (chỉ với phiên bản màn hình Nano-texture)
        </>
      ),
    },
    {
      icon: "tag",
      content: (
        <>
          Giá sản phẩm <strong>đã bao gồm thuế VAT</strong>, có hỗ trợ{" "}
          <a href="#tax-refund">hoàn thuế VAT - Tax Refund</a> cho khách du lịch.
        </>
      ),
    },
  ],
  specifications: [
    {
      name: "Chip AI",
      value:
        "Apple Intelligence thế hệ mới, được tích hợp trong nhiều ứng dụng và có thiết kế bảo vệ quyền riêng tư. Apple Intelligence là nguồn sức mạnh của Siri AI, phiên bản Siri hoàn toàn mới, cá nhân hơn, giao tiếp tốt hơn và mạnh mẽ hơn",
    },
    {
      name: "Loại card đồ họa",
      value:
        "GPU 12 lõi\nTrợ tốc thần kinh Neural Accelerators\nCông nghệ dò tia tăng tốc bằng phần cứng\nBộ đôi Neural Engine 16 lõi\nBăng thông bộ nhớ lên đến 170 GB/s",
    },
    { name: "Dung lượng RAM", value: "16GB" },
    { name: "Loại RAM", value: "Băng thông bộ nhớ 153GB/s" },
    { name: "Ổ cứng", value: "SSD 1TB" },
    {
      name: "Công nghệ màn hình",
      value:
        "Màn hình Liquid Retina XDR\nTỷ lệ tương phản 1.000.000:1\nĐộ sáng SDR tối đa 1000 nits (ngoài trời), tối thiểu 1 nit\nĐộ sáng XDR 1000 nits toàn màn hình, độ sáng đỉnh 1600 nits (HDR)\n1 tỷ màu, dải màu rộng P3\nCông nghệ True Tone",
    },
    { name: "Hệ điều hành khi ra mắt", value: "macOS" },
    {
      name: "Loại CPU",
      value: "Chip Apple M6\nCPU 12 lõi với:\n2 lõi siêu xử lý\n4 lõi hiệu năng\n6 lõi tiết kiệm điện",
    },
    { name: "Kích thước màn hình", value: "14.2 inches" },
    { name: "Độ phân giải màn hình", value: "3024 x 1964 pixels" },
    {
      name: "Pin",
      value:
        "Lên đến 24 giờ xem video trực tuyến, 16 giờ duyệt web không dây\nDung lượng pin Li-Po 72.4 Wh\nHỗ trợ sạc qua bộ tiếp hợp nguồn USB-C hoặc nguồn điện chuẩn USB PD (khuyến nghị công suất 60W)\nHỗ trợ sạc nhanh với USB PD từ 96W trở lên",
    },
    {
      name: "Cổng giao tiếp",
      value:
        "Khe thẻ nhớ SDXC\nCổng HDMI\nJack âm thanh 3.5 mm\nCổng sạc MagSafe 3\n3 x Cổng Thunderbolt 4 / USB-C (hỗ trợ sạc, xuất hình DisplayPort, truyền dữ liệu Thunderbolt 4 lên đến 40 Gb/s và USB 4 lên đến 40 Gb/s)",
    },
    {
      name: "Dùng được cho",
      value:
        "Thiết kế đồ họa chuyên nghiệp\nLập trình AI & Machine Learning\nDựng phim 8K ProRes",
    },
    { name: "Hãng sản xuất", value: "Apple Chính hãng (SA/A)" },
  ],
};

export const PAYMENT_PROMOS = [
  {
    bank: "NAM A BANK",
    badgeType: "namabank",
    badgeColor: "#facc15",
    badgeTextColor: "#1d4ed8",
    title: "Giảm tối đa 1 triệu khi thanh toán qua thẻ tín dụng Nam...",
    daysLeft: "Kết thúc sau 45 ngày",
  },
  {
    bank: "JCB",
    badgeType: "jcb",
    badgeColor: "#ffffff",
    badgeTextColor: "#1d4ed8",
    title: "Giảm đến 1 triệu đồng cho đơn hàng từ 10 triệu đồng",
    daysLeft: "Kết thúc sau 45 ngày",
  },
  {
    bank: "ACB",
    badgeType: "acb",
    badgeColor: "#ffffff",
    badgeTextColor: "#1d4ed8",
    title: "Giảm 500.000đ cho đơn hàng từ 15 triệu qua ACB",
    daysLeft: "Kết thúc sau 45 ngày",
  },
  {
    bank: "VIB",
    badgeType: "vib",
    badgeColor: "#eff6ff",
    badgeTextColor: "#1d4ed8",
    title: "Giảm 800.000đ khi trả góp 0% qua thẻ tín dụng VIB",
    daysLeft: "Kết thúc sau 45 ngày",
  },
  {
    bank: "VPBank",
    badgeType: "vpbank",
    badgeColor: "#ecfdf5",
    badgeTextColor: "#047857",
    title: "Giảm đến 500.000đ khi thanh toán qua thẻ tín dụng VPBank",
    daysLeft: "Kết thúc sau 45 ngày",
  },
];

export const BUNDLE_DEALS = [
  {
    id: "b1",
    title: "Mua kèm chuột, bàn phím Satechi giảm 20%",
    discount: "Giảm thêm 20%",
    image:
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "b2",
    title: "Mua kèm chuột MX series",
    discount: "Giảm thêm 20%",
    image:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "b3",
    title: "Mua kèm HUB",
    discount: "Giảm thêm 10%",
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "b4",
    title: "Mua kèm bàn phím MX series",
    discount: "Giảm thêm 20%",
    image:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=200&q=80",
  },
];

export const ACCESSORIES = [
  {
    id: "acc1",
    name: "Chuột không dây Logitech MX Master 3S",
    smemberText: "P-Member giảm thêm đến 120.000đ",
    price: 2490000,
    oldPrice: 2790000,
    image:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "acc2",
    name: "Giá đỡ Laptop Hyper Stand Folding Aluminium HTU6",
    smemberText: "P-Member giảm thêm đến 35.000đ",
    price: 702000,
    oldPrice: 780000,
    image:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "acc3",
    name: "Bàn phím cơ không dây Akko MonsGeek M1W V3",
    smemberText: "P-Member giảm thêm đến 150.000đ",
    price: 2590000,
    oldPrice: 2890000,
    image:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=200&q=80",
  },
];

export const DEFAULT_RELATED = [
  {
    id: "rel-1",
    brandName: "LG",
    name: "Màn hình Gaming LG UltraGear 27GR75Q-B 27 inch 2K 165Hz",
    price: 6490000,
    oldPrice: 7490000,
    discountPercent: 13,
    promoNote: "Giảm thêm 500K khi mua kèm PC / Laptop",
    image:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "rel-2",
    brandName: "ASUS",
    name: "VGA ASUS TUF Gaming GeForce RTX 4070 Super 12GB GDDR6X",
    price: 18490000,
    oldPrice: 19990000,
    discountPercent: 8,
    promoNote: "Miễn phí lắp đặt khi Build PC tại PTechStore",
    image:
      "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "rel-3",
    brandName: "APPLE",
    name: "MacBook Air 13 M3 8GB 256GB Chính hãng Apple Việt Nam",
    price: 25990000,
    oldPrice: 27990000,
    discountPercent: 7,
    promoNote: "Giảm thêm 500K khi thanh toán VNPay",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "rel-4",
    brandName: "ASUS",
    name: "Laptop Gaming ASUS ROG Zephyrus G16 OLED 2026",
    price: 45990000,
    oldPrice: 49990000,
    discountPercent: 8,
    promoNote: "Tặng Balo ROG + Chuột Gaming",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=500&q=80",
  },
];

export const INITIAL_QA = [
  {
    id: "qa-1",
    author: "Tiên Mini Cô",
    initial: "T",
    timeAgo: "1 tháng trước",
    question: "Có luôn chuột không, hoặc mua chuột sài như nào",
    replies: [
      {
        id: "rep-1",
        author: "Quản Trị Viên",
        isAdmin: true,
        timeAgo: "1 tháng trước",
        content:
          "Dạ xin chào chị Tiên\nsản phẩm không có chuột ạ\nmình có thể mua chuột bluetooth để dùng ạ",
      },
    ],
  },
];

export const buildProductView = (apiProduct) => {
  const sourceProduct = apiProduct || FALLBACK_PRODUCT;
  const variants = sourceProduct.variants || [];
  const mainRealisticImg = resolveProductImage(sourceProduct, 0);

  // Tách đúng 2 loại attribute: "Phiên bản" và "Màu sắc".
  // Nếu sản phẩm không có "Phiên bản" hoặc không có "Màu sắc" thì mảng đó rỗng (sẽ ẩn trên UI).
  const versionMap = new Map();
  const colorMap = new Map();

  variants.forEach((v) => {
    const vPrice = v.discountedPrice || v.price || 0;
    const validThumb =
      v.imageUrl && !v.imageUrl.includes("placehold.co")
        ? v.imageUrl
        : mainRealisticImg;

    (v.attributes || []).forEach((attr) => {
      if (!attr?.name || !attr?.value) return;
      const attrNameLower = attr.name.toLowerCase();

      if (attrNameLower.includes("màu")) {
        if (!colorMap.has(attr.value)) {
          colorMap.set(attr.value, {
            id: attr.value,
            name: attr.value,
            price: vPrice,
            thumb: validThumb,
          });
        }
      } else if (attrNameLower.includes("phiên bản") || attrNameLower === "phien ban") {
        if (!versionMap.has(attr.value)) {
          versionMap.set(attr.value, {
            id: attr.value,
            label: attr.value,
            price: vPrice,
          });
        }
      }
    });
  });

  const versions = Array.from(versionMap.values());
  const colors = Array.from(colorMap.values());

  const apiImages = (sourceProduct.images || [])
    .map((img, idx) => {
      const rawUrl = typeof img === "string" ? img : img?.url;
      return rawUrl && !rawUrl.includes("placehold.co")
        ? rawUrl
        : resolveProductImage(sourceProduct, idx);
    })
    .filter(Boolean);

  const images =
    apiImages.length >= 4
      ? apiImages
      : [
          ...apiImages,
          ...[0, 1, 2, 3, 4].map((idx) =>
            resolveProductImage(sourceProduct, apiImages.length + idx)
          ),
        ].slice(0, 5);

  const specifications =
    sourceProduct.specifications?.length > 0
      ? sourceProduct.specifications.map((s) => ({
          name: s.name,
          value: s.value,
        }))
      : FALLBACK_PRODUCT.specifications;

  const firstVariant = variants[0];
  const defaultPrice =
    firstVariant?.discountedPrice ||
    firstVariant?.price ||
    sourceProduct.price ||
    FALLBACK_PRODUCT.price;

  const brandDisplayName = sourceProduct.brand?.name || "Chính hãng";
  const dynamicCommitments = apiProduct
    ? [
        {
          icon: "device",
          content: (
            <>
              Máy mới 100%, đầy đủ phụ kiện từ nhà sản xuất. Sản phẩm được{" "}
              <strong>{brandDisplayName} Việt Nam</strong> phân phối chính thức.
            </>
          ),
        },
        {
          icon: "shield",
          content: (
            <>
              1 ĐỔI 1 trong 30 ngày nếu có lỗi phần cứng nhà sản xuất. Bảo hành 12 - 36 tháng tại
              trung tâm bảo hành chính hãng {brandDisplayName} &amp; PTechStore{" "}
              <a href="#warranty">Xem chi tiết</a>
            </>
          ),
        },
        {
          icon: "box",
          content: (
            <>
              Hộp sản phẩm bao gồm: <strong>{sourceProduct.name}</strong>
              <br />
              Cáp sạc / Phụ kiện tiêu chuẩn đi kèm theo hộp
              <br />
              Sách hướng dẫn sử dụng chính hãng
            </>
          ),
        },
        {
          icon: "tag",
          content: (
            <>
              Giá sản phẩm <strong>đã bao gồm thuế VAT</strong>, có hỗ trợ{" "}
              <a href="#tax-refund">hoàn thuế VAT - Tax Refund</a> cho khách du lịch.
            </>
          ),
        },
      ]
    : FALLBACK_PRODUCT.commitments;

  return {
    id: sourceProduct.id,
    name: sourceProduct.name,
    breadcrumbs: sourceProduct.breadcrumbs || [
      "Trang chủ",
      sourceProduct.category?.name || "Sản phẩm",
      sourceProduct.brand?.name || "",
      sourceProduct.name,
    ].filter(Boolean),
    price: defaultPrice,
    smemberDiscount: Math.round(defaultPrice * 0.01),
    variants,
    versions,
    colors,
    images,
    commitments: dynamicCommitments,
    specifications,
  };
};

