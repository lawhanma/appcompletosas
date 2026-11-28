import type { PromotionItem } from "../context/PromotionRewards";
import type { ManualOrder } from "../hooks/useManualOrders";

export const periods = { hoje: "Hoje", ontem: "Ontem", "7dias": "Últimos 7 dias", mes: "Este mês" } as const;
export type DashboardPeriod = keyof typeof periods;
export type DashboardMetric = "faturamento" | "comissoes" | "pedidos";

const zone = "America/Sao_Paulo";
const dayFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const hourFormatter = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, hour: "2-digit", hourCycle: "h23" });
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
export const activityDate = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const count = new Intl.NumberFormat("pt-BR");

type Event = { id: string; product: string; timestamp: number; status: string } &
  ({ kind: "order"; quantity: number; cancelled: boolean } | { kind: "commission"; cents: number });

export function dashboardActivity(orders: ManualOrder[], awards: PromotionItem[], period: DashboardPeriod, now: number) {
  const today = dayFormatter.format(now);
  const base = new Date(`${today}T00:00:00Z`);
  const offset = period === "ontem" ? -1 : period === "7dias" ? -6 : period === "mes" ? 1 - base.getUTCDate() : 0;
  const first = new Date(base);
  first.setUTCDate(first.getUTCDate() + offset);
  const firstDay = first.toISOString().slice(0, 10);
  const lastDay = period === "ontem" ? firstDay : today;
  const events: Event[] = [
    ...orders.map(order => ({
      id: order.id, kind: "order" as const, product: order.product, timestamp: Date.parse(order.created_at),
      status: { registered: "Registrado", dispatched: "Despachado", cancelled: "Cancelado" }[order.status],
      quantity: order.quantity, cancelled: order.status === "cancelled",
    })),
    ...awards.filter(award => award.amount_cents > 0).map(award => ({
      id: award.id, kind: "commission" as const, product: award.product, timestamp: Date.parse(award.completed_at),
      status: award.available_at && Date.parse(award.available_at) <= now ? "Liberada" : "Pendente", cents: award.amount_cents,
    })),
  ];
  const hourly = period === "hoje" || period === "ontem";
  const step = hourly ? 4 : period === "mes" ? 5 : 1;
  const range = hourly ? period === "hoje" ? Number(hourFormatter.format(now)) + 1 : 24 : -offset + 1;
  const buckets = Array.from({ length: Math.ceil(range / step) }, (_, index) => {
    const start = new Date(first);
    start.setUTCDate(start.getUTCDate() + index * step);
    const label = hourly ? `${String(index * step).padStart(2, "0")}h` : shortDate.format(start);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + Math.min(step, range - index * step) - 1);
    const lastHour = hourly ? Math.min((index + 1) * step, range) - 1 : 0;
    const detail = hourly ? lastHour === index * step ? label : `${label}–${String(lastHour).padStart(2, "0")}h` :
      period === "mes" && start.getTime() !== end.getTime() ? `${label}–${shortDate.format(end)}` : label;
    return { label, detail, pedidos: 0, comissoes: 0 };
  });
  const visible = events.filter(event => {
    if (!Number.isFinite(event.timestamp) || event.timestamp > now) return false;
    const day = dayFormatter.format(event.timestamp);
    if (day < firstDay || day > lastDay) return false;
    const slot = hourly ? Math.floor(Number(hourFormatter.format(event.timestamp)) / step) :
      Math.floor((Date.parse(`${day}T00:00:00Z`) - first.getTime()) / 86_400_000 / step);
    if (event.kind === "commission") buckets[slot].comissoes += event.cents;
    else if (!event.cancelled) buckets[slot].pedidos += 1;
    return true;
  }).sort((a, b) => b.timestamp - a.timestamp);
  return {
    buckets,
    events: visible,
    orders: buckets.reduce((sum, bucket) => sum + bucket.pedidos, 0),
    commissions: buckets.reduce((sum, bucket) => sum + bucket.comissoes, 0),
  };
}
