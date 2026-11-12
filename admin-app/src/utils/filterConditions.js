import { normalizeSearchText } from "./slugify";
import { toDateInputValue } from "./formatters";

// Toán tử cho bộ lọc nâng cao: Trường | Toán tử | Giá trị
export const OPERATORS = {
  text: [
    { value: "contains", label: "Chứa" },
    { value: "notContains", label: "Không chứa" },
    { value: "equals", label: "Bằng" },
    { value: "startsWith", label: "Bắt đầu bằng" },
  ],
  number: [
    { value: "eq", label: "Bằng" },
    { value: "lt", label: "Nhỏ hơn" },
    { value: "lte", label: "Nhỏ hơn hoặc bằng" },
    { value: "gt", label: "Lớn hơn" },
    { value: "gte", label: "Lớn hơn hoặc bằng" },
  ],
  date: [
    { value: "on", label: "Vào ngày" },
    { value: "before", label: "Trước ngày" },
    { value: "after", label: "Sau ngày" },
  ],
  select: [
    { value: "is", label: "Là" },
    { value: "isNot", label: "Không phải" },
  ],
};

export const getDefaultOperator = (type = "text") =>
  (OPERATORS[type] || OPERATORS.text)[0].value;

const isEmptyValue = (v) => v === "" || v === null || v === undefined;

export const matchCondition = (raw, op, value, type = "text") => {
  if (isEmptyValue(value)) return true;

  switch (type) {
    case "number": {
      const a = Number(raw) || 0;
      const b = Number(value);
      if (Number.isNaN(b)) return true;
      if (op === "lt") return a < b;
      if (op === "lte") return a <= b;
      if (op === "gt") return a > b;
      if (op === "gte") return a >= b;
      return a === b;
    }
    case "date": {
      if (isEmptyValue(raw)) return false;
      const a = toDateInputValue(raw);
      if (op === "before") return a < value;
      if (op === "after") return a > value;
      return a === value;
    }
    case "select": {
      const same = String(raw ?? "") === String(value);
      return op === "isNot" ? !same : same;
    }
    default: {
      const a = normalizeSearchText(raw ?? "");
      const b = normalizeSearchText(value);
      if (op === "notContains") return !a.includes(b);
      if (op === "equals") return a === b;
      if (op === "startsWith") return a.startsWith(b);
      return a.includes(b);
    }
  }
};

export const countActiveConditions = (conditions = {}) =>
  Object.values(conditions).filter((c) => c && !isEmptyValue(c.value)).length;

export const applyConditions = (rows, conditions = {}, fields = []) => {
  const active = fields.filter((f) => {
    const c = conditions[f.key];
    return c && !isEmptyValue(c.value);
  });
  if (active.length === 0) return rows;

  return rows.filter((row) =>
    active.every((f) => {
      const c = conditions[f.key];
      return matchCondition(
        f.getValue(row),
        c.op || getDefaultOperator(f.type),
        c.value,
        f.type
      );
    })
  );
};
