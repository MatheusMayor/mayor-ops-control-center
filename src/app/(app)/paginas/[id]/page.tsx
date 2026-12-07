import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/features/page-header";
import { CrmBadge, DemoBadge, HttpBadge } from "@/components/features/status-badge";
import { UptimeStrip } from "@/components/features/uptime-strip";
import { Card } from "@/components/ui/card";
import { formatDateTime, formatDuration, formatLatency, formatRelative } from "@/lib/format";
import { availabilityStrip, getPage, listIncidents } from "@/server/monitoring/queries";
import { z } from "zod";

export const metadata: Metadata = { title: "Detalhe da página" };

export default async function PageDetail({ params }: PageProps<"/paginas/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const page = await getPage(id);
  if (!page) notFound();
  const [strip, incidents] = await Promise.all([availabilityStrip(page.id, page.latency_threshold_ms), listIncidents({ pageId: page.id, limit: 50 })]);
  const checked = strip.filter((b) => b.state !== "none");
  const uptime = checked.length ? Math.round((checked.filter((b) => b.state !== "down").length / checked.length) * 1000) / 10 : null;

  return (
    <>
      <PageHeader title={page.name} subtitle={<span className="font-mono">{page.url} · {page.clients?.name}</span>} actions={page.is_demo ? <DemoBadge /> : undefined} />
      <div className="flex flex-col gap-5 px-8 py-7">
        <Link href="/paginas" className="icon-hover flex w-fit items-center gap-1.5 text-sky-300">
          <ChevronLeft className="icon size-4" aria-hidden="true" /> Voltar para Páginas e links
        </Link>
        <div className="flex flex-wrap gap-5">
          <Card className="flex flex-[1_1_360px] flex-col gap-3.5">
            <div className="flex items-center justify-between"><h2 className="text-[15px] font-semibold">Disponibilidade da página</h2><HttpBadge status={page.http_status} /></div>
            <dl className="grid grid-cols-3 gap-3">
              <div><dt className="text-xs text-ink-muted">HTTP</dt><dd className="font-mono text-lg">{page.last_status_code ?? "—"}</dd></div>
              <div><dt className="text-xs text-ink-muted">Latência</dt><dd className="font-mono text-lg">{formatLatency(page.last_latency_ms)}</dd></div>
              <div><dt className="text-xs text-ink-muted">24 h</dt><dd className="font-mono text-lg">{uptime === null ? "—" : `${String(uptime).replace(".", ",")}%`}</dd></div>
            </dl>
            <UptimeStrip buckets={strip} tall />
            <span className="text-xs text-[#8193b8]">Última verificação: {formatDateTime(page.last_checked_at)} ({formatRelative(page.last_checked_at)}) · limite de lentidão {formatLatency(page.latency_threshold_ms)}</span>
          </Card>
          <Card className="flex flex-[1_1_360px] flex-col gap-3.5">
            <div className="flex items-center justify-between"><h2 className="text-[15px] font-semibold">Integração com o Clint</h2><CrmBadge status={page.crm_status} /></div>
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="text-xs text-ink-muted">Último envio confirmado</dt><dd className="text-base">{formatDateTime(page.last_confirmed_submission_at)}</dd></div>
              <div><dt className="text-xs text-ink-muted">Janela esperada</dt><dd className="text-base">{page.expected_window_hours} h</dd></div>
            </dl>
            <span className="text-xs text-[#8193b8]">
              {page.clint_origin_id ? <>Origem do Clint: <code className="font-mono">{page.clint_origin_id}</code> · conciliação só leitura</> : "Sem origem do Clint vinculada."}
            </span>
          </Card>
        </div>
        <Card className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">Histórico de incidentes</h2>
          {incidents.length === 0 && <p className="text-ink-muted">Nenhum incidente nesta página.</p>}
          {incidents.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-3 first:border-t-0 first:pt-0">
              <span className="flex-[1_1_240px]">{i.summary}</span>
              <span className="text-xs text-[#8193b8]">{i.kind === "HTTP" ? "Disponibilidade" : "Integração CRM"} · {formatDateTime(i.opened_at)} · {formatDuration(i.opened_at, i.resolved_at)}</span>
              <span className={`text-xs font-semibold ${i.resolved_at ? "text-ok" : "text-danger"}`}>{i.resolved_at ? "RESOLVIDO" : "ABERTO"}</span>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
