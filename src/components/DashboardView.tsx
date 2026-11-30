import { PRESENTATION_COMMISSION_CENTS } from "../utils/presentationAccount";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, Film, Megaphone, Package, RefreshCw } from "lucide-react";
import type { NavTab, Product } from "../types";
import { MINED_PRODUCTS, PRODUCTS } from "../data/mockData";
import { useCloudAccount } from "../context/CloudAccount";
import { usePromotionRewards } from "../context/PromotionRewards";
import { useManualOrders } from "../hooks/useManualOrders";
import type { ConnectionsStore } from "../hooks/useChannelConnections";
import { activityDate, count, dashboardActivity, money, periods, type DashboardPeriod } from "../utils/dashboardActivity";
import { DashboardTrend } from "./DashboardTrend";

const channels = { shopee: "Shopee", tiktok: "TikTok Shop", mercadolivre: "Mercado Livre" } as const;
const shortcuts = [
  { tab: "divulgacao", title: "Preparar divulgação", note: "Monte o texto da oferta com seu link de afiliado.", Icon: Megaphone },
  { tab: "gerar-videos", title: "Criar vídeo com IA", note: "Gere um prompt para apresentar o produto.", Icon: Film },
] as const;

function ProductPhoto({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);
  return <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
    {product.imageUrl && !failed
      ? <img src={product.imageUrl} alt="" width={48} height={48} decoding="async" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-contain" />
      : <Package className="size-5 text-slate-500" aria-hidden="true" />}
  </span>;
}

