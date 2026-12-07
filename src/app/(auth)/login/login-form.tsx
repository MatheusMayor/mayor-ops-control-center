"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required aria-invalid={!!state.error} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Senha</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!state.error} />
      </div>
      {state.error && (
        <div role="alert" className="rounded-[10px] border border-red-900 bg-red-900/20 px-3 py-2.5 text-[13px] text-red-200">
          {state.error}
          {state.remaining !== undefined && state.remaining > 0 && ` Tentativas restantes antes do bloqueio: ${state.remaining}.`}
        </div>
      )}
      <Button type="submit" disabled={pending || state.blocked} className="h-[46px] text-[15px] font-semibold">
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
