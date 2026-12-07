import "server-only";
import { headers } from "next/headers";
import { isIP } from "node:net";

/** IP do visitante. Na Vercel, o primeiro valor de x-forwarded-for é definido pela plataforma. */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const candidate = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim();
  return isIP(candidate) ? candidate : null;
}
