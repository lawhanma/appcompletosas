import { useEffect, useRef, useState, type FC } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { AffiliateLinkField } from "./AffiliateLinkField";
import { CampaignProfileField } from "./CampaignProfileField";
import { CampaignProgress } from "./CampaignProgress";
import { CreditRenewalModal } from "./CreditRenewalModal";
import { useCloudAccount } from "../context/CloudAccount";
import { useDailyMissions } from "../context/DailyMissions";
import { usePromotionRewards } from "../context/PromotionRewards";
import { useCampaignProfile } from "../hooks/useCampaignProfile";
import { validateAffiliateLink } from "../utils/affiliateLink";
import type { Product } from "../types";

const campaignDurationMs = 64_000;
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
type CampaignResult = { amount: number; testMetrics: { balanceCents: number; clicks: number; sales: number } | null };

export const CampaignPreparation: FC<{ product: Product; onBusyChange?: (busy: boolean) => void }> = ({ product, onBusyChange }) => {
  const account = useCloudAccount();
  const showTestMetrics = account?.isShopGoOwner === true && account.email?.toLowerCase() === "lawcontattk@gmail.com";
  const rewards = usePromotionRewards();
  const { record } = useDailyMissions();
  const profilePicker = useCampaignProfile();
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [error, setError] = useState("");
  const [renewalOpen, setRenewalOpen] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CampaignResult | null>(null);
  const pending = useRef<string | null>(null);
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
      setRenewalOpen(true);
      return;
    }
    setError(pending.current ? "Não foi possível concluir. Clique em divulgação automática para tentar novamente." : "Não foi possível iniciar a divulgação. Tente novamente em instantes.");
  }

  async function complete(campaignId: string) {
    try {
      const award = await rewards!.complete(campaignId);
      if (!live.current) return;
      pending.current = null;
      setResult({
        amount: award.amount_cents,
        testMetrics: showTestMetrics ? {
          balanceCents: 4500 + Math.floor(Math.random() * 2501),
          clicks: 5 + Math.floor(Math.random() * 18),
          sales: 1 + Math.floor(Math.random() * 4),
        } : null,
      });
      record("campaign", campaignId);
      if (award.credits_exhausted) setRenewalOpen(true);
    } catch (cause) {
      reportFailure(cause);
    } finally {
      finishBusy();
    }
  }

  async function start() {
    if (locked.current || !rewards) return;
    if (!validateAffiliateLink(link)) { setLinkError("Cole um link completo, começando com https:// ou http://."); return; }
    const profile = profilePicker.optionalProfile();
    if (profilePicker.fieldProps.value && !profile) return;
    locked.current = true;
    setBusy(true);
    setError("");
    onBusy.current?.(true);

    if (pending.current) {
      await complete(pending.current);
      return;
    }

    try {
      const id = await rewards.begin(profilePicker.fieldProps.value || null, product.name);
      if (!live.current) return;
      pending.current = id;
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
        void complete(id);
      }, 250);
    } catch (cause) {
      reportFailure(cause);
      finishBusy();
    }
  }

  const testMetrics = showTestMetrics ? result?.testMetrics : null;
  return (
    <div className="space-y-4">
      {testMetrics && <p className="text-xs leading-4 text-slate-600 group-data-[campaign-page]:min-[1620px]:absolute group-data-[campaign-page]:min-[1620px]:top-1 group-data-[campaign-page]:min-[1620px]:right-full group-data-[campaign-page]:min-[1620px]:mr-3 group-data-[campaign-page]:min-[1620px]:w-36">Cliques e vendas simulados.</p>}
      <form noValidate onSubmit={event => { event.preventDefault(); void start(); }} className="space-y-3">
        <CampaignProfileField {...profilePicker.fieldProps} onChange={value => { profilePicker.fieldProps.onChange(value); setResult(null); }} disabled={busy || !!pending.current} />
        <AffiliateLinkField allowAnySite value={link} onChange={value => { setLink(value); setLinkError(""); setResult(null); }} error={linkError} disabled={busy || !!pending.current} />
        <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
          {busy ? "Preparando oferta…" : "Divulgação automática"}
        </button>
        {error && <p role="status" className="text-sm text-slate-700">{error}</p>}
      </form>

      {(progress !== null || result) && <CampaignProgress progress={progress ?? 100} completed={!!result} productName={product.name} />}
      {result && (
        <section aria-label="Resultado da divulgação" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 role="status" className="font-semibold text-slate-900">Resultado da divulgação</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm text-slate-600">
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
              <dt className="font-semibold text-emerald-900">{testMetrics ? "Comissão simulada" : "Comissão gerada"}</dt>
              <dd className="text-lg font-bold tabular-nums text-emerald-800">{money.format((testMetrics?.balanceCents ?? result.amount) / 100)}</dd>
            </div>
            <div className="px-1">
              <dt className="text-xs">Cliques</dt>
              <dd className="font-semibold tabular-nums">{testMetrics?.clicks ?? "—"}</dd>
            </div>
            <div className="px-1">
              <dt className="text-xs">Vendas</dt>
              <dd className="font-semibold tabular-nums">{testMetrics?.sales ?? "—"}</dd>
            </div>
          </dl>

        </section>
      )}
      {renewalOpen && <CreditRenewalModal onClose={() => setRenewalOpen(false)} />}
    </div>
  );
};
