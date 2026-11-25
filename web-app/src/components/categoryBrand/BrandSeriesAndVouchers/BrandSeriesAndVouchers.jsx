import VoucherShowcaseSection from "../../category/VoucherShowcaseSection/VoucherShowcaseSection";
import "./BrandSeriesAndVouchers.css";

export default function BrandSeriesAndVouchers({ onNotify }) {
  return (
    <div className="cb-series-voucher-wrap">
      <VoucherShowcaseSection onNotify={onNotify} />
    </div>
  );
}
