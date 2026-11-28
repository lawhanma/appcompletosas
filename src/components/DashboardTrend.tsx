import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { count, money, type DashboardMetric } from "../utils/dashboardActivity";

const metrics = { comissoes: "Comissões", pedidos: "Pedidos", faturamento: "Faturamento" } as const;
type Point = { label: string; detail: string; pedidos: number; comissoes: number };
const compactMoney = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 2, notation: "compact" });

export function DashboardTrend({ points, period, hideValues, loading, error, partial }: {
  points: Point[];
  period: string;
  hideValues: boolean;
  loading: Record<"comissoes" | "pedidos", boolean>;
  error: Record<"comissoes" | "pedidos", boolean>;
  partial: Record<"comissoes" | "pedidos", boolean>;
}) {
  const [metric, setMetric] = useState<DashboardMetric>("comissoes");
  const [active, setActive] = useState("");
  const monetary = metric !== "pedidos";
  const pointValue = (point: Point) => metric === "faturamento" ? 0 : point[metric];
  const max = Math.max(0, ...points.map(pointValue));
  const limit = Math.ceil(max / 2) * 2 || 2;
  const format = (value: number) => monetary ? money.format(value / 100) : count.format(value);
  const axis = (value: number) => monetary ? compactMoney.format(value / 100) : count.format(value);
  const selected = points.find(point => point.detail === active);
  const hidden = hideValues && metric !== "faturamento";
  const isLoading = metric !== "faturamento" && loading[metric];
  const hasError = metric !== "faturamento" && error[metric];
  const canPlot = !isLoading && !hasError && !hidden && max > 0;
  const empty = metric === "faturamento" ? "Ainda não há faturamento sincronizado." : `Sem ${metrics[metric].toLocaleLowerCase("pt-BR")} neste período.`;
  const message = isLoading ? "Carregando dados do período…" : hasError ? "Não foi possível carregar o desempenho." : hidden ? "Valores ocultos." : empty;

  return (
    <section className="ss-panel min-w-0 px-4 py-5 sm:p-6" aria-labelledby="performance-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="performance-heading" className="ss-heading">Desempenho</h2>
          <p className="mt-1 text-xs text-slate-600">{period}</p>
        </div>
        <label className="text-sm font-medium">
          <span className="sr-only">Métrica do gráfico</span>
          <select value={metric} onChange={event => { setMetric(event.target.value as DashboardMetric); setActive(""); }}
            className="min-h-11 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800">
            {Object.entries(metrics).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {canPlot ? (
        <>
          <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-2" aria-label={`Gráfico de ${metrics[metric]}`}>
            <div className="flex h-32 flex-col justify-between text-right text-[10px] text-slate-600" aria-hidden="true">
              {[limit, limit / 2, 0].map(value => <span key={value}>{axis(value)}</span>)}
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-x-0 top-1.5 flex h-[7.55rem] flex-col justify-between" aria-hidden="true">
                <span className="border-t border-slate-200" /><span className="border-t border-dashed border-slate-200" /><span className="border-t border-slate-200" />
              </div>
              <div className="relative grid gap-1.5" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
                {points.map(point => {
                  const value = pointValue(point);
                  return <button key={point.label} type="button" title={`${point.detail}: ${format(value)}`}
                    aria-label={`${point.detail}: ${format(value)}`} onFocus={() => setActive(point.detail)}
                    onPointerEnter={() => setActive(point.detail)} onClick={() => setActive(point.detail)}
                    className="group min-w-0 cursor-pointer rounded text-[10px] text-slate-600">
                    <span className="flex h-32 items-end justify-center px-1 pt-2" aria-hidden="true">
                      <span style={{ height: `${(value / limit) * 100}%` }} className={`w-full max-w-14 rounded-t-sm motion-safe:transition-colors ${active === point.detail ? "bg-orange-800" : "bg-orange-600 group-hover:bg-orange-800"}`} />
                    </span>
                    <span className="mt-1.5 block whitespace-nowrap">{point.label}</span>
                  </button>;
                })}
              </div>
            </div>
          </div>
          <p className="mt-3 min-h-5 text-xs font-medium text-slate-700">
            {selected ? `${selected.detail} · ${format(pointValue(selected))}` : "Selecione uma barra para ver o valor."}
          </p>
        </>
      ) : (
        <div className="mt-4 flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-4" role={isLoading ? "status" : undefined}>
          <ChartNoAxesColumn className="size-5 shrink-0 text-slate-500" aria-hidden="true" />
          <p className="text-sm text-slate-600">{message}</p>
        </div>
      )}
      {metric !== "faturamento" && partial[metric] && !isLoading && !hasError && !hidden && (
        <p className="mt-3 text-xs text-slate-600">Histórico com até 100 registros recentes.</p>
      )}
    </section>
  );
}
