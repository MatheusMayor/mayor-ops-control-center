import { describe, expect, it } from "vitest";
import {
  ALERT_AT_FAILURES,
  MAX_FAILURES,
  blockedUntil,
  consecutiveFailures,
  evaluateFailure,
  maskEmail,
  remainingAttempts,
} from "@/server/security/login-guard";
import { hashEmail } from "@/server/security/hash";

describe("login-guard (ADR 0003)", () => {
  it("usa 6 tentativas e alerta na 3ª", () => {
    expect(MAX_FAILURES).toBe(6);
    expect(ALERT_AT_FAILURES).toBe(3);
  });

  it("não bloqueia nem alerta nas 2 primeiras falhas", () => {
    for (const n of [1, 2]) {
      expect(evaluateFailure({ emailConsecutiveFailures: n, ipFailuresInWindow: n })).toEqual({
        blockEmail: false,
        blockIp: false,
        alert: null,
      });
    }
  });

  it("alerta FALHAS exatamente na 3ª falha seguida", () => {
    expect(evaluateFailure({ emailConsecutiveFailures: 3, ipFailuresInWindow: 3 }).alert).toBe("FALHAS");
    expect(evaluateFailure({ emailConsecutiveFailures: 4, ipFailuresInWindow: 4 }).alert).toBeNull();
  });

  it("bloqueia o e-mail na 6ª falha seguida", () => {
    const d = evaluateFailure({ emailConsecutiveFailures: 6, ipFailuresInWindow: 1 });
    expect(d).toEqual({ blockEmail: true, blockIp: false, alert: "BLOQUEIO" });
  });

  it("bloqueia o IP com 6 falhas na janela mesmo com e-mails diferentes", () => {
    const d = evaluateFailure({ emailConsecutiveFailures: 1, ipFailuresInWindow: 6 });
    expect(d).toEqual({ blockEmail: false, blockIp: true, alert: "BLOQUEIO" });
  });

  it("conta falhas seguidas até o último sucesso", () => {
    expect(consecutiveFailures([])).toBe(0);
    expect(
      consecutiveFailures([{ success: false }, { success: false }, { success: true }, { success: false }]),
    ).toBe(2);
  });

  it("calcula tentativas restantes sem ficar negativo", () => {
    expect(remainingAttempts(0)).toBe(6);
    expect(remainingAttempts(5)).toBe(1);
    expect(remainingAttempts(9)).toBe(0);
  });

  it("bloqueia por 30 minutos", () => {
    const now = new Date("2026-12-07T12:00:00Z");
    expect(blockedUntil(now).toISOString()).toBe("2026-12-07T12:30:00.000Z");
  });

  it("mascara o e-mail nos alertas", () => {
    expect(maskEmail(" Admin@Empresa.com ")).toBe("ad***@empresa.com");
    expect(maskEmail("sem-arroba")).toBe("***");
  });

  it("normaliza o e-mail antes do hash", () => {
    expect(hashEmail(" A@B.com ")).toBe(hashEmail("a@b.com"));
    expect(hashEmail("a@b.com")).toMatch(/^[0-9a-f]{64}$/);
  });
});
