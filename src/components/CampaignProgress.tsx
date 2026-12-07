import { Check, LoaderCircle } from "lucide-react";

const channels = [
  { name: "Instagram", logo: "/social/instagram.svg" },
  { name: "Facebook", logo: "/social/facebook.svg" },
  { name: "WhatsApp", logo: "/social/whatsapp.svg" },
  { name: "TikTok", logo: "/social/tiktok.svg" },
  { name: "Kwai", logo: "/social/kwai.svg" },
  { name: "X", logo: "/social/x.svg" },
];

export function CampaignProgress({ progress, productName, completed }: { progress: number; productName: string; completed: boolean }) {
  const activeIndex = Math.floor(progress * channels.length / 100);
  const channel = channels[activeIndex];

  return (
    <section aria-label="Preparação da divulgação" className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-4 text-white shadow-lg sm:p-5">
      <header className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${completed ? "bg-emerald-400/15 text-emerald-300" : "bg-orange-400/15 text-orange-300"}`}>
          {completed ? <Check className="size-5" aria-hidden="true" /> : <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <h3 role="status" className="text-base font-semibold sm:text-lg">
            {completed ? "Preparação concluída" : channel ? `Preparando publicação para ${channel.name}` : "Finalizando a preparação"}
          </h3>
          <p className="break-words text-sm text-slate-300">{productName}</p>
        </div>
      </header>
      <div role="progressbar" aria-label="Progresso da preparação" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 ${completed ? "bg-emerald-400" : "bg-orange-400"}`} style={{ width: `${progress}%` }} />
      </div>
      <ol aria-label="Redes sociais" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {channels.map(({ name, logo }, index) => {
          const current = index === activeIndex;
          const done = index < activeIndex;
          return (
            <li key={name} title={name} aria-current={current ? "step" : undefined} className={`relative grid h-11 min-w-0 place-items-center rounded-xl border motion-safe:transition-colors ${current ? "border-orange-300 bg-orange-500 ring-2 ring-orange-400/30" : done ? "border-emerald-800 bg-emerald-950" : "border-slate-700 bg-slate-900"}`}>
              <img src={logo} alt="" width={24} height={24} className="size-6 rounded-md bg-white p-1 object-contain" />
              <span className="sr-only">{name} — {current ? "Em preparação" : done ? "Preparação concluída" : "Na fila"}</span>
              {done && <Check className="absolute -right-0.5 -top-0.5 size-4 rounded-full bg-emerald-400 p-0.5 text-slate-950" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
