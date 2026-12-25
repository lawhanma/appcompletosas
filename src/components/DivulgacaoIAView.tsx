import { useEffect, useState } from "react";
import { Film, Megaphone, Users } from "lucide-react";
import type { Product } from "../types";
import { PRODUCTS } from "../data/mockData";
import { useCloudAccount } from "../context/CloudAccount";
import { CampaignPreparation } from "./CampaignPreparation";
import { CampaignProductPicker } from "./CampaignProductPicker";
import { GruposOfertasView } from "./GruposOfertasView";

const tabs = [
  { id: "automatica", label: "Preparar divulgação", Icon: Megaphone },
  { id: "grupos", label: "Grupos de ofertas", Icon: Users },
  { id: "tiktok", label: "TikTok Shop", Icon: Film },
] as const;
type SubTab = typeof tabs[number]["id"];

export function DivulgacaoIAView({ initialProduct, onOpenVideoCreator, defaultSubTab = "automatica" }: {
  initialProduct?: Product | null;
  onOpenVideoCreator?: (product: Product) => void;
  defaultSubTab?: SubTab;
}) {
  const account = useCloudAccount();
  const freePlan = account?.membership.plan === "free";
  const available = freePlan ? PRODUCTS.filter(product => product.category === "Utilidades") : PRODUCTS;
  const [productId, setProductId] = useState(initialProduct?.id);
  const [tab, setTab] = useState<SubTab>(defaultSubTab);
  const [busy, setBusy] = useState(false);
  const product = available.find(item => item.id === productId) ?? available[0];

  useEffect(() => { setTab(defaultSubTab); }, [defaultSubTab]);
  useEffect(() => { if (initialProduct) setProductId(initialProduct.id); }, [initialProduct]);

  if (!product) return <p role="status">Nenhum produto disponível para divulgação.</p>;

  return (
    <div className="space-y-5">
      <nav aria-label="Opções de divulgação" className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={tab === id} disabled={busy && tab !== id} onClick={() => setTab(id)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold disabled:opacity-45 ${tab === id ? "bg-orange-50 text-orange-800" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon className="size-4" aria-hidden="true" />{label}
          </button>
        ))}
      </nav>

      {tab === "automatica" && (
        <div data-campaign-page="" className="group relative grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <CampaignProductPicker products={available} selectedProduct={product} disabled={busy} onSelect={item => setProductId(item.id)} />
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6" aria-labelledby="campaign-title">
            <h2 id="campaign-title" className="mb-3 text-xl font-semibold text-slate-900">Preparar divulgação</h2>
            <CampaignPreparation key={product.id} product={product} onBusyChange={setBusy} />
          </section>
        </div>
      )}

      {tab === "grupos" && <GruposOfertasView initialProduct={product} onOpenVideoCreator={onOpenVideoCreator} />}
      {tab === "tiktok" && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Criativos para o TikTok Shop</h2>
          <p className="text-sm text-slate-600">Prepare o texto da oferta antes de compartilhar no TikTok.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab("automatica")} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-800">Preparar oferta</button>
            {onOpenVideoCreator && <button type="button" onClick={() => onOpenVideoCreator(product)} className="min-h-11 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white">Criar vídeo com IA</button>}
          </div>
        </section>
      )}
    </div>
  );
}
