"use client";

import { useState } from "react";

import { importWorkbook, type ImportResult } from "@/lib/employee-api";

import styles from "../dashboard.module.css";

const COUNTS: { key: keyof CountedSummary; label: string }[] = [
  { key: "rowsRead", label: "Baris dibaca" },
  { key: "created", label: "Karyawan baru" },
  { key: "employmentRecords", label: "Data kepegawaian" },
  { key: "bankAccounts", label: "Rekening bank" },
  { key: "matched", label: "Cocok" },
  { key: "updated", label: "Diperbarui" },
  { key: "emergencyContacts", label: "Kontak darurat" },
  { key: "bankAccountsUpdated", label: "Rekening diperbarui" },
  { key: "skippedExisting", label: "Dilewati (sudah ada)" },
  { key: "skippedUnmatched", label: "Dilewati (tidak cocok)" },
  { key: "duplicateInFile", label: "Duplikat dalam file" },
  { key: "invalidNik", label: "NIK tidak valid" },
];

type CountedSummary = Record<
  | "rowsRead"
  | "created"
  | "employmentRecords"
  | "bankAccounts"
  | "matched"
  | "updated"
  | "emergencyContacts"
  | "bankAccountsUpdated"
  | "skippedExisting"
  | "skippedUnmatched"
  | "duplicateInFile"
  | "invalidNik",
  number
>;

export function ImportPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file === null || pending) return;

    setPending(true);
    setResult(await importWorkbook(file));
    setPending(false);
  }

  return (
    <div>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="workbook">
            File XLSX
          </label>
          <input
            className={styles.input}
            id="workbook"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <p className={styles.hint}>{file?.name ?? "Belum ada file dipilih"}</p>
        </div>
        <div className={styles.actions}>
          <button className={styles.button} type="submit" disabled={file === null || pending}>
            {pending ? "Mengimpor…" : "Impor"}
          </button>
        </div>
        <p className={styles.hint}>Impor file master (±10 MB) bisa memakan waktu sampai 30 detik.</p>
      </form>

      <p className={styles.status} role="status" aria-live="polite">
        {pending ? "Mengimpor file…" : ""}
      </p>

      {result !== null && !result.ok ? (
        <p className={styles.noticeError} role="alert">
          {result.message}
        </p>
      ) : null}

      {result !== null && result.ok ? (
        <>
          <p className={styles.cardMeta}>
            {`Sumber: ${result.summary.source} · Sheet: ${result.summary.sheet} · ${result.summary.rowsRead} baris dibaca`}
          </p>
          <dl className={styles.counts}>
            {COUNTS.map((count) => (
              <div key={count.key} className={styles.count}>
                <dt className={styles.countLabel}>{count.label}</dt>
                <dd>{result.summary[count.key]}</dd>
              </div>
            ))}
          </dl>
          {result.summary.warnings.length > 0 ? (
            <details className={styles.warnings}>
              <summary>{`Peringatan (${result.summary.warnings.length})`}</summary>
              <ul>
                {result.summary.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
