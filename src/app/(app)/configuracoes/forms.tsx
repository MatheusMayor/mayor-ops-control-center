"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/server/action-state";
import { createClientAction, createPageAction } from "@/server/catalog/actions";
import { inviteUserAction } from "@/server/security/actions";

function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="text-[13px] text-red-200">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-[13px] text-ok">{state.ok}</p>;
  return null;
}

const selectClass = "h-11 w-full rounded-[10px] border border-[#22345f] bg-[#071029] px-3 text-sm";

export function ClientForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createClientAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5"><Label htmlFor="client-name">Nome do cliente</Label><Input id="client-name" name="name" required maxLength={120} /></div>
      <Feedback state={state} />
      <Button type="submit" disabled={pending}>Cadastrar cliente</Button>
    </form>
  );
}

export function PageForm({ clients }: { clients: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createPageAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5"><Label htmlFor="page-name">Nome da página</Label><Input id="page-name" name="name" required maxLength={120} /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="page-client">Cliente</Label>
        <select id="page-client" name="client_id" required className={selectClass} defaultValue="">
          <option value="" disabled>Escolha</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2"><Label htmlFor="page-url">URL (https)</Label><Input id="page-url" name="url" type="url" placeholder="https://" required /></div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="page-origin">ID da origem no Clint (opcional)</Label>
        <Input id="page-origin" name="clint_origin_id" placeholder="Deixe vazio se ainda não houver" />
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="page-window">Janela de envio esperada (horas)</Label><Input id="page-window" name="expected_window_hours" type="number" min={1} max={720} defaultValue={24} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="page-latency">Limite de lentidão (ms)</Label><Input id="page-latency" name="latency_threshold_ms" type="number" min={500} max={10000} step={100} defaultValue={3000} /></div>
      <div className="sm:col-span-2"><Feedback state={state} /></div>
      <Button type="submit" disabled={pending} className="sm:col-span-2">Cadastrar página</Button>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(inviteUserAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5"><Label htmlFor="inv-name">Nome</Label><Input id="inv-name" name="full_name" required /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="inv-email">E-mail</Label><Input id="inv-email" name="email" type="email" required /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="inv-role">Papel</Label>
        <select id="inv-role" name="role" defaultValue="leitura" className={selectClass}>
          <option value="leitura">Leitura</option>
          <option value="operador">Operador</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div className="sm:col-span-3"><Feedback state={state} /></div>
      <Button type="submit" disabled={pending} className="sm:col-span-3">Enviar convite</Button>
    </form>
  );
}
