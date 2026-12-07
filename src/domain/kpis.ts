import type { CrmStatus, HttpStatus } from "./status";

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
    demoExcluded: includeDemo ? 0 : pages.filter((p) => p.active && p.is_demo).length,
  };
}
