"use client";

import { useState } from "react";
import { Upload, X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { District, InstitutionType } from "@/types/database";
import { INSTITUTION_TYPES } from "@/lib/constants/districts";
import {
  institutionSchema,
  type InstitutionInput,
} from "@/lib/validators/institution";

interface CsvImportModalProps {
  open: boolean;
  districts: District[];
  onClose: () => void;
  onImport: (
    rows: InstitutionInput[]
  ) => Promise<{ ok: boolean; error?: string }>;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function CsvImportModal({
  open,
  districts,
  onClose,
  onImport,
}: CsvImportModalProps) {
  const [validRows, setValidRows] = useState<InstitutionInput[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  if (!open) return null;

  const districtByName = new Map(
    districts.map((d) => [d.name.toLowerCase(), d.id])
  );
  const districtById = new Set(districts.map((d) => d.id));

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setServerError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setErrors(["CSV must include a header row and at least one data row."]);
        setValidRows([]);
        return;
      }

      const headers = parseCsvLine(lines[0]!).map((h) => h.toLowerCase());
      const parsedValid: InstitutionInput[] = [];
      const rowErrors: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]!);
        const get = (keys: string[]) => {
          const idx = headers.findIndex((h) => keys.some((k) => h.includes(k)));
          return idx >= 0 ? cols[idx] ?? "" : "";
        };

        const rawDistrict = get(["district"]).toLowerCase();
        const districtId = districtById.has(rawDistrict)
          ? rawDistrict
          : districtByName.get(rawDistrict) ?? "";

        const rawType = get(["type"]) as InstitutionType;
        const instType = INSTITUTION_TYPES.includes(rawType)
          ? rawType
          : "Engineering College";

        const stageNum = Number(get(["stage"])) || 1;
        const valNum = Number(get(["value", "inr"])) || 0;

        const candidate = {
          district_id: districtId,
          name: get(["institution", "name"]),
          institution_type: instType,
          contact_person: get(["contact", "person"]),
          mobile: get(["mobile", "phone"]) || null,
          email: get(["email"]) || null,
          pipeline_stage: Math.min(9, Math.max(1, stageNum)),
          mou_status: stageNum >= 7 ? ("signed" as const) : ("not_signed" as const),
          coe_status: "none" as const,
          programmes_conducted: 0,
          est_value_inr: valNum,
        };

        const res = institutionSchema.safeParse(candidate);
        if (res.success) {
          parsedValid.push(res.data);
        } else {
          rowErrors.push(
            `Row ${i + 1}: ${res.error.issues[0]?.message ?? "Invalid row"}`
          );
        }
      }

      setValidRows(parsedValid);
      setErrors(rowErrors);
    };
    reader.readAsText(file);
  }

  async function handleConfirmImport() {
    if (validRows.length === 0) return;
    setImporting(true);
    setServerError(null);
    try {
      const res = await onImport(validRows);
      if (!res.ok) {
        setServerError(res.error ?? "Import failed.");
      } else {
        onClose();
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import Institutions CSV"
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Bulk Import Institutions (CSV)
            </h2>
            <p className="text-xs text-slate-500">
              Columns: District, Name, Type, Contact Person, Mobile, Email, Stage, Value
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 hover:border-blue-500 hover:bg-blue-50/40">
            <Upload className="h-6 w-6 text-blue-600" />
            <span className="mt-2 font-medium text-slate-800">
              Choose a `.csv` file to validate
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {serverError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {validRows.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                <strong>{validRows.length}</strong> valid row(s) ready to import.
              </span>
            </div>
          )}

          {errors.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <div className="font-semibold">
                {errors.length} row(s) skipped due to validation errors:
              </div>
              {errors.slice(0, 10).map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={validRows.length === 0 || importing}
            onClick={handleConfirmImport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Import {validRows.length} Institutions
          </button>
        </div>
      </div>
    </div>
  );
}
