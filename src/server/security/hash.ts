import { createHash } from "node:crypto";

/** E-mail normalizado em SHA-256: tentativas de login não guardam o e-mail em claro (RNF05). */
export function hashEmail(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}
