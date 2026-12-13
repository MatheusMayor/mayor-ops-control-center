import type { Metadata } from "next";
import Link from "next/link";
import { KpiCard } from "@/components/features/kpi-card";
import { PageHeader } from "@/components/features/page-header";
import { CrmBadge, DemoBadge, HttpBadge } from "@/components/features/status-badge";
import { UptimeStrip } from "@/components/features/uptime-strip";
import { Card, CardTitle } from "@/components/ui/card";
import { LayoutGrid, Rows3 } from "lucide-react";
import { SimpleDashboard } from "@/components/features/simple-dashboard";
import { computeKpis, simpleIssues } from "@/domain/kpis";
import { severity } from "@/domain/status";
import { formatDuration, formatRelative } from "@/lib/format";
import { requireUser } from "@/server/identity/session";
import { availabilityStrip, confirmedSubmissions24h, listIncidents, listPages } from "@/server/monitoring/queries";

export const metadata: Metadata = { title: "Monitoramento" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { demo, erro, visao } = await searchParams;
  const includeDemo = demo === "1";
  const user = await requireUser();
  // Papel leitura (visitantes) vê sempre a visão simples; admin e operador podem alternar.
  const simple = user.role === "leitura" || visao === "simples";

  if (simple) {
    const pages = await listPages();
    const kpis = computeKpis(pages, includeDemo);
    const issues = simpleIssues(pages, includeDemo).map(({ page, issue }) => ({ id: page.id, name: page.name, issue }));
    const lastCheck = pages.map((p) => p.last_checked_at).filter(Boolean).sort().at(-1) ?? null;
    return (
      <>
        <PageHeader
          title="Visão geral"
          subtitle={<>Atualizado {formatRelative(lastCheck)}{includeDemo && <> · <span className="text-demo">incluindo dados DEMO</span></>}</>}
          actions={user.role !== "leitura" && <ViewToggle simple />}
        />
        <SimpleDashboard kpis={kpis} issues={issues} linkPages />
      </>
    );
  }

  const [pages, incidents, submissions] = await Promise.all([
    listPages(),
    listIncidents({ limit: 5 }),
    confirmedSubmissions24h(includeDemo),
  ]);
  const visible = pages.filter((p) => includeDemo || !p.is_demo);
  const kpis = computeKpis(pages, includeDemo);
  const attention = visible
    .map((p) => ({ p, s: severity(p.http_status, p.crm_status) }))
    .filter((x): x is { p: (typeof visible)[number]; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s);
  const strips = await Promise.all(visible.slice(0, 12).map(async (p) => ({ p, b: await availabilityStrip(p.id, p.latency_threshold_ms) })));
  const lastCheck = visible.map((p) => p.last_checked_at).filter(Boolean).sort().at(-1) ?? null;

  return (
    <>
      <PageHeader
        title="Monitoramento"
        subtitle={
          <>
            Última verificação {formatRelative(lastCheck)}
            {includeDemo ? <> · <span className="text-demo">incluindo dados DEMO</span> · <Link href="/dashboard">ver só dados reais</Link></> : kpis.demoExcluded > 0 && <> · {kpis.demoExcluded} página(s) DEMO fora dos números · <Link href="/dashboard?demo=1" className="text-sky-300 underline">mostrar DEMO</Link></>}
          </>
        }
        actions={<ViewToggle simple={false} />}
      />
      <div className="flex flex-col gap-6 px-8 py-7">
        {erro === "sem-permissao" && <p role="alert" className="text-[13px] text-warn">Você não tem permissão para acessar aquela área.</p>}
        <section aria-label="Indicadores" className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          <KpiCard label="Páginas cadastradas" value={kpis.total} />
          <KpiCard label="Online" value={kpis.online} hint={kpis.degraded ? `${kpis.degraded} lenta(s)` : undefined} tone="text-ok" />
          <KpiCard label="Offline" value={kpis.offline} tone="text-danger" />
          <KpiCard label="Integrações ativas" value={kpis.crmActive} tone="text-ok" />
          <KpiCard label="Integrações com falha" value={kpis.crmFailing} tone="text-danger" />
          <KpiCard label="Envios confirmados 24 h" value={submissions} hint="negócios criados no Clint" tone="text-sky-300" />
        </section>

        <div className="flex flex-wrap gap-5">
          <Card className="flex min-w-0 flex-[2_1_520px] flex-col gap-3.5">
            <CardTitle>Atenção agora</CardTitle>
            {attention.length === 0 ? (
              <p className="text-ink-muted">Nenhuma página com problema.</p>
            ) : (
              attention.map(({ p }) => (
                <Link key={p.id} href={`/paginas/${p.id}`} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line-soft p-3 hover:bg-[#0f1c3d]">
                  <span className="flex flex-[1_1_200px] flex-col gap-0.5">
                    <span className="font-semibold">{p.name} {p.is_demo && <DemoBadge />}</span>
                    <span className="font-mono text-xs text-ink-subtle">{p.url}</span>
                  </span>
                  <HttpBadge status={p.http_status} />
                  <CrmBadge status={p.crm_status} />
                </Link>
              ))
            )}
          </Card>
          <Card className="flex min-w-0 flex-[1_1_300px] flex-col gap-3">
            <CardTitle>Últimos incidentes</CardTitle>
            {incidents.length === 0 && <p className="text-ink-muted">Nenhum incidente registrado.</p>}
            {incidents.map((i) => (
              <div key={i.id} className="flex items-start gap-2.5">
                <span aria-hidden="true" className={`mt-1.5 size-2 flex-none rounded-full ${i.resolved_at ? "bg-ok" : "bg-danger"}`} />
                <span className="flex flex-col gap-0.5">
                  <span>{i.summary}</span>
                  <span className="text-xs text-[#8193b8]">
                    {i.resolved_at ? "Resolvido" : "Aberto"} · {formatDuration(i.opened_at, i.resolved_at)}
                  </span>
                </span>
              </div>
            ))}
          </Card>
        </div>

        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap justify-between gap-2">
            <CardTitle>Disponibilidade nas últimas 24 h</CardTitle>
            <span className="text-xs text-[#8193b8]">cada bloco = 1 hora · verde no ar · âmbar lenta · vermelho fora · cinza sem verificação</span>
          </div>
          {strips.length === 0 && <p className="text-ink-muted">Cadastre páginas em Configurações para começar.</p>}
          {strips.map(({ p, b }) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3">
              <span className="w-56 truncate text-[13px]">{p.name}</span>
              <div className="min-w-[240px] flex-1"><UptimeStrip buckets={b} /></div>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}

function ViewToggle({ simple }: { simple: boolean }) {
  const Icon = simple ? LayoutGrid : Rows3;
  return (
    <Link
      href={simple ? "/dashboard" : "/dashboard?visao=simples"}
      className="icon-hover inline-flex items-center gap-2 rounded-[10px] border border-line bg-surface-1/80 px-3.5 py-2 text-[13px] text-ink-muted hover:border-[#2b4c8c] hover:text-ink"
    >
      <Icon aria-hidden="true" className="icon size-4" />
      {simple ? "Visão completa" : "Visão simples"}
    </Link>
  );
}
