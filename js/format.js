const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatMoney(kopecks) {
  return money.format(kopecks / 100);
}

export function plural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function summarize(items) {
  const matched = items.filter((item) => item.status === "matched");
  return {
    matched: matched.length,
    pending: items.length - matched.length,
    total: items.length,
    totalKopecks: matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
  };
}

// Serializes positions for spreadsheet apps (semicolon separator, decimal comma)
export function toCsv(items) {
  const rubles = (k) => (k == null ? "" : (k / 100).toFixed(2).replace(".", ","));
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const header = ["№", "Позиция заявки", "Предложение поставщика", "Артикул", "Кол-во", "Ед.", "Цена, ₽", "Сумма, ₽", "Отгрузка"];
  const rows = items.map((i) => [
    i.id,
    i.clientName,
    i.supplierName ?? "Ожидает подбора",
    i.supplierSku,
    i.quantity,
    i.unit,
    rubles(i.unitPriceKopecks),
    rubles(i.lineTotalKopecks),
    i.shippingEta,
  ]);
  return [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
}
