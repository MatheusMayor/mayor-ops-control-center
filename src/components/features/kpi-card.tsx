import { cn } from "@/lib/utils";

export function KpiCard({ label, value, hint, tone }: { label: string; value: number | string; hint?: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-gradient-to-b from-surface-2 to-surface-1 p-[18px] transition-transform hover:-translate-y-[3px] hover:border-[#2b4c8c] motion-reduce:transition-none">
      <span className="text-xs text-ink-muted">{label}</span>
      <span className={cn("font-display text-3xl font-semibold", tone ?? "text-ink")}>{value}</span>
      {hint && <span className="text-xs text-[#8193b8]">{hint}</span>}
    </div>
  );
}
