"use client";

import { useEffect } from "react";

interface ToastProps {
  message: string | null;
  variant?: "success" | "error";
  durationMs?: number;
  onClose: () => void;
}

export function Toast({
  message,
  variant = "success",
  durationMs = 3500,
  onClose,
}: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs, onClose]);

  if (!message) return null;

  const isError = variant === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-dome-surface border border-dome-border border-l-4 ${
        isError ? "border-l-dome-ember" : "border-l-dome-turf"
      } px-4 py-3.5 shadow-2xl flex items-start justify-between gap-3`}
    >
      <span
        className={`font-mono text-xs leading-relaxed ${
          isError ? "text-dome-ember" : "text-white"
        }`}
      >
        {message}
      </span>
      <button
        type="button"
        aria-label="Cerrar notificación"
        onClick={onClose}
        className="font-mono text-xs text-dome-muted hover:text-white cursor-pointer shrink-0"
      >
        ✕
      </button>
    </div>
  );
}
