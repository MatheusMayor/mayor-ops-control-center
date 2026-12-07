"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startEnroll, verifyCode, type MfaState } from "./actions";

export function MfaForm({ factorId: existingFactor }: { factorId: string | null }) {
  const [enroll, setEnroll] = useState<MfaState>({});
  const [starting, startTransition] = useTransition();
  const [state, action, pending] = useActionState<MfaState, FormData>(verifyCode, {});
  const factorId = existingFactor ?? enroll.factorId ?? null;

  if (!factorId) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-ink-muted">
          O acesso exige um app autenticador (Google Authenticator, Microsoft Authenticator, 1Password ou similar). Configure agora, uma única vez.
        </p>
        {enroll.error && <p role="alert" className="text-[13px] text-red-200">{enroll.error}</p>}
        <Button disabled={starting} onClick={() => startTransition(async () => setEnroll(await startEnroll()))}>
          {starting ? "Gerando QR code…" : "Configurar app autenticador"}
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {enroll.qrCode && (
        <div className="flex flex-col items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- QR code em data URL gerado pelo Supabase */}
          <img src={enroll.qrCode} alt="QR code para cadastrar o app autenticador" className="size-44 rounded-lg bg-white p-2" />
          <p className="text-center text-xs text-ink-muted">
            Não consegue ler? Digite a chave: <code className="font-mono text-ink break-all">{enroll.secret}</code>
          </p>
        </div>
      )}
      <input type="hidden" name="factorId" value={factorId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code">Código de 6 dígitos</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          className="h-13 text-center text-[22px] tracking-[.4em]"
          aria-invalid={!!state.error}
          required
        />
      </div>
      {state.error && <p role="alert" className="text-[13px] text-red-200">{state.error}</p>}
      <Button type="submit" disabled={pending} className="h-[46px] text-[15px] font-semibold">
        {pending ? "Verificando…" : "Confirmar e entrar"}
      </Button>
    </form>
  );
}
