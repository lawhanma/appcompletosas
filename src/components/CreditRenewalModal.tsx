import { useEffect, useRef, type FC } from "react";
import { createPortal } from "react-dom";
import { Infinity as InfinityIcon, X, Zap } from "lucide-react";

export const UNLIMITED_CHECKOUT_URL = "https://app.cncheckout.com.br/checkout/13MSKFJ0SN6JMK?product=154264";

export const CreditRenewalModal: FC<{ onClose: () => void }> = ({ onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  const content = (
    <dialog
      ref={dialog}
      aria-labelledby="credit-renewal-title"
      aria-describedby="credit-renewal-description"
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65"
    >
      <section className="relative space-y-4 p-5">
        <button type="button" aria-label="Fechar renovação de créditos" onClick={onClose} className="absolute right-2 top-2 grid size-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
          <X className="size-5" aria-hidden="true" />
        </button>
        <header className="space-y-2 pr-7">
          <h2 id="credit-renewal-title" className="text-xl font-bold tracking-tight">Renove seus créditos</h2>
          <p id="credit-renewal-description" className="text-sm text-slate-600">Seus créditos de divulgação acabaram. No momento, apenas os créditos ilimitados estão disponíveis.</p>
        </header>
        <div className="space-y-2 rounded-xl border border-orange-400 bg-orange-50 p-4">
          <InfinityIcon className="size-6 text-orange-600" aria-hidden="true" />
          <h3 className="text-sm font-bold">Créditos ilimitados</h3>
          <p className="text-2xl font-bold"><span className="text-xs">R$ </span>64,90</p>
          <p className="text-xs text-slate-600">Divulgue sem limite de créditos.</p>
          <a href={UNLIMITED_CHECKOUT_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center rounded-xl bg-orange-600 px-3 text-sm font-semibold text-white hover:bg-orange-700">Quero ilimitados</a>
        </div>
        <div className="space-y-2 rounded-xl border border-slate-200 p-4">
          <Zap className="size-6 text-orange-600" aria-hidden="true" />
          <h3 className="text-sm font-bold">35 créditos</h3>
          <p className="text-2xl font-bold text-slate-500 line-through"><span className="text-xs">R$ </span>34,90</p>
          <p className="text-xs text-slate-600">Renove com 35 créditos para suas divulgações.</p>
          <p className="text-xs font-medium text-slate-700">Indisponível. Apenas os créditos ilimitados estão disponíveis por R$ 64,90.</p>
          <a href={UNLIMITED_CHECKOUT_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Ir para ilimitados · R$ 64,90</a>
        </div>
        <p className="text-xs text-slate-600">Use o e-mail da sua conta no checkout. Os créditos são liberados após a equipe confirmar o pagamento.</p>
      </section>
    </dialog>
  );
  return typeof document === "undefined" ? content : createPortal(content, document.body);
};
