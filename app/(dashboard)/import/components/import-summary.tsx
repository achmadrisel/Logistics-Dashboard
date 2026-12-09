import type { ImportSummary } from "@/types/api";

import { SubHeading } from "@/components/page-header";

const COUNTS: { key: CountKey; label: string }[] = [
  { key: "rowsRead", label: "Baris dibaca" },
  { key: "created", label: "Karyawan baru" },
  { key: "companies", label: "Perusahaan" },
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

type CountKey = keyof Pick<
  ImportSummary,
  | "rowsRead"
  | "created"
  | "companies"
  | "employmentRecords"
  | "bankAccounts"
  | "matched"
  | "updated"
  | "emergencyContacts"
  | "bankAccountsUpdated"
  | "skippedExisting"
  | "skippedUnmatched"
  | "duplicateInFile"
  | "invalidNik"
>;

export function ImportSummaryCard({ summary }: { summary: ImportSummary }) {
  return (
    <section className="card-quiet flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <SubHeading>Ringkasan Impor</SubHeading>
        <p className="text-[13px] text-muted-foreground">
          {`Sumber: ${summary.source} · Sheet: ${summary.sheet} · ${summary.rowsRead} baris dibaca`}
        </p>
      </div>

      <dl className="grid gap-x-8 sm:grid-cols-2">
        {COUNTS.map((count) => (
          <div
            key={count.key}
            className="flex items-baseline justify-between gap-3 border-b border-gray-100 py-2 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
          >
            <dt className="text-sm text-gray-700">{count.label}</dt>
            <dd className="font-semibold text-gray-900 tabular-nums">{summary[count.key]}</dd>
          </div>
        ))}
      </dl>

      {summary.warnings.length > 0 ? (
        <details className="text-sm">
          <summary className="flex h-9 items-center font-semibold text-gray-700">
            {`Peringatan (${summary.warnings.length})`}
          </summary>
          <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-[13px] text-muted-foreground">
            {summary.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
