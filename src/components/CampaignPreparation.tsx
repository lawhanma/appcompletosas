import { useEffect, useRef, useState, type FC } from "react";
import { Copy, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { AffiliateLinkField } from "./AffiliateLinkField";
import { CampaignProfileField } from "./CampaignProfileField";
import { CampaignProgress } from "./CampaignProgress";
import { useDailyMissions } from "../context/DailyMissions";
import { usePromotionRewards } from "../context/PromotionRewards";
import { useCampaignProfile } from "../hooks/useCampaignProfile";
import { validateShopeeProductLink } from "../utils/affiliateLink";
import type { Product } from "../types";

const campaignDurationMs = 64_000;
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
type Offer = { id: string; text: string; profile?: string };

export const CampaignPreparation: FC<{ product: Product; onBusyChange?: (busy: boolean) => void }> = ({ product, onBusyChange }) => {
  const rewards = usePromotionRewards();
  const { record } = useDailyMissions();
  const profilePicker = useCampaignProfile();
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<(Offer & { amount: number }) | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const pending = useRef<Offer | null>(null);
  const locked = useRef(false);
  const live = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const onBusy = useRef(onBusyChange);
  onBusy.current = onBusyChange;

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      window.clearInterval(timer.current);
      if (locked.current) onBusy.current?.(false);
    };
  }, []);

  function finishBusy() {
    locked.current = false;
    if (!live.current) return;
    setBusy(false);
    setProgress(null);
    onBusy.current?.(false);
  }

  function reportFailure(cause: unknown) {
    if (!live.current) return;
    if (cause instanceof Error && cause.message === "campaign_unavailable") {
      pending.current = null;
      setError("Divulgação indisponível no momento.");
      return;
    }
    setError(pending.current ? "Não foi possível concluir. Clique em divulgação automática para tentar novamente." : "Não foi possível iniciar a divulgação. Tente novamente em instantes.");
  }

  async function complete(offer: Offer) {
    try {
      const award = await rewards!.complete(offer.id);
      if (!live.current) return;
      pending.current = null;
      setResult({ ...offer, amount: award.amount_cents });
      record("campaign", offer.id);
    } catch (cause) {
      reportFailure(cause);
    } finally {
      finishBusy();
    }
  }

  async function start() {
    if (locked.current || !rewards) return;
    const validLink = validateShopeeProductLink(link);
    if (!validLink) { setLinkError("Cole o link do produto ou o link de afiliado gerado na Shopee."); return; }
    const profile = profilePicker.optionalProfile();
    if (profilePicker.fieldProps.value && !profile) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setCopyStatus("");
    onBusy.current?.(true);

    if (pending.current) {
      await complete(pending.current);
      return;
    }

    try {
      const id = await rewards.begin(profilePicker.fieldProps.value || null, product.name);
      if (!live.current) return;
      const offer: Offer = { id, text: `${product.name}\nConfira o preço e as condições da oferta: ${validLink}`, profile: profile?.label };
      pending.current = offer;
      setResult(null);
      setProgress(0);
      const startedAt = performance.now();
      timer.current = window.setInterval(() => {
        const elapsed = performance.now() - startedAt;
        if (elapsed < campaignDurationMs) {
          setProgress(Math.floor(elapsed * 100 / campaignDurationMs));
          return;
        }
        window.clearInterval(timer.current);
        timer.current = undefined;
        setProgress(100);
        void complete(offer);
      }, 250);
    } catch (cause) {
      reportFailure(cause);
      finishBusy();
    }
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
      <form noValidate onSubmit={event => { event.preventDefault(); void start(); }} className="space-y-3">
        <p className="text-sm text-slate-600">Prepare a oferta com seu link e escolha onde compartilhar.</p>
        <CampaignProfileField {...profilePicker.fieldProps} onChange={value => { profilePicker.fieldProps.onChange(value); setResult(null); }} disabled={busy || !!pending.current} />
        <AffiliateLinkField value={link} onChange={value => { setLink(value); setLinkError(""); setResult(null); }} error={linkError} disabled={busy || !!pending.current} />
        <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
          {busy ? "Preparando oferta…" : "Divulgação automática"}
        </button>
        {error && <p role="status" className="text-sm text-slate-700">{error}</p>}
      </form>

      {(progress !== null || result) && <CampaignProgress progress={progress ?? 100} completed={!!result} productName={product.name} />}
      {result && (
        <section aria-label="Oferta pronta" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 role="status" className="font-semibold text-slate-900">Oferta pronta para compartilhar</h3>
          {result.profile && <p className="text-sm text-slate-600">{result.profile}</p>}
          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-emerald-100 bg-white px-3 py-2">
              <dt className="text-xs font-medium text-slate-600">Comissão gerada</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-emerald-800">{money.format(result.amount / 100)}</dd>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-white px-3 py-2">
              <dt className="text-xs font-medium text-slate-600">Cliques</dt>
              <dd className="mt-1 text-sm text-slate-700">Sem medição</dd>
            </div>
          </dl>
          <textarea readOnly aria-label="Texto da oferta" rows={4} value={result.text} className="w-full resize-y rounded-lg border border-emerald-200 bg-white p-3 text-sm text-slate-800" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy(result.text)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white"><Copy className="size-4" aria-hidden="true" /> Copiar texto</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(result.text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-700 px-3 text-sm font-semibold text-emerald-800">Abrir WhatsApp <ExternalLink className="size-4" aria-hidden="true" /></a>
          </div>
          {copyStatus && <p role="status" className="text-sm text-slate-700">{copyStatus}</p>}
        </section>
      )}
    </div>
  );
};
