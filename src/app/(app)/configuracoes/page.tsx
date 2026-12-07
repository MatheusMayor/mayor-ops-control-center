import type { Metadata } from "next";
import { PageHeader } from "@/components/features/page-header";
import { DemoBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { setPageActiveAction } from "@/server/catalog/actions";
import { requireRole } from "@/server/identity/session";
import { listPages } from "@/server/monitoring/queries";
import { updateUserAction } from "@/server/security/actions";
import { ClientForm, InviteForm, PageForm } from "./forms";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const me = await requireRole(["admin"]);
  const supabase = await createClient();
  const [{ data: clients }, pages, { data: profiles }] = await Promise.all([
    supabase.from("clients").select("id, name").eq("active", true).order("name"),
    listPages({ includeInactive: true }),
    supabase.from("profiles").select("id, full_name, role, active").order("full_name"),
  ]);

  return (
    <>
      <PageHeader title="Configurações" subtitle="Cadastros, vínculo com o Clint e usuários (somente admin)" />
      <div className="flex flex-col gap-5 px-8 py-7">
        <div className="flex flex-wrap gap-5">
          <Card className="flex flex-[1_1_280px] flex-col gap-4"><CardTitle>Novo cliente</CardTitle><ClientForm /></Card>
          <Card className="flex flex-[2_1_480px] flex-col gap-4"><CardTitle>Nova página</CardTitle><PageForm clients={clients ?? []} /></Card>
        </div>

        <Card className="flex flex-col gap-3">
          <CardTitle>Páginas cadastradas</CardTitle>
          {pages.length === 0 && <p className="text-ink-muted">Nenhuma página.</p>}
          {pages.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-3 first:border-t-0 first:pt-0">
              <span className="flex flex-[1_1_260px] flex-col gap-0.5">
                <span className={p.active ? "font-semibold" : "font-semibold text-ink-subtle line-through"}>{p.name} {p.is_demo && <DemoBadge />}</span>
                <span className="font-mono text-xs text-ink-subtle">{p.url}</span>
              </span>
              <span className="text-xs text-ink-muted">{p.clients?.name}</span>
              <span className="text-xs text-ink-muted">{p.clint_origin_id ? "Clint vinculado" : "Sem origem do Clint"}</span>
              <form action={setPageActiveAction}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="active" value={String(!p.active)} />
                <Button type="submit" variant={p.active ? "outline" : "default"} size="sm">{p.active ? "Desativar" : "Reativar"}</Button>
              </form>
            </div>
          ))}
        </Card>

        <Card className="flex flex-col gap-4">
          <CardTitle>Usuários</CardTitle>
          <InviteForm />
          <div className="flex flex-col gap-2">
            {(profiles ?? []).map((u) => (
              <form key={u.id} action={updateUserAction} className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-2">
                <input type="hidden" name="id" value={u.id} />
                <span className="flex-[1_1_200px]">{u.full_name || "(sem nome)"} {u.id === me.id && <span className="text-xs text-ink-subtle">· você</span>}</span>
                <label className="sr-only" htmlFor={`role-${u.id}`}>Papel</label>
                <select id={`role-${u.id}`} name="role" defaultValue={u.role} disabled={u.id === me.id} className="h-9 rounded-lg border border-[#22345f] bg-[#071029] px-2 text-[13px]">
                  <option value="leitura">Leitura</option>
                  <option value="operador">Operador</option>
                  <option value="admin">Admin</option>
                </select>
                <label className="sr-only" htmlFor={`active-${u.id}`}>Situação</label>
                <select id={`active-${u.id}`} name="active" defaultValue={String(u.active)} disabled={u.id === me.id} className="h-9 rounded-lg border border-[#22345f] bg-[#071029] px-2 text-[13px]">
                  <option value="true">Ativo</option>
                  <option value="false">Desativado</option>
                </select>
                {u.id !== me.id && <Button type="submit" variant="outline" size="sm">Salvar</Button>}
              </form>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
