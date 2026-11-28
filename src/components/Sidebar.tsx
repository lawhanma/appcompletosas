import { ClipboardList, Film, House, Link2, LogOut, Megaphone, Package, Target, UserRound, Users, Wallet } from "lucide-react";
import type { NavTab } from "../types";
import { useOrdersAdmin } from "../hooks/useManualOrders";
import { useFinancial } from "../context/FinancialContext";
import { BRAND_NAME } from "../brand";
import { ShopSellLogo } from "./ShopSellLogo";
import { workspacePages } from "./Header";

const discovery = [
  { id: "dashboard", Icon: House }, { id: "catalogo", Icon: Package }, { id: "divulgacao", Icon: Megaphone }, { id: "gerar-videos", Icon: Film },
] as const;
const operation = [
  { id: "missoes", Icon: Target }, { id: "perfis", Icon: Users }, { id: "financeiro", Icon: Wallet }, { id: "conexoes", Icon: Link2 },
] as const;

export function Sidebar({ activeTab, onSelectTab, collapsed, onLogout }: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onLogout: () => void;
}) {
  const { state } = useFinancial();
  const ordersAdmin = useOrdersAdmin();
  const avatar = state.userEmail?.slice(0, 2).toUpperCase() || "AF";
  const groups = [
    { title: "Explorar", items: discovery },
    { title: "Gerenciar", items: ordersAdmin ? [...operation, { id: "pedidos", Icon: ClipboardList } as const] : operation },
  ];

  return (
    <aside id="workspace-sidebar" className={`flex h-full shrink-0 flex-col border-r border-slate-200 bg-white ${collapsed ? "w-[4.25rem]" : "w-56"}`}>
      <div className={`flex h-15 shrink-0 items-center border-b border-slate-200 ${collapsed ? "justify-center" : "px-4"}`}>
        <button type="button" aria-label={`Abrir o catálogo da ${BRAND_NAME}`} onClick={() => onSelectTab("catalogo")} className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg">
          <ShopSellLogo iconOnly={collapsed} />
        </button>
      </div>
      <nav aria-label="Menu da plataforma" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {groups.map(({ title, items }) => <div key={title} className="space-y-1">
          <p className={collapsed ? "sr-only" : "px-3 pt-0.5 pb-1.5 text-[11px] font-semibold text-slate-600"}>{title}</p>
          {items.map(({ id, Icon }) => <button type="button" key={id} title={collapsed ? workspacePages[id] : undefined}
            aria-label={collapsed ? workspacePages[id] : undefined} aria-current={activeTab === id ? "page" : undefined}
            onClick={() => onSelectTab(id)} className={`ss-nav-item ${collapsed ? "justify-center" : "gap-2.5 px-3"}`}>
            <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
            {!collapsed && <span>{workspacePages[id]}</span>}
          </button>)}
        </div>)}
      </nav>
      <div className="space-y-2 border-t border-slate-200 p-2.5">
        <button type="button" onClick={() => onSelectTab("perfil")} aria-label="Perfil" title="Perfil" aria-current={activeTab === "perfil" ? "page" : undefined}
          className={`ss-nav-item ${collapsed ? "justify-center" : "gap-2.5 px-2"}`}>
          {collapsed ? <UserRound size={17} strokeWidth={1.75} aria-hidden="true" /> : <>
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-semibold text-white">{avatar}</span>
            <span className="min-w-0 text-left"><span className="block font-semibold">Perfil</span>{state.userEmail && <span className="block truncate text-xs font-normal text-slate-600">{state.userEmail}</span>}</span>
          </>}
        </button>
        <button type="button" onClick={onLogout} aria-label="Sair da conta" title="Sair da conta" className={`ss-nav-item ${collapsed ? "justify-center" : "gap-2.5 px-3"}`}>
          <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />{!collapsed && <span>Sair da conta</span>}
        </button>
      </div>
    </aside>
  );
}
