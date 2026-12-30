export function LiveTicker() {
  const items = (
    <div className="flex items-center gap-8 pr-8">
      <span>
        HOY 19:00 · <strong className="text-white">CROSS-INFIERNO HIIT</strong>{" "}
        <span className="text-dome-ember font-bold">(CUPOS EN VIVO)</span>
      </span>
      <span className="text-[#52525B]">{"///"}</span>
      <span>
        FC PINGOS ACADEMY · <strong className="text-white">INSCRIPCIONES ABIERTAS SUB-6 A SUB-14</strong>
      </span>
      <span className="text-[#52525B]">{"///"}</span>
      <span>
        TORNEO NOCTURNO · <strong className="text-white">RESULTADOS EN TIEMPO REAL</strong>{" "}
        <span className="text-dome-turf font-bold">POWERED BY LEAGUEOS</span>
      </span>
      <span className="text-[#52525B]">{"///"}</span>
    </div>
  );

  return (
    <div className="bg-[#020203] border-b border-dome-border h-9 flex items-center overflow-hidden relative z-40">
      <div className="bg-dome-ember text-white font-mono text-[11px] font-bold px-3 h-full flex items-center gap-2 shrink-0 z-10 uppercase tracking-wider">
        <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
        EN VIVO
      </div>
      <div className="overflow-hidden flex-1">
        <div className="animate-marquee font-mono text-xs text-dome-steel tracking-wide">
          {items}
          <div aria-hidden="true">{items}</div>
        </div>
      </div>
    </div>
  );
}
