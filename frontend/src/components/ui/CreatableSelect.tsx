"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface SelectOption {
  id: string;
  label: string;
}

interface CreatableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (id: string) => void;
  onCreate?: (label: string) => Promise<SelectOption | null>;
  placeholder?: string;
  searchPlaceholder?: string;
  createLabelPrefix?: string;
}

export function CreatableSelect({
  options,
  value,
  onChange,
  onCreate,
  placeholder = "Seleccionar...",
  searchPlaceholder = "Buscar o escribir para crear...",
  createLabelPrefix = "Crear",
}: CreatableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.id === value) ?? null,
    [options, value]
  );

  const normalizedQuery = query.trim();
  const filtered = useMemo(() => {
    if (!normalizedQuery) return options;
    const q = normalizedQuery.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, normalizedQuery]);

  const exactExists = useMemo(() => {
    if (!normalizedQuery) return true;
    const q = normalizedQuery.toLowerCase();
    return options.some((o) => o.label.toLowerCase() === q);
  }, [options, normalizedQuery]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  async function handleCreateClick() {
    if (!onCreate || !normalizedQuery || creating) return;
    setCreating(true);
    try {
      const created = await onCreate(normalizedQuery);
      if (created) {
        onChange(created.id);
        setOpen(false);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
          open ? "border-dome-ember" : "border-dome-border hover:border-[#3F3F46]"
        } flex items-center justify-between gap-2 text-left text-sm text-white transition-colors cursor-pointer`}
      >
        <span className={selected ? "text-white truncate" : "text-dome-muted truncate"}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="font-mono text-xs text-dome-muted shrink-0">
          {open ? "▴" : "▾"}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1 z-40 bg-dome-bg border border-dome-border shadow-2xl">
          <div className="p-2 border-b border-dome-border bg-dome-surface">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered.length === 1) {
                    onChange(filtered[0].id);
                    setOpen(false);
                  } else if (!exactExists && onCreate && normalizedQuery) {
                    handleCreateClick();
                  }
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full min-h-[38px] px-2.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none font-mono text-xs text-white"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-dome-border/60">
            {filtered.map((opt) => {
              const isSelected = opt.id === value;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  className={`w-full min-h-[42px] px-3 py-2 flex items-center justify-between text-left text-xs font-mono uppercase cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-dome-surface text-dome-ember font-bold"
                      : "text-white hover:bg-dome-surface"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <span className="text-dome-ember shrink-0">✓</span>}
                </button>
              );
            })}

            {filtered.length === 0 && !onCreate && (
              <div className="px-3 py-3 font-mono text-xs text-dome-muted">
                Sin coincidencias.
              </div>
            )}

            {onCreate && normalizedQuery && !exactExists && (
              <button
                type="button"
                disabled={creating}
                onClick={handleCreateClick}
                className="w-full min-h-[44px] px-3 py-2.5 bg-dome-ember/15 hover:bg-dome-ember/25 border-t border-dome-ember/40 text-left font-mono text-xs text-dome-ember font-bold flex items-center gap-2 cursor-pointer"
              >
                <span>+</span>
                <span className="truncate">
                  {creating
                    ? `Creando "${normalizedQuery.toUpperCase()}"...`
                    : `${createLabelPrefix} "${normalizedQuery.toUpperCase()}"`}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
