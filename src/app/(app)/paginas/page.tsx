import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/features/page-header";
import { CrmBadge, DemoBadge, HttpBadge } from "@/components/features/status-badge";
import { severity } from "@/domain/status";
import { formatDateTime, formatLatency, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { listPages, type PageRow } from "@/server/monitoring/queries";

export const metadata: Metadata = { title: "Páginas e links" };

const FILTERS: { key: string; label: string; match: (p: PageRow) => boolean }[] = [
  { key: "todas", label: "Todas", match: () => true },
  { key: "problema", label: "Com problema", match: (p) => severity(p.http_status, p.crm_status) !== null },
  { key: "online", label: "Online", match: (p) => p.http_status === "ONLINE" },
  { key: "crm", label: "Integração ativa", match: (p) => p.crm_status === "ATIVA" },
  { key: "naoconf", label: "Não configurado", match: (p) => p.crm_status === "NAO_CONFIGURADO" },
];

export default async function PagesPage({ searchParams }: PageProps<"/paginas">) {
  const { filtro, q, cliente } = await searchParams;
  const active = FILTERS.find((f) => f.key === filtro) ?? FILTERS[0]!;
  const term = typeof q === "string" ? q.trim().toLowerCase() : "";
  const all = await listPages();
  const clients = [...new Set(all.map((p) => p.clients?.name).filter((n): n is string => !!n))].sort();
  const rows = all
    .filter(active.match)
    .filter((p) => !term || p.name.toLowerCase().includes(term) || p.url.toLowerCase().includes(term))
    .filter((p) => !cliente || p.clients?.name === cliente);

  return (
    <>
      <PageHeader title="Páginas e links" subtitle={`${rows.length} de ${all.length} página(s)`} />
      <div className="flex flex-col gap-5 px-8 py-7">
        <form className="flex flex-wrap items-center gap-2" role="search">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              name="filtro"
              value={f.key}
              className={cn(
                "h-9 cursor-pointer rounded-full border px-3.5 text-[13px]",
                f.key === active.key ? "border-blue-500 bg-accent text-white" : "border-[#22345f] bg-surface-1 text-[#c7d2e8]",
              )}
            >
              {f.label}
            </button>
          ))}
          <label htmlFor="q" className="sr-only">Buscar por nome ou URL</label>
          <input id="q" name="q" defaultValue={term} placeholder="Buscar nome ou URL" className="h-9 rounded-full border border-[#22345f] bg-surface-1 px-3.5 text-[13px]" />
          <label htmlFor="cliente" className="sr-only">Cliente</label>
          <select id="cliente" name="cliente" defaultValue={typeof cliente === "string" ? cliente : ""} className="h-9 rounded-full border border-[#22345f] bg-surface-1 px-3 text-[13px]">
            <option value="">Todos os clientes</option>
            {clients.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </form>

        <div className="overflow-x-auto rounded-[14px] border border-line bg-surface-1">
          <table className="w-full min-w-[1000px] border-collapse text-[13px]">
            <thead>
              <tr className="text-left text-xs text-ink-muted">
                {["Página", "Cliente", "HTTP", "Disponibilidade", "Latência", "Última verificação", "Integração CRM", "Último envio confirmado"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-medium first:pl-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-line-soft hover:bg-[#0f1c3d]">
                  <td className="px-4 py-3">
                    <Link href={`/paginas/${p.id}`} className="flex flex-col gap-0.5">
                      <span className="font-semibold">{p.name} {p.is_demo && <DemoBadge />}</span>
                      <span className="font-mono text-xs text-ink-subtle">{p.url}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-[#c7d2e8]">{p.clients?.name ?? "—"}</td>
                  <td className="px-3 py-3 font-mono">{p.last_status_code ?? "—"}</td>
                  <td className="px-3 py-3"><HttpBadge status={p.http_status} /></td>
                  <td className="px-3 py-3 font-mono">{formatLatency(p.last_latency_ms)}</td>
                  <td className="px-3 py-3 text-[#c7d2e8]" title={formatDateTime(p.last_checked_at)}>{formatRelative(p.last_checked_at)}</td>
                  <td className="px-3 py-3"><CrmBadge status={p.crm_status} /></td>
                  <td className="px-3 py-3 text-[#c7d2e8]">{formatDateTime(p.last_confirmed_submission_at)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-ink-muted">Nenhuma página encontrada.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
