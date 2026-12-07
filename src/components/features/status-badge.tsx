import { CRM_META, HTTP_META, type CrmStatus, type HttpStatus, type Tone } from "@/domain/status";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<Tone, string> = {
  ok: "text-ok bg-ok/12 border-ok/35",
  warn: "text-warn bg-warn/12 border-warn/35",
  danger: "text-danger bg-danger/12 border-danger/35",
  info: "text-info bg-info/12 border-info/35",
  neutral: "text-neutral bg-neutral/12 border-neutral/35",
};

function Pill({ tone, symbol, label }: { tone: Tone; symbol: string; label: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide", TONE_CLASS[tone])}>
      <span aria-hidden="true">{symbol}</span>
      {label}
    </span>
  );
}

export function HttpBadge({ status }: { status: HttpStatus }) {
  return <Pill {...HTTP_META[status]} />;
}

export function CrmBadge({ status }: { status: CrmStatus }) {
  return <Pill {...CRM_META[status]} />;
}

export function DemoBadge() {
  return (
    <span className="rounded-full border border-[#6d5bd0] px-1.5 py-px text-[10px] font-semibold text-demo">DEMO</span>
  );
}
