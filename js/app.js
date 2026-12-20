import { formatMoney, plural, escapeHtml, summarize, toCsv } from "./format.js";
import { STEPS, PAYMENT, STATES, getState, itemsForState } from "./statuses.js";

const $ = (id) => document.getElementById(id);

const view = {
  order: null,
  stateId: getState(new URLSearchParams(location.search).get("state")),
  filter: "all",
  query: "",
};

const replyKey = () => `reply:${view.order.number}`;

// Storage can be unavailable (private mode, blocked cookies): keep the reply in memory then
let memoryReply = null;
const reply = {
  get() {
    try {
      return localStorage.getItem(replyKey());
    } catch {
      return memoryReply;
    }
  },
  set(value) {
    memoryReply = value;
    try {
      if (value == null) localStorage.removeItem(replyKey());
      else localStorage.setItem(replyKey(), value);
    } catch {
      // The in-memory copy above is enough for the current session
    }
  },
};

const currentItems = () => itemsForState(view.order.items, view.stateId);

function renderHeader(state) {
  const { number, payer } = view.order;
  document.title = `Заявка №${number} — ${state.status}`;
  $("order-title").textContent = `Заявка №${number}`;
  $("user-name").textContent = payer.name;
  $("user-email").textContent = payer.email;

  const payment = PAYMENT[state.payment];
  $("chips").innerHTML = `
    <span class="chip chip--${state.tone}"><span class="chip-key">Заявка:</span> ${state.status}</span>
    <span class="chip chip--${payment.tone}"><span class="chip-key">Оплата:</span> ${payment.label}</span>
  `;
}

function renderStatus(state, summary) {
  const sent = state.needsReply && reply.get() != null;
  $("status-title").textContent = sent ? "Уточнение отправлено" : state.title(summary);
  $("status-text").textContent = sent ? "Менеджер учтёт ваш ответ и продолжит подбор." : state.text(summary);
  $("status-action").textContent = sent ? "Сейчас от вас ничего не требуется." : state.action;
  $("status-next").textContent = state.next;
  $("status-card").dataset.tone = sent ? "info" : state.tone;

  $("steps").innerHTML = STEPS.map((step, index) => {
    const phase = index < state.step ? "done" : index === state.step ? "current" : "todo";
    const phaseLabel = { done: "пройдено", current: "текущий этап", todo: "впереди" }[phase];
    return `<li class="step step--${phase}"${phase === "current" ? ' aria-current="step"' : ""}>
      <span class="step-title">${step.title}</span>
      <span class="visually-hidden">, ${phaseLabel}</span>
    </li>`;
  }).join("");

  renderReply(state, sent);
}

function renderReply(state, sent) {
  const box = $("reply");
  box.hidden = !state.needsReply;
  if (!state.needsReply) return;

  const item = view.order.items.find((i) => i.status === "pending");
  $("reply-question").textContent = `Позиция ${item.id}, «${item.clientName}»: подойдёт ли аналог другого производителя?`;
  $("reply-form").hidden = sent;
  $("reply-sent").hidden = !sent;
  if (sent) $("reply-value").textContent = reply.get();
}

