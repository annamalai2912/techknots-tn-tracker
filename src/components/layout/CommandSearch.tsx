"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, MapPin, Building2, X } from "lucide-react";
import type { District, Institution } from "@/types/database";
import { DISTRICT_STATUS_META } from "@/lib/constants/districts";

interface CommandSearchProps {
  districts: District[];
  institutions: Institution[];
  onSelectDistrict: (districtId: string) => void;
  onSelectInstitution: (institution: Institution) => void;
}

export function CommandSearch({
  districts,
  institutions,
  onSelectDistrict,
  onSelectInstitution,
}: CommandSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        districts: districts.slice(0, 5),
        institutions: institutions.slice(0, 5),
      };
    }

    return {
      districts: districts
        .filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.region.toLowerCase().includes(q)
        )
        .slice(0, 6),
      institutions: institutions
        .filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.contact_person.toLowerCase().includes(q) ||
            (districtMap.get(i.district_id)?.toLowerCase().includes(q) ?? false)
        )
        .slice(0, 6),
    };
  }, [query, districts, institutions, districtMap]);

  const hasResults =
    results.districts.length > 0 || results.institutions.length > 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search districts, colleges..."
          aria-label="Search districts or institutions"
          className={`h-9 w-full rounded-md border border-slate-300 bg-slate-50 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-800 ${
            query ? "pr-8" : "pr-3 sm:pr-14"
          }`}
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 rounded p-0.5 text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-slate-400 sm:inline-block">
            ⌘ K
          </kbd>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {!hasResults ? (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              No districts or institutions match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.districts.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Districts
                  </div>
                  {results.districts.map((d) => {
                    const meta = DISTRICT_STATUS_META[d.status];
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSelectDistrict(d.id);
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2 font-medium text-slate-900">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {d.name}
                          <span className="text-xs font-normal text-slate-400">
                            {d.region}
                          </span>
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
                        >
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {results.institutions.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Institutions
                  </div>
                  {results.institutions.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => {
                        onSelectInstitution(inst);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 font-medium text-slate-900">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{inst.name}</span>
                        </span>
                        <span className="ml-5.5 block truncate text-xs text-slate-500">
                          {districtMap.get(inst.district_id) ?? inst.district_id} •{" "}
                          {inst.contact_person}
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 text-xs font-medium tabular-nums text-slate-500">
                        Stage {inst.pipeline_stage}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
