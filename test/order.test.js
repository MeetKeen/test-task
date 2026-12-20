import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { summarize, toCsv, plural, escapeHtml } from "../js/format.js";
import { STATES, STEPS, PAYMENT, DEFAULT_STATE, getState, itemsForState } from "../js/statuses.js";

const root = new URL("../", import.meta.url);
const order = JSON.parse(readFileSync(new URL("order.json", root), "utf8"));

test("line totals and order total are consistent", () => {
  for (const item of order.items.filter((i) => i.status === "matched")) {
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks, `item ${item.id}`);
  }
  const summary = summarize(order.items);
  assert.deepEqual(summary, { matched: 9, pending: 1, total: 10, totalKopecks: order.totalKopecks });
});

test("invoice file exists at the relative path used by the app", () => {
  assert.ok(existsSync(new URL(order.invoice.url.replace(/^\//, ""), root)));
});

test("every state refers to a valid step and payment status", () => {
  for (const state of Object.values(STATES)) {
    assert.ok(STEPS[state.step]);
    assert.ok(PAYMENT[state.payment]);
  }
});

test("unknown state falls back to the default one", () => {
  assert.equal(getState("nope"), DEFAULT_STATE);
  assert.equal(getState("toString"), DEFAULT_STATE);
  assert.equal(getState(null), DEFAULT_STATE);
  assert.equal(getState("assembly"), "assembly");
});

test("new order has no offer and no total", () => {
  assert.equal(summarize(itemsForState(order.items, "received")).totalKopecks, 0);
});

test("CSV export marks the pending item and has no zero price for it", () => {
  const rows = toCsv(order.items).split("\r\n");
  assert.equal(rows.length, order.items.length + 1);
  assert.match(rows.at(-1), /"Ожидает подбора";"";"4";"шт\.";"";"";""$/);
});

test("Russian plural forms and HTML escaping", () => {
  assert.deepEqual([1, 2, 5, 11, 21].map((n) => plural(n, "a", "b", "c")), ["a", "b", "c", "c", "a"]);
  assert.equal(escapeHtml('<b a="1">'), "&#60;b a=&#34;1&#34;&#62;");
});
