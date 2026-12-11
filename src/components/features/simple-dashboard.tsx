import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CircleCheck, CloudOff, Globe, TriangleAlert, Workflow } from "lucide-react";
import type { Kpis, SimpleIssue } from "@/domain/kpis";
import { cn } from "@/lib/utils";

type Issue = { id: string; name: string; issue: SimpleIssue };

const ISSUE_TONE: Record<SimpleIssue, string> = {
  "Fora do ar": "text-danger",
  "Automação com erro": "text-danger",
  "Site lento": "text-warn",
  "Automação sem envios": "text-warn",
};

function BigStat({ icon: Icon, label, value, tone, hint }: { icon: LucideIcon; label: string; value: number; tone: string; hint?: string }) {
  return (
    <div className="icon-hover flex flex-col gap-3 rounded-[18px] border border-line bg-gradient-to-b from-surface-2 to-surface-1 p-4 sm:p-6 transition-transform hover:-translate-y-[3px] hover:border-[#2b4c8c] motion-reduce:transition-none">
      <span className="flex items-center gap-2.5 text-sm text-ink-muted">
        <Icon aria-hidden="true" className={cn("icon size-5", tone)} />
        {label}
      </span>
      <span className={cn("font-display text-5xl font-semibold sm:text-6xl leading-none tabular-nums", tone)}>{value}</span>
      {hint && <span className="text-xs text-[#8193b8]">{hint}</span>}
    </div>
  );
}

/** Visão de visitantes (papel leitura): só o essencial, sem códigos, latências ou históricos. */
export function SimpleDashboard({ kpis, issues, linkPages }: { kpis: Kpis; issues: Issue[]; linkPages: boolean }) {
  const allGood = issues.length === 0;
  const muted = "text-ink-muted";
  return (
    <div className="flex flex-col gap-6 px-4 py-6 sm:px-8 sm:py-7">
      <div
        role="status"
        className={cn(
          "flex items-center gap-3 rounded-[14px] border px-5 py-4 text-[15px] font-medium",
          allGood ? "border-ok/40 bg-ok/10 text-ok" : "border-warn/40 bg-warn/10 text-warn",
        )}
      >
        {allGood ? <CircleCheck aria-hidden="true" className="size-5" /> : <TriangleAlert aria-hidden="true" className="size-5" />}
        {kpis.total === 0
          ? "Nenhum site monitorado ainda."
          : allGood
            ? "Tudo funcionando normalmente."
            : `${issues.length} ${issues.length === 1 ? "item precisa" : "itens precisam"} de atenção.`}
      </div>

      <section aria-label="Resumo" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <BigStat icon={Globe} label="Sites online" value={kpis.online} tone="text-ok" hint={`de ${kpis.total} monitorados`} />
        <BigStat icon={CloudOff} label="Sites fora do ar" value={kpis.offline} tone={kpis.offline ? "text-danger" : muted} />
        <BigStat icon={Workflow} label="Automações rodando" value={kpis.crmActive} tone="text-sky-300" hint="formulários chegando no CRM" />
        <BigStat
          icon={TriangleAlert}
          label="Automações com erro"
          value={kpis.crmFailing + kpis.crmStalled}
          tone={kpis.crmFailing + kpis.crmStalled ? "text-danger" : muted}
          hint={kpis.crmStalled ? `inclui ${kpis.crmStalled} parada(s), sem envios no período` : undefined}
        />
      </section>

      {!allGood && (
        <section aria-label="O que precisa de atenção" className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-ink-muted">O que precisa de atenção</h2>
          <ul className="flex flex-col divide-y divide-line-soft rounded-[14px] border border-line bg-surface-1">
            {issues.slice(0, 8).map((i) => (
              <li key={i.id}>
                {linkPages ? (
                  <Link href={`/paginas/${i.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#0f1c3d]">
                    <span className="truncate">{i.name}</span>
                    <span className={cn("flex-none text-sm font-medium", ISSUE_TONE[i.issue])}>{i.issue}</span>
                  </Link>
                ) : (
                  <span className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="truncate">{i.name}</span>
                    <span className={cn("flex-none text-sm font-medium", ISSUE_TONE[i.issue])}>{i.issue}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {issues.length > 8 && <p className="text-xs text-[#8193b8]">e mais {issues.length - 8}.</p>}
        </section>
      )}
    </div>
  );
}
