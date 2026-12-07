import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { signOut } from "../login/actions";
import { MfaForm } from "./mfa-form";

export const metadata: Metadata = { title: "Verificação em duas etapas" };

export default async function MfaPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  if (data.claims.aal === "aal2") redirect("/dashboard");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp.find((f) => f.status === "verified") ?? null;

  return (
    <>
      <h1 className="font-display text-2xl font-semibold">Verificação em duas etapas</h1>
      {verified && <p className="text-sm text-ink-muted">Digite o código de 6 dígitos do seu app autenticador.</p>}
      <MfaForm factorId={verified?.id ?? null} />
      <form action={signOut}>
        <Button type="submit" variant="ghost" size="sm" className="w-full">Sair</Button>
      </form>
    </>
  );
}
