import Link from "next/link";

import type { CodImportResult } from "@/types/api";

import { StatusLabel } from "@/components/status-label";
import { ValueList, type ValueEntry } from "@/components/value-list";
import { formatDate, formatRupiah } from "@/utils/format";

function resultEntries(result: CodImportResult): ValueEntry[] {
  return [
    ["Karyawan", result.employee.fullName],
    ["NIK Karyawan", result.employee.nikKaryawan],
    ["Drop point", result.extracted.dropPoint],
    ["Tanggal", formatDate(result.extracted.documentDate)],
    ["Total COD", formatRupiah(result.codRecord.nominalCod)],
    ["Dibayar", formatRupiah(result.codRecord.paidAmount)],
    ["Sisa tagihan", formatRupiah(result.codRecord.remainingAmount)],
    ["Status", <StatusLabel key="status" status={result.codRecord.status} />],
  ];
}

export function CodExtractionCard({ result }: { result: CodImportResult }) {
  return (
    <section className="card-quiet flex flex-col gap-4 p-5">
      <h2 className="text-xl leading-[1.3] font-semibold text-gray-900">COD tercatat</h2>
      <ValueList entries={resultEntries(result)} />
      <Link
        href={`/cod-records/${result.codRecord.id}`}
        className="inline-flex h-9 items-center self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        Lihat catatan COD
      </Link>
    </section>
  );
}
