import assert from "node:assert/strict";
import type { ManualOrder } from "../src/hooks/useManualOrders";
import type { PromotionItem } from "../src/context/PromotionRewards";
import { dashboardActivity } from "../src/utils/dashboardActivity";

const order = (id: string, created_at: string, status: ManualOrder["status"] = "registered"): ManualOrder =>
  ({ id, order_ref: id, product: id, quantity: 3, status, created_at });
const award = (id: string, completed_at: string, amount_cents: number, available_at = completed_at): PromotionItem =>
  ({ id, amount_cents, completed_at, available_at, profile_id: null, profile_name: "", product: id });
const now = Date.parse("2026-12-01T04:00:00Z");
const orders = [
  order("ontem", "2026-12-01T02:59:59Z"),
  order("hoje", "2026-12-01T03:00:00Z"),
  order("cancelado", "2026-12-01T03:30:00Z", "cancelled"),
  order("futuro", "2026-12-01T04:00:01Z"),
  order("ultimo-mes", "2026-11-29T18:00:00Z", "dispatched"),
];
const awards = [
  award("liberada", "2026-12-01T02:45:00Z", 1250),
  award("pendente", "2026-12-01T03:45:00Z", 1800, "2026-12-02T03:45:00Z"),
  award("sem-comissao", "2026-12-01T03:50:00Z", 0),
];

const today = dashboardActivity(orders, awards, "hoje", now);
assert.equal(today.orders, 1);
assert.equal(today.commissions, 1800);
assert.deepEqual(today.events.map(event => event.id), ["pendente", "cancelado", "hoje"]);
assert.equal(today.buckets[0].pedidos, 1);
assert.equal(today.events[0].status, "Pendente");

const yesterday = dashboardActivity(orders, awards, "ontem", now);
assert.equal(yesterday.orders, 1);
assert.equal(yesterday.commissions, 1250);
assert.equal(yesterday.buckets[5].comissoes, 1250);

const week = dashboardActivity(orders, awards, "7dias", now);
assert.equal(week.buckets.length, 7);
assert.equal(week.orders, 3);
assert.equal(week.commissions, 3050);

const month = dashboardActivity(orders, awards, "mes", now);
assert.equal(month.orders, 1);
assert.equal(month.commissions, 1800);
assert.equal(month.buckets[0].label, "01/12");
assert.equal(dashboardActivity([], [], "mes", now).events.length, 0);
console.log("Dashboard periods, order count, commission totals and São Paulo midnight checks passed.");
