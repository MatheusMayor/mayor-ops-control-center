"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/action-state";
import { audit } from "@/server/audit";

const schema = z
  .object({
    password: z.string().min(12, { error: "Use pelo menos 12 caracteres." }).max(200),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { error: "As senhas não conferem.", path: ["confirm"] });

export async function setPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Senha inválida." };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "Não foi possível salvar a senha. Tente uma senha diferente." };
  await audit({ actorId: data.claims.sub, action: "usuario.definir_senha", entity: "auth" });
  redirect("/mfa");
}
