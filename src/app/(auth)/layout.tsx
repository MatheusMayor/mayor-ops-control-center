import { LavaBackground } from "@/components/features/lava-background";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <LavaBackground variant="full" />
      <div className="relative flex w-full max-w-[420px] flex-col gap-5 rounded-[20px] border border-[#1e3263] bg-surface-1/90 px-8 py-9 shadow-[0_30px_80px_#0009]">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 font-display text-lg font-bold text-white" aria-hidden="true">
            M
          </div>
          <div className="flex flex-col">
            <span className="font-display text-[17px] font-semibold">Dashboard Mayor DEV OPS</span>
            <span className="text-xs text-ink-muted">Acesso restrito à equipe</span>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
