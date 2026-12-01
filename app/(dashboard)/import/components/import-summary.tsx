import type { ImportSummary } from "@/types/api";

import { Card } from "@/components/ui/card";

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
    <Card className="mt-4 gap-4 p-4">
      <p className="text-sm text-muted-foreground">
        {`Sumber: ${summary.source} · Sheet: ${summary.sheet} · ${summary.rowsRead} baris dibaca`}
      </p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {COUNTS.map((count) => (
          <div
            key={count.key}
            className="flex justify-between gap-3 border-b border-border/60 py-1.5"
          >
            <dt className="text-muted-foreground">{count.label}</dt>
            <dd>{summary[count.key]}</dd>
          </div>
        ))}
      </dl>
      {summary.warnings.length > 0 ? (
        <details className="mt-2 text-sm leading-relaxed">
          <summary className="cursor-pointer font-semibold">
            {`Peringatan (${summary.warnings.length})`}
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
            {summary.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </Card>
  );
}
