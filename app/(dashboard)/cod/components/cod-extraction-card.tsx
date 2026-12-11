import { Fragment } from "react";
import Link from "next/link";

import type { CodImportResult } from "@/types/api";

import { formatDate, formatRupiah } from "@/utils/format";
import { Card } from "@/components/ui/card";

type Entry = readonly [label: string, value: string | null];

function resultEntries(result: CodImportResult): Entry[] {
  return [
    ["Karyawan", result.employee.fullName],
    ["NIK Karyawan", result.employee.nikKaryawan],
    ["Drop point", result.extracted.dropPoint],
    ["Tanggal", formatDate(result.extracted.documentDate)],
    ["Total COD", formatRupiah(result.codRecord.nominalCod)],
    ["Dibayar", formatRupiah(result.codRecord.paidAmount)],
    ["Sisa tagihan", formatRupiah(result.codRecord.remainingAmount)],
    ["Status", result.codRecord.status],
  ];
}

export function CodExtractionCard({ result }: { result: CodImportResult }) {
  return (
    <Card className="mt-4 gap-4 p-5">
      <h3 className="font-heading text-lg leading-snug font-semibold">COD tercatat</h3>
      <dl className="grid grid-cols-[minmax(120px,170px)_1fr] gap-x-4 gap-y-1.5 text-sm leading-relaxed">
        {resultEntries(result).map(([label, value]) => (
          <Fragment key={label}>
            <dt className="text-muted-foreground break-words">{label}</dt>
            <dd className="break-words">{value === null || value === "" ? "—" : value}</dd>
          </Fragment>
        ))}
      </dl>
      <Link
        href={`/cod-records/${result.codRecord.id}`}
        className="text-sm underline underline-offset-4"
      >
        Lihat catatan COD
      </Link>
    </Card>
  );
}
