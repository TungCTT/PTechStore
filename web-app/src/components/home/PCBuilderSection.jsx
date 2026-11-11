import { useState } from "react";

const BUILD_PRESETS = {
  gaming: {
    label: "Gaming 2K 144Hz",
    totalPrice: "28.490.000đ",
    parts: [
      { name: "CPU", spec: "AMD Ryzen 7 7700 · Socket AM5, 8 nhân 16 luồng", status: "ok", statusLabel: "Tương thích" },
      { name: "Bo mạch chủ", spec: "B650M Gaming WiFi · AM5, DDR5, khe M.2 Gen4", status: "ok", statusLabel: "Tương thích" },
      { name: "RAM", spec: "DDR5 32GB (2×16GB) 6000MHz CL30", status: "ok", statusLabel: "Tương thích" },
      { name: "Ổ cứng", spec: "SSD NVMe PCIe Gen4 1TB (7000MB/s)", status: "ok", statusLabel: "Tương thích" },
      { name: "Card đồ họa", spec: "RTX 4070 Super 12GB GDDR6X, dài 300mm", status: "warn", statusLabel: "Kiểm tra độ dài case" },
      { name: "Nguồn", spec: "750W 80+ Gold ATX 3.0, ước tính tải 520W", status: "ok", statusLabel: "Đủ tải" },
    ],
  },
  creator: {
    label: "Đồ Họa & Dựng Phim",
    totalPrice: "36.990.000đ",
    parts: [
      { name: "CPU", spec: "Intel Core i7-14700K · Socket LGA1700, 20 nhân", status: "ok", statusLabel: "Tương thích" },
      { name: "Bo mạch chủ", spec: "Z790 Creator WiFi · LGA1700, DDR5, 4× M.2", status: "ok", statusLabel: "Tương thích" },
      { name: "RAM", spec: "DDR5 64GB (2×32GB) 6400MHz ECC On-die", status: "ok", statusLabel: "Tương thích" },
      { name: "Ổ cứng", spec: "SSD NVMe Gen4 2TB + 1TB Scratch Disk", status: "ok", statusLabel: "Tương thích" },
      { name: "Card đồ họa", spec: "RTX 4070 Ti Super 16GB GDDR6X, 285mm", status: "ok", statusLabel: "Vừa Case ATX" },
      { name: "Nguồn", spec: "850W 80+ Gold Full Modular, ước tính tải 590W", status: "ok", statusLabel: "Đủ tải" },
    ],
  },
  dev: {
    label: "Lập Trình & Máy Ảo",
    totalPrice: "19.890.000đ",
    parts: [
      { name: "CPU", spec: "AMD Ryzen 7 8700G · Socket AM5, 8 nhân 16 luồng", status: "ok", statusLabel: "Tương thích" },
      { name: "Bo mạch chủ", spec: "B650I ITX / mATX · AM5, DDR5, WiFi 6E", status: "ok", statusLabel: "Tương thích" },
      { name: "RAM", spec: "DDR5 32GB (2×16GB) 6000MHz Dual Channel", status: "ok", statusLabel: "Tương thích" },
      { name: "Ổ cứng", spec: "SSD NVMe Gen4 1TB DRAM Cache", status: "ok", statusLabel: "Tương thích" },
      { name: "Card đồ họa", spec: "Radeon 780M tích hợp (Nâng cấp GPU rời sau)", status: "ok", statusLabel: "Tiết kiệm điện" },
      { name: "Nguồn", spec: "650W 80+ Bronze, ước tính tải 240W", status: "ok", statusLabel: "Đủ tải" },
    ],
  },
};

export default function PCBuilderSection() {
  const [presetKey, setPresetKey] = useState("gaming");
  const currentPreset = BUILD_PRESETS[presetKey];

  return (
    <section aria-labelledby="build" className="container section-block">
      <div className="pc-builder">
        <div className="pc-builder__info">
          <p className="pc-builder__eyebrow">Build PC</p>
          <h2 id="build" className="pc-builder__title">
            Tự build PC. Chúng tôi kiểm tra tương thích.
          </h2>
          <p className="pc-builder__desc">
            Chọn từng linh kiện, hệ thống báo ngay socket, loại RAM và công suất nguồn có khớp nhau
            hay không trước khi bạn đặt hàng.
          </p>

          <div className="pc-builder__presets" role="tablist" aria-label="Cấu hình mẫu">
            {Object.entries(BUILD_PRESETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={presetKey === key}
                className={`pc-builder__preset-tab${
                  presetKey === key ? " pc-builder__preset-tab--active" : ""
                }`}
                onClick={() => setPresetKey(key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pc-builder__actions">
            <a href="#san-pham" className="pc-builder__btn pc-builder__btn--primary">
              Bắt đầu build ({currentPreset.totalPrice})
            </a>
            <a href="#nhu-cau" className="pc-builder__btn pc-builder__btn--outline">
              Xem cấu hình mẫu
            </a>
          </div>
        </div>

        <div className="pc-builder__board">
          {currentPreset.parts.map((part) => (
            <div key={part.name} className="pc-builder__row">
              <div className="pc-builder__part">
                <p className="pc-builder__part-label">{part.name}</p>
                <p className="pc-builder__part-spec">{part.spec}</p>
              </div>

              {part.status === "ok" ? (
                <span className="pc-builder__badge pc-builder__badge--ok">
                  <svg
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 8.5l3 3 7-7" />
                  </svg>
                  {part.statusLabel}
                </span>
              ) : (
                <span className="pc-builder__badge pc-builder__badge--warn">
                  <svg
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M8 4v5M8 12v.5" />
                  </svg>
                  {part.statusLabel}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
