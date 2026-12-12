"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Upload, X, AlertCircle, CheckCircle2, Loader2, Download } from "lucide-react";
import type {
  CoeStatus,
  District,
  InstitutionType,
  MouStatus,
} from "@/types/database";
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

  function processRecords(records: Record<string, unknown>[]) {
    if (records.length === 0) {
      setErrors(["No data rows found in the uploaded file."]);
      setValidRows([]);
      return;
    }

    const parsedValid: InstitutionInput[] = [];
    const rowErrors: string[] = [];

    records.forEach((rawRow, idx) => {
      const normalized = new Map<string, string>();
      for (const [k, v] of Object.entries(rawRow)) {
        normalized.set(k.trim().toLowerCase(), v === null || v === undefined ? "" : String(v).trim());
      }

      const get = (keys: string[]) => {
        for (const k of keys) {
          if (normalized.has(k)) return normalized.get(k) ?? "";
        }
        for (const [colKey, val] of normalized.entries()) {
          if (keys.some((k) => colKey.includes(k))) return val;
        }
        return "";
      };

      const instName = get(["institution_name", "institution", "name"]);
      if (instName.toLowerCase() === "example college of engineering") {
        return; // Skip untouched sample row
      }

      const rawDistrict = get(["district"]).toLowerCase();
      const districtId = districtById.has(rawDistrict)
        ? rawDistrict
        : districtByName.get(rawDistrict) ?? "";

      const rawType = get(["institution_type", "type"]) as InstitutionType;
      const instType = INSTITUTION_TYPES.includes(rawType)
        ? rawType
        : "Engineering College";

      const stageNum = Math.min(
        9,
        Math.max(1, Number(get(["pipeline_stage", "stage"])) || 1)
      );
      const rawMou = get(["mou_status", "mou"]) as MouStatus;
      const mouStatus: MouStatus = [
        "signed",
        "in_progress",
        "not_signed",
        "expired",
      ].includes(rawMou)
        ? rawMou
        : stageNum >= 7
        ? "signed"
        : "not_signed";

      const rawCoe = get(["coe_status", "coe"]) as CoeStatus;
      const coeStatus: CoeStatus = [
        "none",
        "proposed",
        "approved",
        "active",
      ].includes(rawCoe)
        ? rawCoe
        : "none";

      const candidate = {
        district_id: districtId,
        name: instName,
        institution_type: instType,
        department: get(["department", "dept"]) || null,
        contact_person:
          get(["contact_person", "contact"]) || "Principal / Placement Office",
        designation: get(["designation", "role"]) || null,
        mobile: get(["mobile", "phone"]) || null,
        email: get(["email"]) || null,
        pipeline_stage: stageNum,
        mou_status: mouStatus,
        coe_status: coeStatus,
        mou_signing_date: get(["mou_signing_date", "signing_date"]) || null,
        mou_expiry_date: get(["mou_expiry_date", "expiry_date"]) || null,
        last_followup_date: get(["last_followup_date"]) || null,
        next_followup_date: get(["next_followup_date", "followup"]) || null,
        programmes_conducted: Number(get(["programmes_conducted", "programmes"])) || 0,
        est_value_inr: Number(get(["est_value_inr", "value", "inr"])) || 0,
        mou_doc_ref: get(["mou_doc_ref", "doc_ref"]) || null,
        remarks: get(["remarks", "notes"]) || null,
        assigned_to: null,
      };

      const res = institutionSchema.safeParse(candidate);
      if (res.success) {
        parsedValid.push(res.data);
      } else {
        rowErrors.push(
          `Row ${idx + 2}: ${res.error.issues[0]?.message ?? "Invalid row"}`
        );
      }
    });

    setValidRows(parsedValid);
    setErrors(rowErrors);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setServerError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const buffer = reader.result as ArrayBuffer;
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setErrors(["No worksheet found in uploaded file."]);
          return;
        }
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) return;
        const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
          defval: "",
        });
        processRecords(records);
      } catch {
        setErrors(["Unable to read file. Upload a valid .xlsx or .csv file."]);
      }
    };
    reader.readAsArrayBuffer(file);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bulk Import Institutions"
    >
      <div className="tk-glass-strong tk-animate-modal flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/60 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Bulk Import Institutions (.xlsx / .csv)
            </h2>
            <p className="text-xs text-slate-500">
              Supports formatted Excel workbook &amp; CSV (up to 200 rows)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/templates/techknots-institutions-template.xlsx"
              download="techknots-institutions-template.xlsx"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-emerald-900 hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5" />
              Excel Template
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-white/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 hover:border-emerald-800 hover:bg-emerald-50/40">
            <Upload className="h-6 w-6 text-emerald-800" />
            <span className="mt-2 font-medium text-slate-800">
              Choose an `.xlsx` or `.csv` file to validate
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,text/csv"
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

        <div className="flex justify-end gap-2 border-t border-white/60 bg-white/50 px-5 py-3">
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
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Import {validRows.length} Institutions
          </button>
        </div>
      </div>
    </div>
  );
}
