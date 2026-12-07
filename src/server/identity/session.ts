import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "admin" | "operador" | "leitura";
export type CurrentUser = { id: string; email: string; fullName: string; role: AppRole };

/**
 * Usuário da requisição, com MFA (aal2) e perfil ativo. O proxy já redireciona,
 * mas a checagem é repetida aqui porque o proxy não é a única barreira.
 */
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  if (claims.aal !== "aal2") redirect("/mfa");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", claims.sub)
    .single();
  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    redirect("/login?motivo=inativo");
  }
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    fullName: profile.full_name,
    role: profile.role as AppRole,
  };
});

export async function requireRole(roles: AppRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard?erro=sem-permissao");
  return user;
}
