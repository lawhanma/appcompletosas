import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { AffiliateLinkField } from "./AffiliateLinkField";
import { CampaignProfileField } from "./CampaignProfileField";
import { CreditRenewalModal } from "./CreditRenewalModal";
import { useCampaignProfile } from "../hooks/useCampaignProfile";
import { useFinancial } from "../context/FinancialContext";
import { useDailyMissions } from "../context/DailyMissions";
import { useCloudAccount } from "../context/CloudAccount";
import { CampaignProgress } from "./CampaignProgress";
import { validateAffiliateLink } from "../utils/affiliateLink";
import type { Product } from "../types";

const channels = [
  { name: "Instagram", logo: "/social/instagram.svg" },
  { name: "Facebook", logo: "/social/facebook.svg" },
  { name: "WhatsApp", logo: "/social/whatsapp.svg" },
  { name: "TikTok", logo: "/social/tiktok.svg" },
  { name: "Kwai", logo: "/social/kwai.svg" },
  { name: "X", logo: "/social/x.svg" },
];

const commissionFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const campaignDurationMs = 64_000;

export const CampaignPreparation: React.FC<{ product: Product; onBusyChange?: (busy: boolean) => void }> = ({ product, onBusyChange }) => {
  const { state, hasUnlimitedAiCredits, consumeAiCredit } = useFinancial();
  const { record } = useDailyMissions();
  const presentationAccount = useCloudAccount()?.isShopGoOwner === true;
  const profilePicker = useCampaignProfile();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ text: string; profile?: string; metrics?: { clicks: number; sales: number; commission: number } } | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [renewalOpen, setRenewalOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const unlimitedCampaigns = presentationAccount || hasUnlimitedAiCredits;
  const latest = useRef({ consumeAiCredit, onBusyChange });
  latest.current = { consumeAiCredit, onBusyChange };
  const activeChannel = Math.floor((progress ?? 100) * channels.length / 100);
  const busy = progress !== null;
  const outOfCredits = !unlimitedCampaigns && state.aiCredits <= 0;

  useEffect(() => () => {
    window.clearInterval(timer.current);
    if (timer.current !== undefined) latest.current.onBusyChange?.(false);
  }, []);

  function start() {
    if (timer.current !== undefined) return;
    if (outOfCredits) {
      setRenewalOpen(true);
      return;
    }
    const validLink = validateAffiliateLink(link);
    if (!validLink) {
      setError("Cole um link de afiliado válido, começando com https:// ou http://.");
      return;
    }
    const profile = profilePicker.optionalProfile();
    if (profilePicker.fieldProps.value && !profile) return;
    setResult(null);
    setError("");
    setCopyStatus("");
    setProgress(0);
    latest.current.onBusyChange?.(true);
    const startedAt = performance.now();

    timer.current = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      if (elapsed < campaignDurationMs) {
        setProgress(Math.floor(elapsed * 100 / campaignDurationMs));
        return;
      }
      window.clearInterval(timer.current);
      timer.current = undefined;
      setProgress(null);
      latest.current.onBusyChange?.(false);
      if (!unlimitedCampaigns && !latest.current.consumeAiCredit()) {
        setRenewalOpen(true);
        return;
      }
      setResult({
        text: `${product.name}\nConfira o preço e as condições da oferta: ${validLink}`,
        profile: profile?.label,
        metrics: presentationAccount ? {
          clicks: 8 + Math.floor(Math.random() * 22),
          sales: 1 + Math.floor(Math.random() * 4),
          commission: (3300 + Math.floor(Math.random() * 2101)) / 100,
        } : undefined,
      });
      record("campaign", `${product.id}:${Date.now()}`);
    }, 250);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Texto copiado.");
    } catch {
      setCopyStatus("Selecione o texto acima para copiar manualmente.");
    }
  }

  return (
    <div className="space-y-4">
      <form noValidate onSubmit={event => { event.preventDefault(); start(); }} className="space-y-3">
        <p className="text-sm text-slate-600">Prepare a oferta com seu link e escolha onde compartilhar.</p>
        <CampaignProfileField {...profilePicker.fieldProps} disabled={busy} />
        <AffiliateLinkField value={link} onChange={value => { setLink(value); setError(""); }} error={error} disabled={busy} />
        {presentationAccount && <p className="text-sm font-semibold text-slate-700">Sua inteligência artificial, que publica automaticamente nas redes sociais.</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-600">{unlimitedCampaigns ? "Divulgações ilimitadas" : state.aiCredits === 1 ? "1 crédito disponível" : `${state.aiCredits} créditos disponíveis`}</span>
          <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 stroke-[1.5] motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
            {busy ? "Preparando oferta…" : "Divulgação automática"}
          </button>
        </div>
      </form>

      {presentationAccount && (busy || result) && (
        <section className="space-y-5 rounded-2xl bg-slate-950 p-5 text-white sm:p-6">
          <div className="flex items-center gap-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10">
              {busy ? <Loader2 aria-hidden="true" className="size-6 stroke-[1.5] text-orange-300 motion-safe:animate-spin" /> : <Check aria-hidden="true" className="size-9 text-emerald-400" />}
            </div>
            <div>
              <p className="text-sm text-slate-300">{busy ? `Rede ${activeChannel + 1} de ${channels.length}` : "6 de 6 redes"}</p>
              <h3 role="status" className="text-xl font-bold leading-tight">{busy ? `Publicando no ${channels[activeChannel].name}…` : "Divulgações publicadas"}</h3>
            </div>
          </div>
          <div role="progressbar" aria-label="Progresso da divulgação" aria-valuenow={progress ?? 100} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-orange-400 motion-safe:transition-[width]" style={{ width: `${progress ?? 100}%` }} />
          </div>
          <ol aria-label="Redes sociais" className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {channels.map(({ name, logo }, index) => {
              const current = index === activeChannel;
              const done = index < activeChannel;
              return (
                <li key={name} title={name} aria-current={current ? "step" : undefined} className={`relative grid h-11 min-w-0 place-items-center rounded-xl border motion-safe:transition-colors ${current ? "border-orange-300 bg-orange-500 text-white ring-2 ring-orange-400/40" : done ? "border-emerald-800 bg-emerald-950 text-emerald-300" : "border-slate-700 bg-slate-900 text-slate-400"}`}>
                  <img src={logo} alt="" className="size-6 rounded-md bg-white p-1 object-contain" />
                  <span className="sr-only">{name} — {current ? "Publicando" : done ? "Publicado" : "Na fila"}</span>
                  {done && <Check aria-hidden="true" className="absolute -right-1 -top-1 size-4 rounded-full bg-emerald-400 p-0.5 text-slate-950" />}
                </li>
              );
            })}
          </ol>
          {result?.metrics && (
            <div className="border-t border-white/15 pt-4">
              <h4 className="mb-2 text-sm font-semibold text-slate-300">Resultados demonstrativos da divulgação</h4>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ["Cliques", result.metrics.clicks],
                  ["Vendas", result.metrics.sales],
                  ["Comissão", commissionFormat.format(result.metrics.commission)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-white/10 px-1 py-2">
                    <dt className="text-xs text-slate-300">{label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}
      {!presentationAccount && progress !== null && <CampaignProgress progress={progress} productName={product.name} />}

      {result && !presentationAccount && (
        <section aria-label="Oferta pronta" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 role="status" className="font-semibold text-slate-900">Oferta pronta para compartilhar</h3>
          {result.profile && <p className="text-sm text-slate-600">{result.profile}</p>}
          <textarea readOnly aria-label="Texto da oferta" rows={4} value={result.text} className="w-full resize-y rounded-lg border border-emerald-200 bg-white p-3 text-sm text-slate-800" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy(result.text)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white"><Copy className="size-4" aria-hidden="true" /> Copiar texto</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(result.text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-700 px-3 text-sm font-semibold text-emerald-800">Abrir WhatsApp <ExternalLink className="size-4" aria-hidden="true" /></a>
          </div>
          {copyStatus && <p role="status" className="text-sm text-slate-700">{copyStatus}</p>}
        </section>
      )}
      {renewalOpen && <CreditRenewalModal onClose={() => setRenewalOpen(false)} />}
    </div>
  );
};
