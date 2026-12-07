"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/server/action-state";
import { setPasswordAction } from "./actions";

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState<ActionState, FormData>(setPasswordAction, {});
  return (
    <>
      <h1 className="font-display text-2xl font-semibold">Defina sua senha</h1>
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Nova senha (mínimo 12 caracteres)</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirm">Repita a senha</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </div>
        {state.error && <p role="alert" className="text-[13px] text-red-200">{state.error}</p>}
        <Button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar e continuar"}</Button>
      </form>
    </>
  );
}
