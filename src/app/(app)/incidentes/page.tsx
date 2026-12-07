import type { Metadata } from "next";
import { PageHeader } from "@/components/features/page-header";
import { DemoBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatDuration } from "@/lib/format";
import { requireUser } from "@/server/identity/session";
import { acknowledgeIncidentAction } from "@/server/incidents/actions";
import { listIncidents } from "@/server/monitoring/queries";

export const metadata: Metadata = { title: "Incidentes" };

export default async function IncidentsPage({ searchParams }: PageProps<"/incidentes">) {
  const { tipo, situacao } = await searchParams;
  const user = await requireUser();
  const canAck = user.role !== "leitura";
  const rows = (await listIncidents({ limit: 200 }))
    .filter((i) => !tipo || i.kind === tipo)
    .filter((i) => !situacao || (situacao === "aberto" ? !i.resolved_at : !!i.resolved_at));

  return (
    <>
      <PageHeader title="Incidentes" subtitle={`${rows.length} incidente(s)`} />
      <div className="flex flex-col gap-5 px-8 py-7">
        <form className="flex flex-wrap gap-2">
          <label htmlFor="tipo" className="sr-only">Tipo</label>
          <select id="tipo" name="tipo" defaultValue={typeof tipo === "string" ? tipo : ""} className="h-9 rounded-full border border-[#22345f] bg-surface-1 px-3 text-[13px]">
            <option value="">Todos os tipos</option>
            <option value="HTTP">Disponibilidade</option>
            <option value="CRM">Integração CRM</option>
          </select>
          <label htmlFor="situacao" className="sr-only">Situação</label>
          <select id="situacao" name="situacao" defaultValue={typeof situacao === "string" ? situacao : ""} className="h-9 rounded-full border border-[#22345f] bg-surface-1 px-3 text-[13px]">
            <option value="">Abertos e resolvidos</option>
            <option value="aberto">Abertos</option>
            <option value="resolvido">Resolvidos</option>
          </select>
          <Button type="submit" variant="outline" size="sm">Filtrar</Button>
        </form>
        <div className="rounded-[14px] border border-line bg-surface-1">
          {rows.length === 0 && <p className="px-5 py-8 text-center text-ink-muted">Nenhum incidente.</p>}
          {rows.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3.5 border-t border-line-soft px-5 py-3.5 first:border-t-0">
              <span aria-hidden="true" className={`size-2.5 rounded-full ${i.resolved_at ? "bg-ok" : "bg-danger"}`} />
              <span className="flex flex-[1_1_260px] flex-col gap-0.5">
                <span className="font-semibold">{i.summary} {i.pages?.is_demo && <DemoBadge />}</span>
                <span className="text-xs text-[#8193b8]">{i.pages?.name} · {i.kind === "HTTP" ? "Disponibilidade" : "Integração CRM"} · aberto {formatDateTime(i.opened_at)}</span>
                {i.acknowledged_at && <span className="text-xs text-warn">Em análise{i.ack_note ? `: ${i.ack_note}` : ""}</span>}
              </span>
              <span className="text-xs text-[#c7d2e8]">Duração {formatDuration(i.opened_at, i.resolved_at)}</span>
              <span className={`text-xs font-semibold ${i.resolved_at ? "text-ok" : "text-danger"}`}>{i.resolved_at ? "RESOLVIDO" : "ABERTO"}</span>
              {canAck && !i.resolved_at && !i.acknowledged_at && (
                <form action={acknowledgeIncidentAction} className="flex gap-2">
                  <input type="hidden" name="id" value={i.id} />
                  <label htmlFor={`note-${i.id}`} className="sr-only">Nota</label>
                  <input id={`note-${i.id}`} name="note" maxLength={280} placeholder="Nota (opcional)" className="h-9 w-44 rounded-lg border border-[#22345f] bg-[#071029] px-2.5 text-[13px]" />
                  <Button type="submit" variant="outline" size="sm">Reconhecer</Button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
