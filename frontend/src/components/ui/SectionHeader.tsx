import type { ReactNode } from "react";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  accent?: "ember" | "turf";
  liveDot?: boolean;
  actions?: ReactNode;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  accent = "ember",
  liveDot = false,
  actions,
}: SectionHeaderProps) {
  const accentText = accent === "turf" ? "text-dome-turf" : "text-dome-ember";
  const dotBg = accent === "turf" ? "bg-dome-turf" : "bg-dome-ember";

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-dome-border pb-6">
      <div className="space-y-2">
        <div
          className={`inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest font-bold ${accentText}`}
        >
          {liveDot && <span className={`w-2 h-2 rounded-full ${dotBg}`} />}
          {eyebrow}
        </div>
        <h1 className="font-display text-4xl sm:text-5xl text-white uppercase leading-none">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-dome-muted max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
