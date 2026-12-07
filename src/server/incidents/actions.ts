"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ackSchema } from "@/schemas/catalog";
import { audit } from "@/server/audit";
import { requireRole } from "@/server/identity/session";

export async function acknowledgeIncidentAction(formData: FormData): Promise<void> {
  const user = await requireRole(["admin", "operador"]);
  const parsed = ackSchema.safeParse({ id: formData.get("id"), note: formData.get("note") ?? "" });
  if (!parsed.success) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("incidents")
    .update({ acknowledged_by: user.id, acknowledged_at: new Date().toISOString(), ack_note: parsed.data.note || null })
    .eq("id", parsed.data.id);
  if (!error) await audit({ actorId: user.id, action: "incidente.reconhecer", entity: "incidents", entityId: parsed.data.id });
  revalidatePath("/incidentes");
}
