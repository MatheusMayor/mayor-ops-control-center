import { severity, type CrmStatus, type HttpStatus } from "./status";

export type PageSummary = {
  http_status: HttpStatus;
  crm_status: CrmStatus;
  is_demo: boolean;
  active: boolean;
};

export type Kpis = {
  total: number;
  online: number;
  degraded: number;
  offline: number;
  crmActive: number;
  crmFailing: number;
  crmStalled: number;
  demoExcluded: number;
};

/** KPIs da home. Páginas DEMO ficam fora, a menos que includeDemo seja true (RF12, RF17). */
export function computeKpis(pages: PageSummary[], includeDemo = false): Kpis {
  const counted = pages.filter((p) => p.active && (includeDemo || !p.is_demo));
  const by = (f: (p: PageSummary) => boolean) => counted.filter(f).length;
  return {
    total: counted.length,
    online: by((p) => p.http_status === "ONLINE" || p.http_status === "DEGRADADO"),
    degraded: by((p) => p.http_status === "DEGRADADO"),
    offline: by((p) => p.http_status === "OFFLINE"),
    crmActive: by((p) => p.crm_status === "ATIVA"),
    crmFailing: by((p) => p.crm_status === "FALHA"),
    crmStalled: by((p) => p.crm_status === "SEM_ENVIOS"),
    demoExcluded: includeDemo ? 0 : pages.filter((p) => p.active && p.is_demo).length,
  };
}

/** Problema em linguagem simples, para a visão de visitantes (sem siglas nem códigos). */
export type SimpleIssue = "Fora do ar" | "Automação com erro" | "Site lento" | "Automação sem envios";

/** Uma linha por página com problema, da mais grave para a menos grave. */
export function simpleIssues<T extends PageSummary & { id: string; name: string }>(
  pages: T[],
  includeDemo = false,
): { page: T; issue: SimpleIssue }[] {
  const ISSUE: Record<number, SimpleIssue> = {
    0: "Fora do ar",
    1: "Automação com erro",
    2: "Site lento",
    3: "Automação sem envios",
  };
  return pages
    .filter((p) => p.active && (includeDemo || !p.is_demo))
    .map((page) => ({ page, s: severity(page.http_status, page.crm_status) }))
    .filter((x): x is { page: T; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.page.name.localeCompare(b.page.name, "pt-BR"))
    .map(({ page, s }) => ({ page, issue: ISSUE[s] as SimpleIssue }));
}
