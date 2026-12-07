"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { clientSchema, idSchema, pageSchema } from "@/schemas/catalog";
import type { ActionState } from "@/server/action-state";
import { audit } from "@/server/audit";
import { requireRole } from "@/server/identity/session";

const firstIssue = (issues: { message: string }[]) => issues[0]?.message ?? "Dados inválidos.";

export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireRole(["admin"]);
  const parsed = clientSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").insert(parsed.data).select("id").single();
  if (error) return { error: error.code === "23505" ? "Já existe um cliente com esse nome." : "Não foi possível salvar o cliente." };
  await audit({ actorId: user.id, action: "cliente.criar", entity: "clients", entityId: data.id, details: { name: parsed.data.name } });
  revalidatePath("/configuracoes");
  return { ok: "Cliente cadastrado." };
}

export async function createPageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireRole(["admin"]);
  const parsed = pageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const supabase = await createClient();
  const row = {
    ...parsed.data,
    crm_status: parsed.data.clint_origin_id ? ("AGUARDANDO" as const) : ("NAO_CONFIGURADO" as const),
  };
  const { data, error } = await supabase.from("pages").insert(row).select("id").single();
  if (error) {
    if (error.code === "23505") return { error: "Essa URL ou essa origem do Clint já está cadastrada em outra página." };
    return { error: "Não foi possível salvar a página." };
  }
  await audit({ actorId: user.id, action: "pagina.criar", entity: "pages", entityId: data.id, details: { url: row.url } });
  revalidatePath("/configuracoes");
  revalidatePath("/paginas");
  return { ok: "Página cadastrada. A primeira verificação aparece quando o monitor estiver ligado." };
}

export async function setPageActiveAction(formData: FormData): Promise<void> {
  const user = await requireRole(["admin"]);
  const parsed = idSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;
  const active = formData.get("active") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("pages").update({ active }).eq("id", parsed.data.id);
  if (!error) {
    await audit({ actorId: user.id, action: active ? "pagina.reativar" : "pagina.desativar", entity: "pages", entityId: parsed.data.id });
  }
  revalidatePath("/configuracoes");
  revalidatePath("/paginas");
}
