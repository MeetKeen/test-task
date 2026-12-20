const ORDER_ID = 853933;

const PAYER = {
  name: "ООО Учебный покупатель",
  inn: "0000000000",
  kpp: "000000000",
  address: "Учебный адрес, дом 0",
  email: "buyer@example.com",
};

const POSITIONS = [
  { client: "Комбикорм «ЗерноПроф» 25 кг", supplier: "Комбикорм универсальный 25 кг", sku: "KP-25-01", qty: 10, unit: "шт", price: 840, sum: 8400, eta: "14.12.2026", status: "matched" },
  { client: "Удобрение азотное 50 кг", supplier: "УН «АгроНитро» 50 кг", sku: "UF-50-03", qty: 6, unit: "шт", price: 3120, sum: 18720, eta: "16.12.2026", status: "matched" },
  { client: "Семена пшеницы сорта «Бе глая»", supplier: "Пшеница озимая элит", sku: "WS-W-07", qty: 4, unit: "ц", price: 14800, sum: 59200, eta: "18.12.2026", status: "matched" },
  { client: "Тракторный навесной плуг", supplier: "Плуг реверсивный 3-хкорпусный", sku: "TR-P-11", qty: 1, unit: "шт", price: 31200, sum: 31200, eta: "22.12.2026", status: "matched" },
  { client: "Семена подсолнечника гибрид", supplier: "Гибрид «Солнечный»", sku: "SH-H-09", qty: 3, unit: "ц", price: 9600, sum: 28800, eta: "19.12.2026", status: "matched" },
  { client: "Селектор сорняков pós-emergent", supplier: "Гербицид широкого действия", sku: "CH-W-04", qty: 8, unit: "л", price: 2140, sum: 17120, eta: "20.12.2026", status: "matched" },
  { client: "Сено луговое прессованное", supplier: "Сено луговое рулонное", sku: "HV-B-12", qty: 12, unit: "рул", price: 890, sum: 10680, eta: "15.12.2026", status: "matched" },
  { client: "Витаминно-минеральная добавка", supplier: "Комплексная добавка для КРС", sku: "VM-K-05", qty: 20, unit: "уп", price: 1240, sum: 24800, eta: "21.12.2026", status: "matched" },
  { client: "Сеялка точечная 4-рядная", supplier: "Сеялка зерновая", sku: "SD-G-14", qty: 1, unit: "шт", price: 89000, sum: 89000, eta: "—", status: "matched" },
  { client: "Защитное агроволокно 60 г/м²", supplier: null, sku: null, qty: 2, unit: "рул", price: null, sum: null, eta: null, status: "pending" },
];

const TIMELINE = [
  { title: "Заявка получена", desc: "12 декабря 2026, 09:12", status: "completed" },
  { title: "Подбор товаров", desc: "9 из 10 позиций найдено", status: "current" },
  { title: "Готовим предложение", desc: "Согласуем цены с поставщиками", status: "pending" },
  { title: "Предложение готово", desc: "Ожидает вашего подтверждения", status: "pending" },
  { title: "Завершено", desc: "Заявка исполнена", status: "pending" },
];

function formatMoney(value) {
  if (value == null) return "—";
  return value.toLocaleString("ru-RU") + " ₽";
}

function renderPayer() {
  document.getElementById("payer-name").textContent = PAYER.name;
  document.getElementById("payer-inn").textContent = PAYER.inn;
  document.getElementById("payer-kpp").textContent = PAYER.kpp;
  document.getElementById("payer-address").textContent = PAYER.address;
  document.getElementById("payer-email").textContent = PAYER.email;
}

function renderPositions() {
  const tbody = document.getElementById("positions-tbody");
  tbody.innerHTML = "";

  let totalSum = 0;

  POSITIONS.forEach((pos, idx) => {
    const row = document.createElement("tr");
    if (pos.status === "pending") row.classList.add("pending");

    const sumHtml = pos.sum != null ? formatMoney(pos.sum) : "<span class='cell-missing'>—</span>";
    const priceHtml = pos.price != null ? formatMoney(pos.price) : "<span class='cell-missing'>—</span>";

    const skuHtml = pos.sku ? `<span class="cell-sku">${pos.sku}</span>` : "";

    const statusLabel = pos.status === "matched" ? "Подобрано" : "Ожидание";
    const statusClass = pos.status === "matched" ? "status-badge--matched" : "status-badge--pending";

    row.innerHTML = `
      <td class="cell-client">${pos.client}</td>
      <td class="cell-supplier">${pos.supplier ? pos.supplier + skuHtml : "<span class='cell-missing'>Не подобрано</span>"}</td>
      <td>${pos.qty}</td>
      <td>${pos.unit}</td>
      <td style="font-variant-numeric: tabular-nums;">${priceHtml}</td>
      <td style="font-variant-numeric: tabular-nums;">${sumHtml}</td>
      <td>${pos.eta || "—"}</td>
      <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
    `;

    tbody.appendChild(row);

    if (pos.sum != null) totalSum += pos.sum;
  });

  document.getElementById("total-sum").textContent = formatMoney(totalSum);
}

function renderTimeline() {
  const list = document.getElementById("timeline");
  list.innerHTML = "";

  TIMELINE.forEach((step, idx) => {
    const li = document.createElement("li");
    if (step.status === "completed") li.classList.add("completed");
    if (step.status === "current") li.classList.add("current");

    const arrow = idx < TIMELINE.length - 1 ? '<span class="timeline-arrow">→</span>' : "";

    li.innerHTML = `
      <span class="timeline-step ${step.status}">${step.title}</span>${arrow}
      <span class="timeline-desc">${step.desc}</span>
    `;
    list.appendChild(li);
  });
}

function renderProgress() {
  const matched = POSITIONS.filter(p => p.status === "matched").length;
  const percent = Math.round((matched / POSITIONS.length) * 100);
  const fill = document.querySelector(".progress-fill");
  const caption = document.querySelector(".progress-caption");
  fill.style.transform = `scaleX(${percent / 100})`;
  caption.textContent = `${matched} из ${POSITIONS.length} позиций подобраны`;
}

function init() {
  renderPayer();
  renderPositions();
  renderTimeline();
  renderProgress();
}

document.addEventListener("DOMContentLoaded", init);