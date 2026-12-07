import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Log de auditoria (RF18). Nunca registre senhas, tokens ou dados de leads em details. */
export async function audit(entry: {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_log").insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId ?? null,
    details: entry.details ?? {},
  });
  if (error) console.error("audit_log insert failed", { action: entry.action, code: error.code });
}
