import "./ProductSpecifications.css";

export default function ProductSpecifications({ specifications = [] }) {
  return (
    <div className="pdp-section-block" id="pdp-specs">
      <div className="pdp-section-head-row">
        <h2 className="pdp-section-heading">Thông số kỹ thuật</h2>
        <a href="#all-specs" className="pdp-link-more">
          Xem tất cả ›
        </a>
      </div>

      <div className="pdp-specs-table">
        {specifications.map((spec, idx) => (
          <div key={idx} className="pdp-specs-row">
            <div className="pdp-specs-label">{spec.name}</div>
            <div className="pdp-specs-value">
              {String(spec.value || "")
                .split("\n")
                .map((line, lineIdx) => (
                  <div key={lineIdx}>{line}</div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <div className="pdp-compare-bottom">
        <button type="button" className="pdp-compare-btn">
          So sánh các phiên bản MacBook ›
        </button>
      </div>
    </div>
  );
}

