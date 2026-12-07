import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { motivo } = await searchParams;
  return (
    <>
      <h1 className="font-display text-2xl font-semibold">Entrar</h1>
      {motivo === "inativo" && (
        <p role="status" className="text-[13px] text-warn">Seu acesso foi desativado. Fale com o administrador.</p>
      )}
      <LoginForm />
      <p className="text-center text-xs text-[#8193b8]">Sem cadastro público: o acesso é só por convite do admin.</p>
    </>
  );
}
