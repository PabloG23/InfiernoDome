import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "ember" | "outline" | "turf" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  ember:
    "bg-dome-ember hover:bg-dome-emberBright text-white font-bold border border-dome-ember hover:-translate-y-px active:translate-y-0",
  outline:
    "bg-dome-surface hover:border-white text-white border border-[#3F3F46]",
  turf:
    "bg-dome-turf/15 hover:bg-dome-turf/25 text-dome-turf font-bold border border-dome-turf",
  ghost:
    "bg-transparent hover:bg-dome-surface text-dome-muted hover:text-white border border-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3.5 py-2 text-xs",
  md: "px-5 py-2.5 text-xs",
  lg: "px-6 py-3.5 text-xs sm:text-sm",
};

export function Button({
  variant = "ember",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center gap-2 font-mono uppercase tracking-wider transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
