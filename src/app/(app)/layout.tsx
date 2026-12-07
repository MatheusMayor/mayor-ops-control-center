import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import { AppSidebar } from "@/components/features/app-sidebar";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/identity/session";
import { unreadAlertsCount } from "@/server/monitoring/queries";
import { signOut } from "../(auth)/login/actions";

const ROLE_LABEL = { admin: "Admin", operador: "Operador", leitura: "Leitura" } as const;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const alerts = isAdmin ? await unreadAlertsCount() : 0;
  const initials = (user.fullName || user.email).slice(0, 2).toUpperCase();
  const env = process.env.NEXT_PUBLIC_APP_ENV ?? "desenvolvimento";

  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="flex w-full flex-col gap-1.5 border-b border-line-soft bg-sidebar px-4 py-6 md:w-64 md:border-b-0 md:border-r">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2 pb-5">
          <span className="flex size-[34px] items-center justify-center rounded-[10px] bg-gradient-to-br from-accent to-accent-2 font-display font-bold text-white" aria-hidden="true">M</span>
          <span className="flex flex-col">
            <span className="font-display text-[15px] font-semibold">Dashboard Mayor</span>
            <span className="text-xs text-ink-subtle">DEV OPS</span>
          </span>
        </Link>
        <AppSidebar isAdmin={isAdmin} unreadAlerts={alerts} />
        <div className="mt-6 flex items-center gap-2.5 px-2 md:mt-auto">
          <span className="flex size-9 items-center justify-center rounded-full bg-blue-900 text-[13px] font-semibold" aria-hidden="true">{initials}</span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px]">{user.fullName || user.email}</span>
            <span className="text-xs text-ink-subtle">{ROLE_LABEL[user.role]}</span>
          </span>
          <form action={signOut} className="ml-auto">
            <Button type="submit" variant="ghost" size="icon" aria-label="Sair">
              <LogOut className="icon size-4" aria-hidden="true" />
            </Button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <div className="flex items-center justify-end gap-2.5 px-8 pt-4">
          <span className="rounded-full border border-[#22345f] bg-[#0b1630] px-2.5 py-1 text-xs capitalize text-ink-muted">{env}</span>
          {isAdmin && (
            <Button asChild variant="outline" size="icon" className="relative">
              <Link href="/seguranca" aria-label={`Alertas de segurança: ${alerts} novos`}>
                <Bell className="icon size-[18px]" aria-hidden="true" />
                {alerts > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">{alerts}</span>
                )}
              </Link>
            </Button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
