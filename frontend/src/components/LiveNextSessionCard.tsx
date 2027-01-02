"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, type SessionDTO } from "@/lib/api";
import { Panel } from "@/components/ui";

export function LiveNextSessionCard() {
  const [nextSession, setNextSession] = useState<SessionDTO | null>(null);

  useEffect(() => {
    apiFetch<SessionDTO[]>("/api/public/classes/upcoming")
      .then((list) => {
        if (list.length > 0) setNextSession(list[0]);
      })
      .catch(() => {
        // Fallback silencioso a vista por defecto si el API está apagado
      });
  }, []);

  const title = nextSession?.disciplineName ?? "CROSS-INFIERNO HIIT";
  const zone = nextSession?.zone ?? "CANCHA TURF B";
  const meta = nextSession
    ? `${nextSession.durationMinutes} MIN · ${nextSession.coachName.toUpperCase()} · NIVEL ${nextSession.intensityLevel}`
    : "50 MIN · CUPO CONTROLADO · INTENSIDAD ALTA";
  const timeStr = nextSession
    ? new Date(nextSession.startAt).toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "19:00";
  const booked = nextSession?.bookedCount ?? 14;
  const max = nextSession?.maxCapacity ?? 16;
  const left = nextSession?.spotsLeft ?? 2;
  const pct = Math.min(100, (booked / Math.max(1, max)) * 100);
  const critical = left <= 3;

  return (
    <Panel variant="ember" className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-dome-border pb-3">
        <span className="font-mono text-xs uppercase tracking-widest text-dome-ember font-bold flex items-center gap-2">
          <span className="w-2 h-2 bg-dome-ember rounded-full animate-pulse" />
          Siguiente Sesión
        </span>
        <span className="font-mono text-xs text-dome-turf font-bold uppercase">
          {zone}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <div className="font-display text-2xl sm:text-3xl text-white tracking-wide uppercase">
            {title}
          </div>
          <div className="font-mono text-xs text-dome-muted mt-1">{meta}</div>
        </div>
        <div className="font-mono text-2xl sm:text-3xl font-bold text-white shrink-0">
          {timeStr}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between font-mono text-xs">
          <span className="text-dome-muted">CAPACIDAD EN VIVO</span>
          <span className={`font-bold ${critical ? "text-dome-ember" : "text-dome-turf"}`}>
            {booked} / {max} · {left === 0 ? "LLENA" : `QUEDAN ${String(left).padStart(2, "0")}`}
          </span>
        </div>
        <div className="w-full h-2 bg-dome-border overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${critical ? "bg-dome-ember" : "bg-dome-turf"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <Link
        href="/clases"
        className="min-h-[44px] w-full py-3 inline-flex items-center justify-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-widest transition-colors"
      >
        Ver Parrilla y Apartar Lugar →
      </Link>
    </Panel>
  );
}
