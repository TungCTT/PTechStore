import "./ProductSpecifications.css";

export default function ProductSpecifications({ specifications = [] }) {
  if (!specifications || specifications.length === 0) {
    return null;
  }

  const groupedSpecs = [];
  const groupIndexMap = new Map();

  specifications.forEach((spec) => {
    const groupKey = String(spec.groupName || "").trim();
    if (!groupIndexMap.has(groupKey)) {
      groupIndexMap.set(groupKey, groupedSpecs.length);
      groupedSpecs.push({ groupName: groupKey, items: [] });
    }
    groupedSpecs[groupIndexMap.get(groupKey)].items.push(spec);
  });

  const hasNamedGroups = groupedSpecs.some((g) => Boolean(g.groupName));

  return (
    <div className="pdp-section-block" id="pdp-specs">
      <div className="pdp-section-head-row">
        <h2 className="pdp-section-heading">Thông số kỹ thuật</h2>
      </div>

      <div className="pdp-specs-table">
        {groupedSpecs.map((group, gIdx) => (
          <div key={group.groupName || gIdx} className="pdp-specs-group">
            {hasNamedGroups && group.groupName && (
              <div className="pdp-specs-group-title">{group.groupName}</div>
            )}
            {group.items.map((spec, idx) => (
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
        ))}
      </div>
    </div>
  );
}
