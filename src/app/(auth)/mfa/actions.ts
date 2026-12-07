"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mfaCodeSchema } from "@/schemas/auth";
import { audit } from "@/server/audit";

export type MfaState = { error?: string; qrCode?: string; secret?: string; factorId?: string };

/** Inicia o cadastro do app autenticador, limpando tentativas anteriores não concluídas. */
export async function startEnroll(): Promise<MfaState> {
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "App autenticador" });
  if (error || !data) return { error: "Não foi possível iniciar o cadastro do autenticador." };
  return { qrCode: data.totp.qr_code, secret: data.totp.secret, factorId: data.id };
}

export async function verifyCode(prev: MfaState, formData: FormData): Promise<MfaState> {
  const parsed = mfaCodeSchema.safeParse({ code: formData.get("code") });
  const factorId = String(formData.get("factorId") ?? "");
  if (!parsed.success) return { ...prev, error: parsed.error.issues[0]?.message ?? "Código inválido." };
  if (!factorId) return { ...prev, error: "Fator de autenticação não encontrado." };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: parsed.data.code });
  if (error) return { ...prev, error: "Código incorreto ou expirado." };

  const { data } = await supabase.auth.getClaims();
  if (data?.claims) await audit({ actorId: data.claims.sub, action: "login.mfa_ok", entity: "auth" });
  redirect("/dashboard");
}