export function DashboardView({ onNavigateTab, integrations }: {
  onNavigateTab: (tab: NavTab, product?: Product, subTab?: "automatica") => void;
  integrations: ConnectionsStore;
}) {
  const account = useCloudAccount();
  const rewards = usePromotionRewards();
  const manual = useManualOrders();
  const [period, setPeriod] = useState<DashboardPeriod>("hoje");
  const [hideValues, setHideValues] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const wallet = rewards?.wallet;
  const owner = account?.isShopGoOwner === true;
  const freePlan = account?.membership.plan === "free";
  const eligible = freePlan ? MINED_PRODUCTS.filter(product => product.category === "Utilidades") : MINED_PRODUCTS;
  const featured = (freePlan ? [...eligible, ...PRODUCTS.filter(product => product.category === "Utilidades" && !eligible.some(item => item.id === product.id))] : eligible).slice(0, 3);
  const canShowAwards = owner || wallet?.enabled === true;
  const orders = account && !manual.error ? manual.items : [];
  const awards = wallet && canShowAwards && !rewards?.error ? wallet.items : [];
  const now = Date.now();
  const activity = dashboardActivity(orders, awards, period, now);
  const walletReady = Boolean(wallet?.server_now && !rewards?.error && canShowAwards);
  const commissions = wallet?.earnings_by_period?.[period] ?? (period === "hoje" ? wallet?.earned_today_cents : undefined);
  const moneyText = (cents: number) => hideValues ? "••••••" : money.format(cents / 100);
  const countText = (value: number) => hideValues ? "••" : count.format(value);
  const loading = Boolean(account && (manual.loading || rewards?.loading));
  const issue = Boolean(account && (manual.error || rewards?.error));
  const showBalance = !owner && walletReady && wallet?.enabled;
  const commissionPartial = awards.length >= 100 || (walletReady && commissions !== undefined && commissions > activity.commissions);
  const metrics = [
    { label: "Comissões", value: owner ? moneyText(343_400) : walletReady && commissions !== undefined ? moneyText(commissions) : "—", note: owner ? "Total informado" : "Por divulgações registradas", busy: Boolean(!owner && account && rewards?.loading) },
    { label: "Pedidos registrados", value: owner ? countText(84) : manual.error || !account ? "—" : countText(activity.orders), note: owner ? "Total informado" : orders.length >= 100 ? "Até 100 registros recentes" : "Pedidos que constam na conta", busy: Boolean(!owner && account && manual.loading) },
    { label: "Faturamento", value: owner ? moneyText(PRESENTATION_COMMISSION_CENTS) : "—", note: owner ? "Total informado da Shopee" : "Aguardando dados de vendas", busy: false },
    { label: "Cliques", value: owner ? countText(8_343) : "—", note: owner ? "Total informado" : "Sem medição de cliques", busy: false },
  ];

  async function refresh() {
    setRefreshing(true);
    setFeedback("");
    await Promise.allSettled([rewards?.reload(), manual.reload(), integrations.reload()]);
    setRefreshing(false);
    setFeedback("Consulta concluída.");
  }

  return (
    <div className="ss-dashboard space-y-5 sm:space-y-7">
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="ss-hero relative isolate flex flex-col justify-center overflow-hidden px-5 py-7 sm:px-9 sm:py-9 lg:col-span-7" aria-labelledby="dashboard-heading">
          <div className="ss-hero-detail" aria-hidden="true"><span /><span /><span /></div>
          <h1 id="dashboard-heading" className="max-w-xl text-pretty text-[2rem] leading-[1.06] font-semibold tracking-[-.045em] text-white sm:text-[2.85rem] xl:text-[3.25rem]">
            Encontre produtos<br className="hidden sm:block" /> para divulgar<span className="text-[#ff845d]">.</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-200 sm:mt-4 sm:text-base">Escolha um produto, prepare sua oferta e compartilhe com seu link de afiliado.</p>
          <button type="button" onClick={() => onNavigateTab("catalogo")} className="ss-primary mt-5 self-start sm:mt-6">
            Explorar catálogo <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </section>
        <section className="ss-panel min-w-0 px-4 py-4 sm:px-5 lg:col-span-5" aria-labelledby="featured-heading">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <h2 id="featured-heading" className="ss-heading">Produtos em destaque</h2>
            <button type="button" onClick={() => onNavigateTab("catalogo")} className="ss-link shrink-0">Ver todos <ArrowUpRight className="size-3.5" aria-hidden="true" /></button>
          </div>
          <ul className="divide-y divide-slate-100">
            {featured.map(product => <li key={product.id}>
              <button type="button" onClick={() => onNavigateTab("divulgacao", product, "automatica")} title={`Preparar divulgação de ${product.name}`}
                className="group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-left motion-safe:transition-colors hover:bg-slate-50 sm:min-h-[3.9rem] sm:py-2">
                <ProductPhoto product={product} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-sm leading-snug font-semibold text-slate-900">{product.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-600">{product.category}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-slate-500 group-hover:text-orange-800" aria-hidden="true" />
              </button>
            </li>)}
          </ul>
        </section>
      </div>

      <section aria-label="Atalhos de criação" className="ss-panel grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {shortcuts.map(({ tab, title, note, Icon }) => <button key={tab} type="button"
          onClick={() => onNavigateTab(tab, undefined, tab === "divulgacao" ? "automatica" : undefined)}
          className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-4 py-3.5 text-left sm:px-5 motion-safe:transition-colors hover:bg-slate-50">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800"><Icon className="size-4" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900">{title}</span><span className="mt-1 block text-xs leading-snug text-slate-600">{note}</span></span>
          <ArrowRight className="size-4 shrink-0 text-slate-500 group-hover:text-orange-800" aria-hidden="true" />
        </button>)}
      </section>

      <section aria-labelledby="overview-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
          <h2 id="overview-heading" className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">Seus resultados</h2>
          <div className="flex flex-wrap items-center gap-2" aria-label="Opções de resultados">
            <label>
              <span className="sr-only">Período dos resultados</span>
              <select value={period} onChange={event => setPeriod(event.target.value as DashboardPeriod)}
                className="min-h-11 max-w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-800">
                {Object.entries(periods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button type="button" className="ss-icon-button" aria-label="Ocultar valores" aria-pressed={hideValues} title={hideValues ? "Mostrar valores" : "Ocultar valores"} onClick={() => setHideValues(value => !value)}>
              {hideValues ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Atualizar resultados" title="Atualizar resultados" className="ss-icon-button" disabled={refreshing} onClick={() => { void refresh(); }}>
              <RefreshCw className={`size-4 ${refreshing ? "motion-safe:animate-spin" : ""}`} aria-hidden="true" />
            </button>
            <span className="sr-only" role="status">{refreshing ? "Atualizando resultados…" : feedback}</span>
          </div>
        </div>
        {issue && <p role="alert" className="text-sm text-red-800">Alguns dados ficaram indisponíveis. Use Atualizar resultados para tentar novamente.</p>}
        <div className="ss-panel">
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            {metrics.map(({ label, value, note, busy }, index) => <div key={label} className={`min-w-0 border-slate-200 px-3 py-4 sm:px-5 ${index % 2 ? "border-l" : ""} ${index > 1 ? "border-t sm:border-t-0" : ""} ${index === 2 ? "sm:border-l" : ""}`}>
              <dt className="text-xs font-semibold text-slate-700 sm:text-sm">{label}</dt>
              <dd className={`ss-metric mt-1 break-words text-lg font-semibold tracking-tight sm:text-[1.65rem] ${index === 0 ? "text-orange-800" : "text-slate-900"}`}>
                {busy ? <span className="inline-block h-5 w-3/4 max-w-24 rounded bg-slate-100 motion-safe:animate-pulse"><span className="sr-only">Carregando</span></span> : value}
              </dd>
              <dd className="mt-1 text-xs leading-snug text-slate-600">{note}</dd>
            </div>)}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-slate-200 px-3 sm:px-5">
            {showBalance && wallet ? <p className="py-2 text-xs text-slate-600">Saldo disponível para saque <strong className="ss-metric ml-1 font-semibold text-slate-900">{moneyText(wallet.available_cents)}</strong></p>
              : <p className="py-2 text-xs text-slate-600">Consulte o saldo e o extrato no Financeiro.</p>}
            <button type="button" className="ss-link" onClick={() => onNavigateTab("financeiro")}>Abrir financeiro <ArrowUpRight className="size-3.5" aria-hidden="true" /></button>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DashboardTrend points={activity.buckets} period={periods[period]} hideValues={hideValues}
            loading={{ comissoes: Boolean(account && rewards?.loading), pedidos: Boolean(account && manual.loading) }}
            error={{ comissoes: Boolean(account && rewards?.error), pedidos: Boolean(account && manual.error) }}
            partial={{ comissoes: commissionPartial, pedidos: orders.length >= 100 }} />
        </div>
        <section className="ss-panel min-w-0 px-4 py-5 sm:p-6 lg:col-span-5" aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="ss-heading">Atividade recente</h2>
          {activity.events.length ? <ul className="mt-3 divide-y divide-slate-100">
            {activity.events.slice(0, 5).map(event => <li key={`${event.kind}-${event.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2.5">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-slate-900">{event.product}</p>
                <p className="mt-1 text-xs text-slate-600">{event.kind === "commission" ? "Comissão de divulgação" : "Pedido"} · {activityDate.format(event.timestamp)}</p>
              </div>
              <div className="max-w-28 text-right">
                <p className="ss-metric break-words text-sm font-semibold text-slate-900">{event.kind === "commission" ? moneyText(event.cents) : `${countText(event.quantity)} un.`}</p>
                <p className="mt-1 text-xs text-slate-600">{event.status}</p>
              </div>
            </li>)}
          </ul> : <p className="mt-4 text-sm leading-relaxed text-slate-600" role={loading ? "status" : undefined}>
            {loading ? "Carregando atividade…" : issue ? "A atividade está temporariamente indisponível." : "Seus pedidos e comissões aparecem aqui quando forem registrados."}
          </p>}
        </section>
      </div>

      <section aria-labelledby="channels-heading" className="ss-panel px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 id="channels-heading" className="ss-heading">Canais de venda</h2>
          <button type="button" className="ss-link" onClick={() => onNavigateTab("conexoes")}>Gerenciar integrações <ArrowUpRight className="size-3.5" aria-hidden="true" /></button>
        </div>
        {integrations.loading || integrations.error ? <p role="status" className="mt-2 text-sm text-slate-600">{integrations.loading ? "Carregando os canais…" : integrations.error}</p> : <ul className="mt-1 grid divide-y divide-slate-100 sm:grid-cols-3 sm:gap-5 sm:divide-y-0">
          {Object.entries(channels).map(([key, label]) => {
            const saved = integrations.connections[key as keyof typeof channels].isConnected;
            return <li key={key} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 py-2.5 text-sm">
              <span className="font-semibold text-slate-900">{label}</span>
              <span className={`text-xs ${saved ? "text-emerald-800" : "text-slate-600"}`}>{saved ? "Conta cadastrada" : "Sem conta cadastrada"}</span>
            </li>;
          })}
        </ul>}
        <p className="text-xs leading-relaxed text-slate-600">O cadastro do canal ajuda a organizar sua operação. Vendas e cliques ainda precisam de dados de origem para aparecer por canal.</p>
      </section>
    </div>
  );
}
