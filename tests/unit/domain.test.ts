import { describe, expect, it } from "vitest";
import { computeKpis, type PageSummary } from "@/domain/kpis";
import { CRM_META, HTTP_META, severity } from "@/domain/status";

const page = (over: Partial<PageSummary>): PageSummary => ({
  http_status: "ONLINE",
  crm_status: "ATIVA",
  is_demo: false,
  active: true,
  ...over,
});

describe("computeKpis", () => {
  const pages = [
    page({}),
    page({ http_status: "DEGRADADO", crm_status: "SEM_ENVIOS" }),
    page({ http_status: "OFFLINE", crm_status: "FALHA" }),
    page({ http_status: "AGUARDANDO", crm_status: "NAO_CONFIGURADO" }),
    page({ is_demo: true }),
    page({ active: false, http_status: "OFFLINE" }),
  ];

  it("exclui DEMO e páginas inativas por padrão", () => {
    expect(computeKpis(pages)).toEqual({
      total: 4,
      online: 2,
      degraded: 1,
      offline: 1,
      crmActive: 1,
      crmFailing: 1,
      demoExcluded: 1,
    });
  });

  it("inclui DEMO só quando pedido", () => {
    const k = computeKpis(pages, true);
    expect(k.total).toBe(5);
    expect(k.demoExcluded).toBe(0);
  });

  it("lista vazia não quebra", () => {
    expect(computeKpis([]).total).toBe(0);
  });
});

describe("status", () => {
  it("usa os rótulos padrão do brief", () => {
    expect(HTTP_META.AGUARDANDO.label).toBe("AGUARDANDO VERIFICAÇÃO");
    expect(HTTP_META.OFFLINE.label).toBe("OFFLINE");
    expect(CRM_META.ATIVA.label).toBe("INTEGRAÇÃO ATIVA");
    expect(CRM_META.FALHA.label).toBe("INTEGRAÇÃO COM FALHA");
    expect(CRM_META.NAO_CONFIGURADO.label).toBe("NÃO CONFIGURADO");
  });

  it("ordena gravidade: offline > falha CRM > degradado > sem envios", () => {
    expect(severity("OFFLINE", "FALHA")).toBe(0);
    expect(severity("ONLINE", "FALHA")).toBe(1);
    expect(severity("DEGRADADO", "ATIVA")).toBe(2);
    expect(severity("ONLINE", "SEM_ENVIOS")).toBe(3);
    expect(severity("ONLINE", "ATIVA")).toBeNull();
  });
});
