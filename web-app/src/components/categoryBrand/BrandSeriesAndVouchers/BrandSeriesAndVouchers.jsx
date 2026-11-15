import { VOUCHERS } from "../../category/categoryData";
import "./BrandSeriesAndVouchers.css";

export default function BrandSeriesAndVouchers({ onNotify }) {
  return (
    <div className="cb-series-voucher-wrap">
      {/* Ưu đãi & voucher */}
      <div className="cb-block">
        <div className="cb-head-between">
          <h3 className="cb-subsection-title">Ưu đãi &amp; voucher</h3>
          <a href="#vouchers" className="cb-view-all-link">
            Xem tất cả ›
          </a>
        </div>
        <div className="cb-vouchers-row">
          {VOUCHERS.map((v) => (
            <div key={v.id} className="cb-voucher-ticket">
              <div className="cb-voucher-left">
                <span>Giảm</span>
                <strong>{v.percent}</strong>
              </div>
              <div className="cb-voucher-mid">
                <h4>{v.title}</h4>
                <p>{v.desc}</p>
                <span>Thời hạn thu thập: {v.expiry}</span>
              </div>
              <div className="cb-voucher-right">
                <button
                  type="button"
                  className="cb-voucher-btn"
                  onClick={() =>
                    onNotify?.(`Đã thu thập "${v.title}" thành công!`)
                  }
                >
                  Thu thập
                </button>
                <a href="#rule">Xem thể lệ</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