function renderSummary(state, summary) {
  const hasOffer = summary.matched > 0;
  $("total-value").textContent = hasOffer ? formatMoney(summary.totalKopecks) : "Ещё не рассчитан";
  $("total-value").classList.toggle("total-value--empty", !hasOffer);
  $("total-note").textContent = !hasOffer
    ? "Сумма появится после подбора товаров."
    : summary.pending
      ? `За ${summary.matched} из ${summary.total} позиций. Итог может измениться: ${summary.pending} ${plural(summary.pending, "позиция", "позиции", "позиций")} ещё в подборе.`
      : "За все позиции заявки.";

  const invoiceReady = state.payment !== "none";
  $("invoice-link").hidden = !invoiceReady;
  $("invoice-empty").hidden = invoiceReady;
  const { url, number, filename } = view.order.invoice;
  // Relative path keeps the link working when the site is served from a subfolder
  $("invoice-link").href = url.replace(/^\//, "");
  $("invoice-link").download = filename;
  $("invoice-number").textContent = `№ ${number}`;
}

function renderPayer() {
  const { payer } = view.order;
  const rows = [
    ["Наименование", payer.name],
    ["ИНН", payer.inn],
    ["КПП", payer.kpp],
    ["Адрес", payer.address],
    ["E-mail", payer.email],
  ];
  $("payer-list").innerHTML = rows
    .map(([key, value]) => `<div><dt>${key}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join("");
  $("payer-note").textContent = payer.note;
}

function matchesView(item) {
  if (view.filter !== "all" && item.status !== view.filter) return false;
  const haystack = `${item.clientName} ${item.supplierName ?? ""} ${item.supplierSku ?? ""}`.toLowerCase();
  return haystack.includes(view.query);
}

function itemRow(item, state) {
  const quantity = `${item.quantity} ${escapeHtml(item.unit)}`;
  const matched = item.status === "matched";

  const offer = matched
    ? `<span class="offer-name">${escapeHtml(item.supplierName)}</span>
       <span class="offer-sku">Арт. ${escapeHtml(item.supplierSku)}</span>`
    : `<span class="tag tag--warning">Ожидает подбора</span>`;

  const names = `<td class="col-name">
      <span class="client-name"><span class="item-id">${item.id}.</span> ${escapeHtml(item.clientName)}</span>
      <div class="offer"><span class="offer-label">${matched ? "Предлагаем" : "Предложение"}</span>${offer}</div>
    </td>
    <td data-label="Количество">${quantity}</td>`;

  if (!matched) {
    return `<tr class="is-pending">${names}
      <td class="col-pending" colspan="3">Цена и срок появятся после подбора. В итог не включена.</td>
    </tr>`;
  }

  const shipping = state.shipped
    ? `<span class="tag tag--success">Отгружено</span>`
    : escapeHtml(item.shippingEta ?? "Срок уточняется");

  return `<tr>${names}
    <td data-label="Цена" class="num">${formatMoney(item.unitPriceKopecks)}</td>
    <td data-label="Сумма" class="num strong">${formatMoney(item.lineTotalKopecks)}</td>
    <td data-label="Отгрузка" class="col-eta">${shipping}</td>
  </tr>`;
}

function renderItems() {
  const state = STATES[view.stateId];
  const items = currentItems();
  const summary = summarize(items);
  const visible = items.filter(matchesView);

  const filters = [
    ["all", "Все", summary.total],
    ["matched", "Подобраны", summary.matched],
    ["pending", "Ожидают", summary.pending],
  ];
  $("filters").innerHTML = filters
    .map(([id, label, count]) => `<button type="button" data-filter="${id}" aria-pressed="${view.filter === id}">${label} <span>${count}</span></button>`)
    .join("");

  $("items-body").innerHTML = visible.map((item) => itemRow(item, state)).join("");
  $("items-table").hidden = visible.length === 0;
  $("items-empty").hidden = visible.length > 0;
}

function renderDemoSwitch() {
  $("demo-states").innerHTML = Object.entries(STATES)
    .map(([id, state]) => `<button type="button" data-state="${id}" aria-pressed="${view.stateId === id}">${state.demoLabel}</button>`)
    .join("");
}

function render() {
  const state = STATES[view.stateId];
  const summary = summarize(currentItems());
  renderHeader(state);
  renderStatus(state, summary);
  renderSummary(state, summary);
  renderItems();
  renderDemoSwitch();
}

let toastTimer;
function toast(message) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("is-visible"), 2500);
}

function downloadCsv() {
  // BOM makes Excel read the file as UTF-8
  const blob = new Blob(["\ufeff", toCsv(currentItems())], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `zayavka-${view.order.number}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

function bindEvents() {
  $("demo-states").addEventListener("click", (event) => {
    const button = event.target.closest("[data-state]");
    if (!button) return;
    view.stateId = button.dataset.state;
    const url = new URL(location.href);
    url.searchParams.set("state", view.stateId);
    history.replaceState(null, "", url);
    render();
    $("demo-states").querySelector(`[data-state="${view.stateId}"]`).focus();
  });

  $("filters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    view.filter = button.dataset.filter;
    renderItems();
    $("filters").querySelector(`[data-filter="${view.filter}"]`).focus();
  });

  $("search").addEventListener("input", (event) => {
    view.query = event.target.value.trim().toLowerCase();
    renderItems();
  });

  $("reply-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const comment = form.get("comment").trim();
    reply.set([form.get("analog"), comment].filter(Boolean).join(". "));
    render();
    toast("Ответ сохранён");
  });

  $("reply-edit").addEventListener("click", () => {
    reply.set(null);
    render();
  });

  $("copy-number").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(view.order.number);
      toast("Номер заявки скопирован");
    } catch {
      toast("Не удалось скопировать номер");
    }
  });

  $("export-csv").addEventListener("click", downloadCsv);
  $("print").addEventListener("click", () => window.print());
}

async function init() {
  try {
    const response = await fetch("order.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    view.order = await response.json();
    renderPayer();
    render();
    bindEvents();
    $("app").hidden = false;
  } catch (error) {
    console.error(error);
    $("load-error").hidden = false;
  } finally {
    $("loading").hidden = true;
  }
}

init();
