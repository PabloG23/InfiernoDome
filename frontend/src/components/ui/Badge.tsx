import type { ReactNode } from "react";

type BadgeVariant = "ember" | "turf" | "steel" | "solidEmber";

interface BadgeProps {
  variant?: BadgeVariant;
  pulseDot?: boolean;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  ember: "bg-dome-ember/15 border border-dome-ember/40 text-dome-ember font-bold",
  solidEmber: "bg-dome-ember border border-dome-ember text-white font-bold",
  turf: "bg-dome-turf/15 border border-dome-turf/40 text-dome-turf font-bold",
  steel: "bg-dome-surface2 border border-dome-border text-dome-steel",
};

export function Badge({
  variant = "steel",
  pulseDot = false,
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {pulseDot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      )}
      {children}
    </span>
  );
}
