import type { HourBucket } from "@/server/monitoring/queries";

const COLOR = { ok: "bg-emerald-500", slow: "bg-amber-500", down: "bg-red-500", none: "bg-[#22345f]" } as const;
const LABEL = { ok: "no ar", slow: "lenta", down: "fora do ar", none: "sem verificação" } as const;

export function UptimeStrip({ buckets, tall = false }: { buckets: HourBucket[]; tall?: boolean }) {
  return (
    <div className="flex gap-[3px]" role="img" aria-label={`Disponibilidade por hora nas últimas 24 horas: ${buckets.filter((b) => b.state === "down").length} horas com falha`}>
      {buckets.map((b) => (
        <span key={b.hour} title={LABEL[b.state]} className={`flex-1 rounded-[3px] ${tall ? "h-[22px]" : "h-[18px]"} ${COLOR[b.state]}`} />
      ))}
    </div>
  );
}
