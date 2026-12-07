import { z } from "zod";
import { checkMonitorUrl } from "@/server/catalog/url-safety";

const optionalUuid = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.uuid({ error: "ID de origem do Clint inválido." }).nullable());

export const clientSchema = z.object({
  name: z.string().trim().min(2, { error: "Nome muito curto." }).max(120),
});

export const pageSchema = z.object({
  name: z.string().trim().min(2, { error: "Nome muito curto." }).max(120),
  url: z
    .string()
    .trim()
    .max(2048)
    .transform((v, ctx) => {
      const check = checkMonitorUrl(v);
      if (!check.ok) {
        ctx.addIssue({ code: "custom", message: check.reason });
        return z.NEVER;
      }
      return check.url;
    }),
  client_id: z.uuid({ error: "Escolha um cliente." }),
  clint_origin_id: optionalUuid,
  expected_window_hours: z.coerce.number().int().min(1).max(720).default(24),
  latency_threshold_ms: z.coerce.number().int().min(500).max(10000).default(3000),
});

export const idSchema = z.object({ id: z.uuid() });
export const ackSchema = z.object({ id: z.uuid(), note: z.string().trim().max(280).default("") });
