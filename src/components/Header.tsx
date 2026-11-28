import { useRef } from "react";
import { Bell, Film, Link2, PanelLeft, UserRound } from "lucide-react";
import type { NavTab } from "../types";
import type { ConnectionsStore } from "../hooks/useChannelConnections";
import { usePromotionRewards } from "../context/PromotionRewards";
import { ShopSellLogo } from "./ShopSellLogo";

export const workspacePages: Record<NavTab, string> = {
  dashboard: "Início", catalogo: "Catálogo", divulgacao: "Divulgação", "gerar-videos": "Vídeo com IA",
  perfis: "Meus perfis", missoes: "Missões diárias", financeiro: "Financeiro",
  conexoes: "Integrações", pedidos: "Pedidos", perfil: "Perfil",
};

export function Header({ onToggleSidebar, expanded, activeTab, onNavigateTab, integrations }: {
  onToggleSidebar: () => void;
  expanded: boolean;
  activeTab: NavTab;
  onNavigateTab: (tab: NavTab) => void;
  integrations: ConnectionsStore;
}) {
  const rewards = usePromotionRewards();
  const notification = useRef<HTMLDetailsElement>(null);
  const latest = rewards?.wallet.items.find(item => item.amount_cents > 0);
  const saved = Object.values(integrations.connections).filter(connection => connection.isConnected).length;
  const status = integrations.loading ? "Consultando contas" : integrations.error ? "Status indisponível" :
    saved === 0 ? "Nenhuma conta cadastrada" : saved === 1 ? "1 conta cadastrada" : `${saved} contas cadastradas`;

  return (
    <header className="ss-toolbar relative z-20 flex h-15 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button type="button" className="ss-icon-button ss-icon-plain" onClick={onToggleSidebar}
          title="Alternar barra lateral" aria-label="Alternar barra lateral" aria-controls="workspace-sidebar" aria-expanded={expanded}>
          <PanelLeft className="size-[18px]" aria-hidden="true" />
        </button>
        <span className="md:hidden"><ShopSellLogo iconOnly /></span>
        <span className="hidden h-5 w-px bg-slate-200 md:block" aria-hidden="true" />
        <span className="truncate text-sm font-semibold text-slate-900">{workspacePages[activeTab]}</span>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
        <button type="button" onClick={() => onNavigateTab("conexoes")} title={status} className="ss-link ss-integration-status">
          <Link2 className="size-4" aria-hidden="true" /><span>Integrações</span>
          <span className="hidden text-xs font-normal text-slate-600 lg:inline">· {status}</span>
        </button>
        {activeTab !== "dashboard" && activeTab !== "gerar-videos" && (
          <button type="button" onClick={() => onNavigateTab("gerar-videos")} className="ss-secondary ss-create-video">
            <Film className="size-4" aria-hidden="true" /> Criar vídeo
          </button>
        )}
        <details ref={notification} className="relative" onKeyDown={event => {
          if (event.key === "Escape" && notification.current?.open) {
            notification.current.open = false;
            notification.current.querySelector("summary")?.focus();
          }
        }}>
          <summary className="ss-icon-button ss-icon-plain list-none" aria-label="Notificações" title="Notificações"><Bell className="size-[18px]" aria-hidden="true" /></summary>
          <div className="ss-panel absolute top-[calc(100%+.35rem)] right-[-2.5rem] z-20 w-[min(17rem,calc(100vw-1.5rem))] bg-white px-4 pt-4 pb-2 shadow-md sm:right-0">
            <p className="text-sm font-semibold text-slate-900">Notificações</p>
            <p className="mt-2 break-words text-sm text-slate-600">{rewards?.loading ? "Carregando as comissões…" :
              rewards?.error ? "As comissões estão temporariamente indisponíveis." :
              latest ? `Comissão de divulgação registrada para ${latest.product}.` : "Nenhuma comissão recente."}</p>
            <button type="button" className="ss-link mt-1" onClick={() => {
              if (notification.current) notification.current.open = false;
              onNavigateTab("financeiro");
            }}>Ver no Financeiro</button>
          </div>
        </details>
        <button type="button" aria-label="Abrir perfil" title="Perfil" className="ss-icon-button ss-icon-plain" onClick={() => onNavigateTab("perfil")}>
          <UserRound className="size-[18px]" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
