const ORDER_DATA_URL = "order.json";

const STATUS_LABELS = {
  received: "Заявка получена",
  matching: "Подбор товаров",
  preparing: "Готовим предложение",
  ready: "Предложение готово",
  completed: "Завершено",
};

const STATUS_DESCRIPTIONS = {
  received: "Заявка принята в работу. Ожидает начала обработки.",
  matching: "Специалисты подбирают товары у поставщиков по каждой позиции.",
  preparing: "Формируем коммерческое предложение и счёт к оплате.",
  ready: "Счёт и предложение готовы. Ожидаем оплаты от покупателя.",
  completed: "Заказ полностью исполнен. Спасибо за покупку!",
};

const PAYMENT_LABELS = {
  unpaid: "Не оплачено",
  paid: "Оплачено",
};

function formatRubles(kopecks) {
  const rubles = kopecks / 100;
  return rubles.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " ₽";
}

function renderOrder(data) {
  document.getElementById("order-number").textContent = data.number;

  document.getElementById("payer-name").textContent = data.payer.name;
  document.getElementById("payer-inn").textContent = data.payer.inn;
  document.getElementById("payer-kpp").textContent = data.payer.kpp;
  document.getElementById("payer-address").textContent = data.payer.address;
  document.getElementById("payer-email").textContent = data.payer.email;

  const processingStatusEl = document.getElementById("processing-status");
  const progressBar = document.getElementById("progress-bar");
  const progressContainer = document.querySelector(".status-progress");
  const progressText = document.getElementById("progress-text");
  const paymentStatusEl = document.getElementById("payment-status");

  const matchedCount = data.items.filter((i) => i.status === "matched").length;
  const totalCount = data.items.length;
  const progressPercent = Math.round((matchedCount / totalCount) * 100);

  processingStatusEl.textContent = STATUS_LABELS.matching;
  progressBar.style.transform = `scaleX(${progressPercent / 100})`;
  progressContainer.setAttribute("aria-valuenow", progressPercent);
  progressContainer.setAttribute("aria-label", `Прогресс обработки заявки: ${matchedCount} из ${totalCount} позиций`);
  progressText.textContent = matchedCount + " из " + totalCount + " позиций подобраны";

  paymentStatusEl.textContent = PAYMENT_LABELS[data.paymentStatus];
  if (data.paymentStatus === "unpaid") {
    paymentStatusEl.classList.add("status-value--unpaid");
  }

  document.getElementById("total-sum").textContent = formatRubles(data.totalKopecks);

  renderTimeline(data);
  renderPositions(data.items);
}

function renderTimeline(data) {
  const timeline = document.getElementById("timeline");
  const steps = [
    { key: "received", completed: true },
    { key: "matching", completed: false, current: true },
    { key: "preparing", completed: false },
    { key: "ready", completed: false },
    { key: "completed", completed: false },
  ];

  timeline.innerHTML = steps
    .map(
      (step, idx) => `
    <li class="${step.current ? "current" : ""} ${step.completed ? "completed" : ""}">
      <div>
        <div class="timeline-step ${step.current ? "current" : ""} ${step.completed ? "completed" : ""}">
          ${STATUS_LABELS[step.key]}
          ${idx < steps.length - 1 ? '<span class="timeline-arrow">→</span>' : ""}
        </div>
        <div class="timeline-desc">${STATUS_DESCRIPTIONS[step.key]}</div>
      </div>
    </li>
  `
    )
    .join("");
}

function renderPositions(items) {
  const tbody = document.getElementById("positions-tbody");
  tbody.innerHTML = items
    .map(
      (item) => `
    <tr class="${item.status === "pending" ? "pending" : ""}">
      <td>
        <div class="cell-client">${escapeHtml(item.clientName)}</div>
      </td>
      <td>
        ${item.supplierName
          ? `<div class="cell-supplier">${escapeHtml(item.supplierName)}</div>
             ${item.supplierSku ? '<span class="cell-sku">' + escapeHtml(item.supplierSku) + "</span>" : ""}`
          : '<span class="cell-missing">Ещё не подобрано поставщиком</span>'}
      </td>
      <td>${item.quantity}</td>
      <td>${item.unit}</td>
      <td>
        ${item.unitPriceKopecks !== null ? formatRubles(item.unitPriceKopecks) : '<span class="cell-missing">—</span>'}
      </td>
      <td>
        ${item.lineTotalKopecks !== null ? formatRubles(item.lineTotalKopecks) : '<span class="cell-missing">—</span>'}
      </td>
      <td>
        ${item.shippingEta ? item.shippingEta : '<span class="cell-missing">—</span>'}
      </td>
      <td>
        <span class="status-badge status-badge--${item.status}">
          ${item.status === "matched" ? "Подобрано" : "Ожидание"}
        </span>
      </td>
    </tr>
  `
    )
    .join("");
}

function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function init() {
  fetch(ORDER_DATA_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error("Не удалось загрузить данные заказа");
      }
      return response.json();
    })
    .then((data) => {
      renderOrder(data);
    })
    .catch((error) => {
      console.error(error);
      document.body.insertAdjacentHTML(
        "afterbegin",
        '<div style="padding:20px;background:#fee2e2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;margin:16px;"><strong>Ошибка загрузки данных:</strong> ' + escapeHtml(error.message) + '. <br><br>Попробуйте обновить страницу или проверить подключение к интернету.</div>'
      );
    });
}

document.addEventListener("DOMContentLoaded", init);