import type { HTMLAttributes, ReactNode } from "react";

type PanelVariant = "default" | "surface" | "ember";

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant;
  padded?: boolean;
  children: ReactNode;
}

const variantClasses: Record<PanelVariant, string> = {
  default: "bg-dome-bg border border-dome-border",
  surface: "bg-dome-surface border border-dome-border",
  ember:
    "bg-dome-bg border border-dome-border shadow-[0_0_0_1px_rgba(229,25,17,0.45),0_12px_32px_-12px_rgba(229,25,17,0.45)]",
};

export function Panel({
  variant = "surface",
  padded = true,
  className = "",
  children,
  ...props
}: PanelProps) {
  return (
    <div
      className={[
        variantClasses[variant],
        padded ? "p-5 sm:p-6" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
