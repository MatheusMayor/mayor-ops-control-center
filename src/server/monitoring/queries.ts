import "server-only";
import type { CrmStatus, HttpStatus } from "@/domain/status";
import { createClient } from "@/lib/supabase/server";

export type PageRow = {
  id: string;
  name: string;
  url: string;
  is_demo: boolean;
  active: boolean;
  http_status: HttpStatus;
  crm_status: CrmStatus;
  last_status_code: number | null;
  last_latency_ms: number | null;
  last_checked_at: string | null;
  last_confirmed_submission_at: string | null;
  clint_origin_id: string | null;
  expected_window_hours: number;
  latency_threshold_ms: number;
  client_id: string;
  clients: { name: string } | null;
};

const PAGE_COLUMNS =
  "id, name, url, is_demo, active, http_status, crm_status, last_status_code, last_latency_ms, last_checked_at, last_confirmed_submission_at, clint_origin_id, expected_window_hours, latency_threshold_ms, client_id, clients(name)";

export async function listPages(opts: { includeInactive?: boolean } = {}): Promise<PageRow[]> {
  const supabase = await createClient();
  let q = supabase.from("pages").select(PAGE_COLUMNS).order("name");
  if (!opts.includeInactive) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw new Error("Falha ao carregar páginas");
  return (data ?? []) as unknown as PageRow[];
}

export async function getPage(id: string): Promise<PageRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select(PAGE_COLUMNS).eq("id", id).maybeSingle();
  return (data as unknown as PageRow | null) ?? null;
}

export type IncidentRow = {
  id: string;
  kind: "HTTP" | "CRM";
  opened_at: string;
  resolved_at: string | null;
  summary: string;
  acknowledged_at: string | null;
  ack_note: string | null;
  pages: { id: string; name: string; is_demo: boolean } | null;
};

export async function listIncidents(opts: { pageId?: string; limit?: number } = {}): Promise<IncidentRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("incidents")
    .select("id, kind, opened_at, resolved_at, summary, acknowledged_at, ack_note, pages(id, name, is_demo)")
    .order("opened_at", { ascending: false })
    .limit(opts.limit ?? 100);
  if (opts.pageId) q = q.eq("page_id", opts.pageId);
  const { data, error } = await q;
  if (error) throw new Error("Falha ao carregar incidentes");
  return (data ?? []) as unknown as IncidentRow[];
}

export type HourBucket = { hour: string; state: "ok" | "slow" | "down" | "none" };

/** Disponibilidade das últimas 24 h em blocos de 1 hora, a partir de http_checks reais. */
export async function availabilityStrip(pageId: string, thresholdMs: number): Promise<HourBucket[]> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 24 * 3600_000);
  const { data } = await supabase
    .from("http_checks")
    .select("checked_at, ok, latency_ms")
    .eq("page_id", pageId)
    .gte("checked_at", since.toISOString())
    .order("checked_at");
  const buckets: HourBucket[] = Array.from({ length: 24 }, (_, i) => ({
    hour: new Date(since.getTime() + i * 3600_000).toISOString(),
    state: "none",
  }));
  for (const c of data ?? []) {
    const idx = Math.min(23, Math.floor((new Date(c.checked_at).getTime() - since.getTime()) / 3600_000));
    const b = buckets[idx];
    if (!b) continue;
    const s = !c.ok ? "down" : (c.latency_ms ?? 0) > thresholdMs ? "slow" : "ok";
    const rank = { none: 0, ok: 1, slow: 2, down: 3 } as const;
    if (rank[s] > rank[b.state]) b.state = s;
  }
  return buckets;
}

export async function unreadAlertsCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("security_alerts")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return count ?? 0;
}

/** Negócios confirmados no Clint nas últimas 24 h (soma das conciliações). */
export async function confirmedSubmissions24h(includeDemo: boolean): Promise<number> {
  const supabase = await createClient();
  let q = supabase
    .from("integration_checks")
    .select("deal_count, pages!inner(is_demo)")
    .gte("checked_at", new Date(Date.now() - 24 * 3600_000).toISOString());
  if (!includeDemo) q = q.eq("pages.is_demo", false);
  const { data } = await q;
  return (data ?? []).reduce((sum, r) => sum + (r.deal_count ?? 0), 0);
}
