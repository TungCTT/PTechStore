/**
 * Xuất danh sách đang hiển thị ra file CSV (mở được bằng Excel, giữ dấu tiếng Việt).
 * columns: [{ title, exportValue(row) }]
 */
export const exportRowsToCsv = (filename, columns, rows) => {
  const escape = (val) => {
    const str = val === null || val === undefined ? "" : String(val);
    return /[",\n;]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const exportable = columns.filter((c) => typeof c.exportValue === "function");
  const header = exportable.map((c) => escape(c.title)).join(",");
  const body = rows
    .map((row) => exportable.map((c) => escape(c.exportValue(row))).join(","))
    .join("\n");

  const blob = new Blob([`\uFEFF${header}\n${body}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
