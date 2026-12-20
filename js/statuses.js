// Processing and payment are two independent tracks: a state combines one of each.
export const STEPS = [
  { id: "received", title: "Заявка получена" },
  { id: "sourcing", title: "Подбор товаров" },
  { id: "assembly", title: "Комплектация" },
  { id: "shipped", title: "Отгрузка" },
];

export const PAYMENT = {
  none: { label: "Счёт ещё не выставлен", tone: "neutral" },
  unpaid: { label: "Ожидает оплаты", tone: "warning" },
  paid: { label: "Оплачен", tone: "success" },
};

export const DEFAULT_STATE = "sourcing";

// `step` is the index of the current step in STEPS
export const STATES = {
  received: {
    demoLabel: "Новая",
    step: 0,
    status: "Принята в работу",
    tone: "info",
    payment: "none",
    title: () => "Мы получили вашу заявку",
    text: () => "Менеджер проверяет список и скоро начнёт подбирать товары. Цены и счёт появятся на этой странице.",
    action: "Сейчас от вас ничего не требуется.",
    next: "Подбор товаров поставщика и расчёт стоимости.",
  },
  sourcing: {
    demoLabel: "Подбор",
    step: 1,
    status: "Подбираем товары",
    tone: "info",
    payment: "unpaid",
    title: (s) => `Подобрано ${s.matched} из ${s.total} позиций`,
    text: (s) => `Счёт на подобранные позиции уже готов. Ещё ${s.pending === 1 ? "одну позицию" : "часть позиций"} мы ищем: в счёт и итог она не входит.`,
    action: "Можно оплатить счёт на подобранные позиции — срок отгрузки отсчитывается от оплаты.",
    next: "После поступления оплаты начнём комплектовать заказ. По оставшейся позиции пришлём предложение отдельно.",
  },
  clarification: {
    demoLabel: "Вопрос к вам",
    step: 1,
    status: "Нужно ваше уточнение",
    tone: "warning",
    payment: "unpaid",
    needsReply: true,
    title: () => "Ответьте на вопрос по одной позиции",
    text: () => "Без уточнения мы не можем завершить подбор. Остальные позиции и счёт на них не меняются.",
    action: "Ответьте на вопрос ниже.",
    next: "После ответа продолжим подбор и пришлём предложение по этой позиции.",
  },
  assembly: {
    demoLabel: "Оплачена",
    step: 2,
    status: "Комплектуем заказ",
    tone: "info",
    payment: "paid",
    title: (s) => `Оплата получена, собираем ${s.matched} позиций`,
    text: () => "Сроки отгрузки указаны у каждой позиции и считаются с даты оплаты.",
    action: "Сейчас от вас ничего не требуется.",
    next: "Отгрузка собранных позиций. Неподобранная позиция не задерживает остальные.",
  },
  shipped: {
    demoLabel: "Отгружена",
    step: 3,
    status: "Отгружена частично",
    tone: "success",
    payment: "paid",
    shipped: true,
    title: (s) => `Отгружено ${s.matched} из ${s.total} позиций`,
    text: () => "Оплаченные товары переданы в доставку. Оставшаяся позиция всё ещё в подборе и не оплачивалась.",
    action: "Проверьте количество при получении.",
    next: "Предложение и отдельный счёт по оставшейся позиции.",
  },
};

export function getState(id) {
  return Object.hasOwn(STATES, id) ? id : DEFAULT_STATE;
}

// The "received" state shows the request before any supplier offer exists
export function itemsForState(items, stateId) {
  if (stateId !== "received") return items;
  return items.map((item) => ({
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: "pending",
  }));
}
