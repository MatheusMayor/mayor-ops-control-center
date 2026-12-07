/** Manchas de luz animadas (decorativas). Respeitam prefers-reduced-motion via globals.css. */
export function LavaBackground({ variant = "header" }: { variant?: "header" | "full" }) {
  const big = variant === "full";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`lava-a absolute rounded-full bg-[#1d4ed8] opacity-40 ${big ? "left-[8%] top-[10%] h-96 w-[30rem] blur-[110px]" : "-left-16 -top-20 h-60 w-[21rem] blur-[70px]"}`} />
      <div className={`lava-b absolute rounded-full bg-[#0891b2] opacity-35 ${big ? "bottom-[6%] right-[6%] h-[22rem] w-[28rem] blur-[110px]" : "-top-24 left-[45%] h-64 w-72 blur-[80px]"}`} />
      {!big && <div className="lava-c absolute -right-10 -top-16 h-56 w-64 rounded-full bg-[#4338ca] opacity-40 blur-[70px]" />}
    </div>
  );
}
