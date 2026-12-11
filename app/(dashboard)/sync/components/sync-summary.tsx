import type { MasterSyncSummary } from "@/types/api";

import { Card } from "@/components/ui/card";

const COUNTS: { key: CountKey; label: string }[] = [
  { key: "companies", label: "Perusahaan" },
  { key: "created", label: "Karyawan baru" },
  { key: "updated", label: "Karyawan diperbarui" },
  { key: "employmentInserted", label: "Kepegawaian baru" },
  { key: "employmentUpdated", label: "Kepegawaian diperbarui" },
  { key: "bankInserted", label: "Rekening baru" },
  { key: "bankUpdated", label: "Rekening diperbarui" },
  { key: "contactsInserted", label: "Kontak darurat baru" },
  { key: "contactsUpdated", label: "Kontak darurat diperbarui" },
  { key: "invalidNik", label: "NIK tidak valid" },
  { key: "duplicateNik", label: "Duplikat NIK" },
  { key: "nikKaryawanConflicts", label: "Konflik NIK Karyawan" },
];

type CountKey = keyof Pick<
  MasterSyncSummary,
  | "companies"
  | "created"
  | "updated"
  | "employmentInserted"
  | "employmentUpdated"
  | "bankInserted"
  | "bankUpdated"
  | "contactsInserted"
  | "contactsUpdated"
  | "invalidNik"
  | "duplicateNik"
  | "nikKaryawanConflicts"
>;

export function SyncSummaryCard({ summary }: { summary: MasterSyncSummary }) {
  return (
    <Card className="mt-4 gap-4 p-4">
      <p className="text-sm text-muted-foreground">
        {`Sumber: API · ${summary.fetched.master} karyawan · ${summary.fetched.site} site`}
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
