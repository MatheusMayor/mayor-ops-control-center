import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-[10px] border border-[#22345f] bg-[#071029] px-3 text-sm text-ink placeholder:text-ink-subtle/70 focus-visible:border-focus aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
