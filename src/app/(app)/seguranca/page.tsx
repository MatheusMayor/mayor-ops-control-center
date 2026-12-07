import type { Metadata } from "next";
import { PageHeader } from "@/components/features/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/server/identity/session";
import { markAlertsReadAction, unblockAction } from "@/server/security/actions";

export const metadata: Metadata = { title: "Segurança" };

export default async function SecurityPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const [{ data: alerts }, { data: blocks }] = await Promise.all([
    supabase.from("security_alerts").select("id, kind, email_masked, ip, attempts, read_at, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("login_blocks").select("id, kind, label, blocked_until").is("unblocked_at", null).gt("blocked_until", nowIso).order("blocked_until", { ascending: false }),
  ]);
  const unread = (alerts ?? []).filter((a) => !a.read_at).length;

  return (
    <>
      <PageHeader title="Segurança" subtitle="Tentativas de login, bloqueios e alertas (bloqueio após 6 tentativas, por 30 minutos)" />
      <div className="flex flex-wrap gap-5 px-8 py-7">
        <Card className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Alertas de login</CardTitle>
            {unread > 0 && (
              <form action={markAlertsReadAction}><Button type="submit" variant="outline" size="sm">Marcar {unread} como lidos</Button></form>
            )}
          </div>
          {(alerts ?? []).length === 0 && <p className="text-ink-muted">Nenhum alerta.</p>}
          {(alerts ?? []).map((a) => (
            <div key={a.id} className={`flex flex-wrap items-center gap-3 rounded-[10px] border p-3 ${a.kind === "BLOQUEIO" ? "border-red-900" : "border-amber-900"} ${a.read_at ? "opacity-60" : ""}`}>
              <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${a.kind === "BLOQUEIO" ? "border-danger/35 bg-danger/12 text-danger" : "border-warn/35 bg-warn/12 text-warn"}`}>
                {a.kind === "BLOQUEIO" ? "BLOQUEIO" : `${a.attempts} FALHAS`}
              </span>
              <span className="flex flex-[1_1_240px] flex-col gap-0.5">
                <span>{a.kind === "BLOQUEIO" ? `Bloqueio após ${a.attempts} tentativas` : `${a.attempts} senhas erradas seguidas`}</span>
                <span className="font-mono text-xs text-ink-subtle">{a.email_masked} · IP {a.ip ?? "desconhecido"} · {formatDateTime(a.created_at)}</span>
              </span>
            </div>
          ))}
        </Card>
        <Card className="flex min-w-0 flex-[1_1_300px] flex-col gap-3">
          <CardTitle>Bloqueios ativos</CardTitle>
          {(blocks ?? []).length === 0 && <p className="text-ink-muted">Nenhum bloqueio ativo.</p>}
          {(blocks ?? []).map((b) => (
            <div key={b.id} className="flex flex-col gap-1.5 rounded-[10px] border border-red-900 p-3">
              <span className="font-semibold">{b.kind === "EMAIL" ? `Conta ${b.label}` : `IP ${b.label}`}</span>
              <span className="text-xs text-red-300">Libera em {formatDateTime(b.blocked_until)}</span>
              <form action={unblockAction}>
                <input type="hidden" name="id" value={b.id} />
                <Button type="submit" variant="outline" size="sm" className="mt-1">Desbloquear agora</Button>
              </form>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
