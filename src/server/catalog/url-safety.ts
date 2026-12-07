import { isIP } from "node:net";

/**
 * Validação de URL no cadastro (RF04 + SSRF). Esta é a checagem estática do endereço;
 * o monitor (fatia 2) repete a checagem de IP depois de resolver o DNS.
 */
export type UrlCheck = { ok: true; url: string } | { ok: false; reason: string };

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain", "metadata.google.internal"]);
const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa"];

export function isPrivateIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a = 0, b = 0] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (v === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::" || lower === "::1") return true;
    if (lower.startsWith("::ffff:")) return isPrivateIp(lower.slice(7));
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(lower);
  }
  return false;
}

export function checkMonitorUrl(input: string): UrlCheck {
  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    return { ok: false, reason: "Endereço inválido." };
  }
  if (parsed.protocol !== "https:") return { ok: false, reason: "Use um endereço https://." };
  if (parsed.username || parsed.password) return { ok: false, reason: "O endereço não pode ter usuário ou senha." };
  if (parsed.port && parsed.port !== "443") return { ok: false, reason: "Só a porta padrão 443 é aceita." };
  const host = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, reason: "Endereços internos não podem ser monitorados." };
  }
  if (isIP(host)) {
    if (isPrivateIp(host)) return { ok: false, reason: "Endereços internos não podem ser monitorados." };
  } else if (!host.includes(".")) {
    return { ok: false, reason: "Use um domínio público completo." };
  }
  parsed.hash = "";
  return { ok: true, url: parsed.toString() };
}
