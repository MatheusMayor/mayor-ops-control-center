"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/action-state";
import { audit } from "@/server/audit";
import { requireRole } from "@/server/identity/session";

export async function unblockAction(formData: FormData): Promise<void> {
  const user = await requireRole(["admin"]);
  const parsed = z.uuid().safeParse(formData.get("id"));
  if (!parsed.success) return;
  // Escrita em tabela de segurança só pela service role, depois da checagem de papel acima.
  const admin = createAdminClient();
  const { error } = await admin
    .from("login_blocks")
    .update({ unblocked_by: user.id, unblocked_at: new Date().toISOString() })
    .eq("id", parsed.data);
  if (!error) await audit({ actorId: user.id, action: "seguranca.desbloquear", entity: "login_blocks", entityId: parsed.data });
  revalidatePath("/seguranca");
}

export async function markAlertsReadAction(): Promise<void> {
  const user = await requireRole(["admin"]);
  const admin = createAdminClient();
  await admin.from("security_alerts").update({ read_at: new Date().toISOString() }).is("read_at", null);
  await audit({ actorId: user.id, action: "seguranca.alertas_lidos", entity: "security_alerts" });
  revalidatePath("/seguranca");
  revalidatePath("/", "layout");
}

const inviteSchema = z.object({
  email: z.email({ error: "E-mail inválido." }).max(254),
  full_name: z.string().trim().min(2, { error: "Informe o nome." }).max(120),
  role: z.enum(["admin", "operador", "leitura"]),
});

export async function inviteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireRole(["admin"]);
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { full_name: parsed.data.full_name },
  });
  if (error || !data.user) return { error: "Não foi possível enviar o convite. Verifique se o e-mail já tem acesso." };
  await admin.from("profiles").update({ role: parsed.data.role }).eq("id", data.user.id);
  await audit({ actorId: user.id, action: "usuario.convidar", entity: "profiles", entityId: data.user.id, details: { role: parsed.data.role } });
  revalidatePath("/configuracoes");
  return { ok: "Convite enviado por e-mail." };
}

const roleSchema = z.object({ id: z.uuid(), role: z.enum(["admin", "operador", "leitura"]), active: z.enum(["true", "false"]) });

export async function updateUserAction(formData: FormData): Promise<void> {
  const user = await requireRole(["admin"]);
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  if (parsed.data.id === user.id) return; // Admin não rebaixa nem desativa a si mesmo.
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role, active: parsed.data.active === "true" })
    .eq("id", parsed.data.id);
  if (!error) {
    await audit({ actorId: user.id, action: "usuario.alterar", entity: "profiles", entityId: parsed.data.id, details: { role: parsed.data.role, active: parsed.data.active } });
  }
  revalidatePath("/configuracoes");
}
