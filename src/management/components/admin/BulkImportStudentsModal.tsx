"use client";

import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { adminApi } from "../../lib/api";

export const EXCEL_TEMPLATE_HEADERS = [
  "full_name",
  "email",
  "mobile_number",
  "college_name",
  "degree_branch",
  "current_year",
  "roll_number",
  "district",
  "gender",
  "dob",
  "cgpa",
  "batch",
  "role",
];

function normalizeHeader(header: string) {
  return String(header || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeYearPreview(raw: unknown) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return "Unspecified";
  if (s === "1" || s === "i" || s.includes("1st") || s.includes("first")) return "1st Year";
  if (s === "2" || s === "ii" || s.includes("2nd") || s.includes("second")) return "2nd Year";
  if (s === "3" || s === "iii" || s.includes("3rd") || s.includes("third")) return "3rd Year";
  if (s === "4" || s === "iv" || s.includes("4th") || s.includes("fourth")) return "4th Year";
  return String(raw).trim();
}

export default function BulkImportStudentsModal({
  isOpen,
  onClose,
  onImported,
}: {
  isOpen: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [sendWelcomeEmails, setSendWelcomeEmails] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    summary: {
      total: number;
      created: number;
      skippedDuplicates: number;
      failed: number;
      emailsSent: number;
    };
    details?: {
      failed?: { row: number; email: string; reason: string }[];
      skipped?: { row: number; email: string; reason: string }[];
    };
  } | null>(null);

  const preview = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    const byGroup = new Map<string, number>();

    rows.forEach((r) => {
      const name = String(r.full_name || r.name || "").trim();
      const email = String(r.email || "").trim();
      const ok = Boolean(name && email && /^[^\s@,;<>]+@[^\s@,;<>]+$/.test(email));
      if (ok) {
        valid++;
        const isAlumni = String(r.role || "").trim().toLowerCase() === "alumni";
        const key = isAlumni ? "Alumni" : normalizeYearPreview(r.current_year || r.year);
        byGroup.set(key, (byGroup.get(key) || 0) + 1);
      } else {
        invalid++;
      }
    });

    return {
      valid,
      invalid,
      groups: Array.from(byGroup.entries()).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })),
    };
  }, [rows]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (importing) return;
    setFileName("");
    setRows([]);
    setErrorMsg("");
    setResult(null);
    setSendWelcomeEmails(false);
    onClose();
  };

  const handleDownloadTemplate = () => {
    const sampleRows = [
      {
        full_name: "Arun Kumar",
        email: "arun.example@gmail.com",
        mobile_number: "9876543210",
        college_name: "PSG College of Technology",
        degree_branch: "B.E CSE",
        current_year: "2nd Year",
        roll_number: "24CS001",
        district: "Coimbatore",
        gender: "Male",
        dob: "2006-05-14",
        cgpa: "8.4",
        batch: "2024-2028",
        role: "student",
      },
      {
        full_name: "Priya S",
        email: "priya.example@gmail.com",
        mobile_number: "9876543211",
        college_name: "Sri Krishna College of Engineering",
        degree_branch: "B.Tech IT",
        current_year: "4th Year",
        roll_number: "21IT018",
        district: "Madurai",
        gender: "Female",
        dob: "2003-09-22",
        cgpa: "8.9",
        batch: "2021-2025",
        role: "alumni",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows, { header: EXCEL_TEMPLATE_HEADERS });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students_Import");
    XLSX.writeFile(wb, "Maatram_Students_Import_Template.xlsx");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setResult(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, { defval: "" });
      const normalized = rawJson.map((obj) => {
        const clean: Record<string, any> = {};
        Object.entries(obj).forEach(([k, v]) => {
          clean[normalizeHeader(k)] = v;
        });
        return clean;
      });
      if (!normalized.length) {
        setErrorMsg("The selected sheet is empty.");
        setRows([]);
        return;
      }
      if (normalized.length > 500) {
        setErrorMsg("Please split files larger than 500 rows into smaller batches.");
        setRows([]);
        return;
      }
      setFileName(file.name);
      setRows(normalized);
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not read this Excel/CSV file.");
      setRows([]);
    } finally {
      e.target.value = "";
    }
  };

  const handleImport = async () => {
    if (!rows.length || importing) return;
    setImporting(true);
    setErrorMsg("");
    const res = await adminApi.bulkImportStudents({ rows, sendWelcomeEmails });
    setImporting(false);
    if (res.success && res.summary) {
      setResult({ summary: res.summary, details: res.details });
      if (res.summary.created > 0) onImported();
    } else {
      setErrorMsg(res.message || "Bulk import failed.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm !m-0 p-4"
      onClick={resetAndClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-import-title"
        className="w-full max-w-xl space-y-4 rounded-xl border border-black/15 bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/10 pb-3">
          <div>
            <h2 id="bulk-import-title" className="font-heading text-base font-bold text-black">
              Import Students (Excel / CSV)
            </h2>
            <p className="text-[11px] text-black/65">
              Bulk-add existing year-wise students or alumni safely without duplicates.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={resetAndClose}
            className="cursor-pointer rounded-md p-1 text-black/65 hover:bg-black/5 hover:text-black"
          >
            <XMarkIcon className="size-5" />
          </button>
        </div>

        {/* Step 1: Template Download */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 bg-black/[0.02] px-3.5 py-2.5">
          <p className="text-xs text-black/75">
            Columns: <span className="font-mono text-[10px]">full_name, email, college_name, current_year, role…</span>
          </p>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-black/15 bg-white px-3 py-1.5 text-[11px] font-bold text-black hover:bg-brand/20"
          >
            <ArrowDownTrayIcon className="size-3.5" />
            Template (.xlsx)
          </button>
        </div>

        {/* Step 2: File Picker */}
        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-dashed border-black/15 bg-black/5 px-4 py-4 transition hover:border-brand hover:bg-brand/10">
          <ArrowUpTrayIcon className="size-5 text-black/65" />
          <div className="text-left">
            <p className="font-heading text-xs font-bold text-black">
              {fileName || "Click to choose .xlsx, .xls, or .csv file"}
            </p>
            <p className="text-[10px] text-black/60">Max 500 rows per import</p>
          </div>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Live Preview Summary */}
        {rows.length > 0 && !result && (
          <div className="space-y-2.5 rounded-lg border border-black/10 p-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-black px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                {rows.length} rows
              </span>
              <span className="rounded-full bg-brand/25 px-2.5 py-0.5 font-mono text-[11px] font-bold text-black">
                {preview.valid} valid
              </span>
              {preview.invalid > 0 && (
                <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-red-700">
                  {preview.invalid} missing name/email
                </span>
              )}
            </div>
            {preview.groups.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {preview.groups.map(([label, count]) => (
                  <span
                    key={label}
                    className="rounded-md border border-black/10 bg-black/[0.03] px-2 py-0.5 text-[11px] font-semibold text-black"
                  >
                    {label}: <strong className="font-mono">{count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Welcome Email Toggle */}
        {!result && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-black/15 bg-black/[0.02] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-black">Send Welcome Email</p>
              <p className="text-[11px] text-black/65">
                Email imported students a link to set their password via OTP
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sendWelcomeEmails}
              onClick={() => setSendWelcomeEmails((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                sendWelcomeEmails ? "bg-brand" : "bg-black/20"
              }`}
            >
              <span
                className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                  sendWelcomeEmails ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </p>
        )}

        {/* Import Result */}
        {result && (
          <div className="space-y-2 rounded-lg border border-brand/60 bg-brand/15 p-4 text-xs">
            <div className="flex items-center gap-2 font-heading font-bold text-black">
              <CheckCircleIcon className="size-4" />
              Import Complete
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-[11px]">
              <span>Created: <strong>{result.summary.created}</strong></span>
              <span>Skipped duplicates: <strong>{result.summary.skippedDuplicates}</strong></span>
              <span>Failed: <strong>{result.summary.failed}</strong></span>
              {result.summary.emailsSent > 0 && (
                <span>Emails sent: <strong>{result.summary.emailsSent}</strong></span>
              )}
            </div>
            {Boolean(result.details?.failed?.length) && (
              <ul className="mt-2 max-h-24 overflow-y-auto space-y-0.5 text-[11px] text-red-800">
                {result.details?.failed?.map((f, idx) => (
                  <li key={idx}>Row {f.row} ({f.email}): {f.reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-black/10 pt-3">
          <button
            type="button"
            disabled={importing}
            onClick={resetAndClose}
            className="cursor-pointer rounded-md px-4 py-2 text-xs font-bold text-black hover:bg-black/5"
          >
            {result ? "Done" : "Cancel"}
          </button>
          {!result && (
            <button
              type="button"
              disabled={!rows.length || preview.valid === 0 || importing}
              onClick={() => void handleImport()}
              className="cursor-pointer rounded-md bg-brand px-4 py-2 text-xs font-bold text-black hover:brightness-95 disabled:opacity-50"
            >
              {importing ? "Importing…" : `Import ${preview.valid || ""} Student${preview.valid === 1 ? "" : "s"}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
