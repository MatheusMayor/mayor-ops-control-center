"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Globe, Inbox, LayoutDashboard, Settings, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: typeof Globe; adminOnly?: boolean; badge?: number };

export function AppSidebar({ isAdmin, unreadAlerts }: { isAdmin: boolean; unreadAlerts: number }) {
  const pathname = usePathname();
  const items: Item[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/paginas", label: "Páginas e links", icon: Globe },
    { href: "/incidentes", label: "Incidentes", icon: AlertTriangle },
    { href: "/seguranca", label: "Segurança", icon: Shield, adminOnly: true, badge: unreadAlerts },
    { href: "/configuracoes", label: "Configurações", icon: Settings, adminOnly: true },
  ];
  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-1.5">
      {items
        .filter((i) => !i.adminOnly || isAdmin)
        .map(({ href, label, icon: Icon, badge }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "icon-hover flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm",
                active ? "bg-[#12285a] text-white shadow-[inset_0_0_0_1px_#2b4c8c]" : "text-[#c7d2e8] hover:bg-[#13234a]",
              )}
            >
              <Icon className="icon size-[18px]" aria-hidden="true" />
              {label}
              {badge ? (
                <span className="ml-auto rounded-full bg-red-900 px-2 py-0.5 text-[11px] font-semibold text-red-200" aria-label={`${badge} alertas novos`}>
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      {/* Fase 2: só o item no menu, sem rota (RF20). */}
      <div className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm text-[#6b7fa6]" aria-disabled="true">
        <Inbox className="size-[18px]" aria-hidden="true" />
        Solicitações
        <span className="ml-auto whitespace-nowrap rounded-full border border-[#2a3b66] px-2 py-0.5 text-[11px] text-ink-subtle">Em breve</span>
      </div>
    </nav>
  );
}
