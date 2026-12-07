import type { ReactNode } from "react";
import { LavaBackground } from "./lava-background";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b border-line-soft px-8 py-7">
      <LavaBackground />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[28px] font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="text-[13px] text-ink-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}
