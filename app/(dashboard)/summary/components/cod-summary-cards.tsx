import Link from "next/link";

import type { CodSummary } from "@/types/api";
import { Button } from "@/components/ui/button";
import { formatPercent, formatRupiah } from "@/utils/format";

export function CodSummaryCards({ summary }: { summary: CodSummary }) {
  const total = summary.remainingTotal + summary.paidTotal;
  const remainingPercent = total === 0 ? 0 : (summary.remainingTotal / total) * 100;
  const paidPercent = total === 0 ? 0 : (summary.paidTotal / total) * 100;
  const isEmpty = total === 0 && summary.lostCount === 0 && summary.processCount === 0;

  if (isEmpty) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="max-w-[56ch] text-[15px] leading-[1.6] text-gray-700">
          Belum ada catatan COD. Ekstrak PDF atau sinkronkan data karyawan untuk mengisi ringkasan.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/cod">Ekstrak PDF COD</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sync">Sinkronisasi data</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-quiet p-5">
          <h2 className="text-[13px] font-semibold text-gray-500">Sisa tanggungan</h2>
          <p className="mt-2 text-[clamp(1.9rem,4.4vw,2.6rem)] leading-none font-bold text-danger tabular-nums">
            {formatRupiah(summary.remainingTotal) ?? "Rp 0"}
          </p>
          <p className="mt-2 text-[13px] text-gray-500">
            {`${formatPercent(remainingPercent)} dari total tagihan`}
          </p>
        </section>

        <section className="card-quiet p-5">
          <h2 className="text-[13px] font-semibold text-gray-500">Total pembayaran</h2>
          <p className="mt-2 text-[clamp(1.9rem,4.4vw,2.6rem)] leading-none font-bold text-success tabular-nums">
            {formatRupiah(summary.paidTotal) ?? "Rp 0"}
          </p>
          <p className="mt-2 text-[13px] text-gray-500">
            {`${formatPercent(paidPercent)} dari total tagihan`}
          </p>
        </section>
      </div>

      <section className="card-quiet p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">Komposisi tagihan</h2>
          <p className="text-[13px] text-gray-500 tabular-nums">
            {`Total ${formatRupiah(String(total)) ?? "Rp 0"}`}
          </p>
        </div>

        <div
          role="img"
          aria-label={`Porsi pembayaran ${formatPercent(paidPercent)}, porsi sisa ${formatPercent(remainingPercent)}`}
          className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-gray-100"
        >
          <div style={{ width: `${paidPercent}%` }} className="bg-success" />
          <div style={{ width: `${remainingPercent}%` }} className="bg-danger" />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-0.5">
            <dt className="text-[13px] text-gray-500">Dibayar</dt>
            <dd className="text-sm font-semibold text-gray-900 tabular-nums">
              {formatPercent(paidPercent)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 text-right">
            <dt className="text-[13px] text-gray-500">Sisa</dt>
            <dd className="text-sm font-semibold text-gray-900 tabular-nums">
              {formatPercent(remainingPercent)}
            </dd>
          </div>
        </dl>
      </section>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="card-quiet p-5">
          <dt className="text-[13px] font-semibold text-gray-500">Kasus gagal</dt>
          <dd className="mt-1 text-2xl font-bold text-danger tabular-nums">{summary.lostCount}</dd>
        </div>
        <div className="card-quiet p-5">
          <dt className="text-[13px] font-semibold text-gray-500">Kasus diproses</dt>
          <dd className="mt-1 text-2xl font-bold text-primary tabular-nums">
            {summary.processCount}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/cod-records">Buka catatan COD</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/cod">Ekstrak PDF COD</Link>
        </Button>
      </div>
    </div>
  );
}
