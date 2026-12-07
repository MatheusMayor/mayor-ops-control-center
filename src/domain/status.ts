export const HTTP_STATUSES = ["AGUARDANDO", "ONLINE", "DEGRADADO", "OFFLINE"] as const;
export type HttpStatus = (typeof HTTP_STATUSES)[number];

export const CRM_STATUSES = ["NAO_CONFIGURADO", "AGUARDANDO", "ATIVA", "SEM_ENVIOS", "FALHA"] as const;
export type CrmStatus = (typeof CRM_STATUSES)[number];

export type Tone = "ok" | "warn" | "danger" | "info" | "neutral";

type StatusMeta = { label: string; symbol: string; tone: Tone };

export const HTTP_META: Record<HttpStatus, StatusMeta> = {
  AGUARDANDO: { label: "AGUARDANDO VERIFICAÇÃO", symbol: "◌", tone: "info" },
  ONLINE: { label: "ONLINE", symbol: "●", tone: "ok" },
  DEGRADADO: { label: "DEGRADADO", symbol: "▲", tone: "warn" },
  OFFLINE: { label: "OFFLINE", symbol: "✕", tone: "danger" },
};

export const CRM_META: Record<CrmStatus, StatusMeta> = {
  NAO_CONFIGURADO: { label: "NÃO CONFIGURADO", symbol: "–", tone: "neutral" },
  AGUARDANDO: { label: "AGUARDANDO VERIFICAÇÃO", symbol: "◌", tone: "info" },
  ATIVA: { label: "INTEGRAÇÃO ATIVA", symbol: "●", tone: "ok" },
  SEM_ENVIOS: { label: "SEM ENVIOS NO PERÍODO", symbol: "▲", tone: "warn" },
  FALHA: { label: "INTEGRAÇÃO COM FALHA", symbol: "✕", tone: "danger" },
};

/** Ordem de gravidade usada no bloco "Atenção agora" (menor = mais grave). */
export function severity(http: HttpStatus, crm: CrmStatus): number | null {
  if (http === "OFFLINE") return 0;
  if (crm === "FALHA") return 1;
  if (http === "DEGRADADO") return 2;
  if (crm === "SEM_ENVIOS") return 3;
  return null;
}
