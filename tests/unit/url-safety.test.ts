import { describe, expect, it } from "vitest";
import { checkMonitorUrl, isPrivateIp } from "@/server/catalog/url-safety";

describe("isPrivateIp", () => {
  it.each(["10.0.0.1", "127.0.0.1", "172.16.5.4", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "%s é interno",
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );
  it.each(["8.8.8.8", "172.32.0.1", "2001:4860:4860::8888"])("%s é público", (ip) =>
    expect(isPrivateIp(ip)).toBe(false),
  );
});

describe("checkMonitorUrl (SSRF)", () => {
  it("aceita https público e remove o fragmento", () => {
    expect(checkMonitorUrl("https://slug.com.br/contato#form")).toEqual({ ok: true, url: "https://slug.com.br/contato" });
  });

  it.each([
    ["http://slug.com.br", "https"],
    ["https://user:pass@slug.com.br", "usuário"],
    ["https://slug.com.br:8443", "443"],
    ["https://localhost", "internos"],
    ["https://app.internal", "internos"],
    ["https://metadata.google.internal", "internos"],
    ["https://169.254.169.254", "internos"],
    ["https://[::1]", "internos"],
    ["https://intranet", "domínio"],
    ["não é url", "inválido"],
  ])("recusa %s", (input, reason) => {
    const r = checkMonitorUrl(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain(reason);
  });
});
