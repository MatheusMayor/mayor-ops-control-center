import { describe, expect, it } from "vitest";
import { loginSchema, mfaCodeSchema } from "@/schemas/auth";
import { pageSchema } from "@/schemas/catalog";

const CLIENT = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";

describe("schemas de autenticação", () => {
  it("valida e-mail e senha", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "nao-email", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
  });

  it("código MFA tem 6 dígitos", () => {
    expect(mfaCodeSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(mfaCodeSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(mfaCodeSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });
});

describe("pageSchema", () => {
  it("aplica padrões de 24 h e 3 s e origem vazia vira null", () => {
    const r = pageSchema.parse({ name: "Contato", url: "https://slug.com.br", client_id: CLIENT, clint_origin_id: "" });
    expect(r).toMatchObject({ expected_window_hours: 24, latency_threshold_ms: 3000, clint_origin_id: null });
  });

  it("recusa URL interna com a mensagem da checagem", () => {
    const r = pageSchema.safeParse({ name: "X1", url: "https://localhost", client_id: CLIENT, clint_origin_id: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toContain("internos");
  });

  it("recusa origem do Clint que não é UUID e limites fora da faixa", () => {
    const base = { name: "Contato", url: "https://slug.com.br", client_id: CLIENT };
    expect(pageSchema.safeParse({ ...base, clint_origin_id: "abc" }).success).toBe(false);
    expect(pageSchema.safeParse({ ...base, clint_origin_id: "", latency_threshold_ms: "100" }).success).toBe(false);
    expect(pageSchema.safeParse({ ...base, clint_origin_id: "", expected_window_hours: "721" }).success).toBe(false);
  });
});
