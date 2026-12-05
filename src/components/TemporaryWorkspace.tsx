import { useEffect, useState } from "react";
import { ArrowUpRight, Copy } from "lucide-react";
import { PRODUCTS } from "../data/mockData";
import { validateAffiliateLink } from "../utils/affiliateLink";
import { getWorkingShopeeUrl } from "../utils/shopee";
import { CampaignProductPicker } from "./CampaignProductPicker";
import { ShopSellLogo } from "./ShopSellLogo";

const guestProducts = PRODUCTS.filter(product => product.category === "Utilidades");

export function TemporaryWorkspace() {
  const [active, setActive] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/temporary-access", { signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) setActive(response.ok);
    }).catch(() => {
      if (!controller.signal.aborted) setActive(false);
    });
    return () => controller.abort();
  }, []);

  if (active === null) return <p role="status" className="p-6">Verificando seu acesso…</p>;
  if (!active) return <a href="/" className="inline-block p-6 underline">Voltar ao login e informar o código de compra</a>;
  return <AccessWorkspace />;
}

function AccessWorkspace() {
  const [selectedId, setSelectedId] = useState(guestProducts[0]?.id);
  const [link, setLink] = useState("");
  const [status, setStatus] = useState("");
  const product = guestProducts.find(item => item.id === selectedId);
  const affiliateLink = validateAffiliateLink(link);
  const offer = product && affiliateLink
    ? `${product.name}\nConfira o preço e as condições da oferta: ${affiliateLink}`
    : "";

  async function copyOffer() {
    try {
      await navigator.clipboard.writeText(offer);
      setStatus("Texto copiado.");
    } catch {
      setStatus("Selecione o texto e copie manualmente.");
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <ShopSellLogo />
          <a href="/" className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-4 text-sm font-semibold hover:bg-slate-50">Entrar na conta</a>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-2xl bg-slate-900 p-5 text-white sm:p-7">
          <h1 className="text-2xl font-bold">Acesso temporário</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">Explore o catálogo de utilidades e prepare sua divulgação no navegador. Perfis, comissões, pedidos e saques ficam na sua conta.</p>
        </section>
        {product ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <CampaignProductPicker products={guestProducts} selectedProduct={product} onSelect={item => { setSelectedId(item.id); setLink(""); setStatus(""); }} />
            <section aria-labelledby="guest-offer" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="guest-offer" className="text-lg font-semibold">Preparar divulgação</h2>
              <a href={getWorkingShopeeUrl(product)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-800 underline underline-offset-4">
                Ver produto na Shopee <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
              <label className="block space-y-1 text-sm font-medium">
                <span>Seu link de afiliado</span>
                <input type="url" value={link} onChange={event => { setLink(event.target.value); setStatus(""); }} placeholder="https://…" className="block min-h-11 w-full rounded-lg border border-slate-300 px-3" />
              </label>
              {link.trim() && !affiliateLink && <p className="text-sm text-red-700">Cole um link válido começando com https:// ou http://.</p>}
              {offer && (
                <div className="space-y-3">
                  <textarea aria-label="Texto da oferta" readOnly value={offer} rows={4} className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm" />
                  <button type="button" onClick={copyOffer} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700"><Copy className="size-4" aria-hidden="true" />Copiar texto</button>
                  <p role="status" className="text-sm text-slate-600">{status}</p>
                </div>
              )}
            </section>
          </div>
        ) : <p role="status">Nenhum produto disponível no catálogo.</p>}
      </main>
    </div>
  );
}
