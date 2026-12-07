"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/schemas/auth";
import { audit } from "@/server/audit";
import { clientIp } from "@/server/http/client-ip";
import { hashEmail } from "@/server/security/hash";
import { remainingAttempts } from "@/server/security/login-guard";
import { findActiveBlock, recordFailure, recordSuccess } from "@/server/security/login-repository";

export type LoginState = { error?: string; remaining?: number; blocked?: boolean };

const BLOCKED: LoginState = {
  blocked: true,
  error: "Acesso bloqueado temporariamente. Tente de novo em 30 minutos ou peça ao administrador para liberar.",
};

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "E-mail ou senha inválidos." };

  const { email, password } = parsed.data;
  const emailHash = hashEmail(email);
  const ip = await clientIp();

  if (await findActiveBlock(emailHash, ip)) return BLOCKED;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const result = await recordFailure(email, emailHash, ip);
    if (result.blocked) return BLOCKED;
    // Mensagem igual para e-mail inexistente e senha errada.
    return { error: "E-mail ou senha inválidos.", remaining: remainingAttempts(result.emailFails) };
  }

  await recordSuccess(emailHash, ip);
  await audit({ actorId: data.user.id, action: "login.senha_ok", entity: "auth", details: { ip } });
  redirect("/mfa");
}

export async function signOut() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  await supabase.auth.signOut();
  if (data?.claims) await audit({ actorId: data.claims.sub, action: "logout", entity: "auth" });
  redirect("/login");
}
