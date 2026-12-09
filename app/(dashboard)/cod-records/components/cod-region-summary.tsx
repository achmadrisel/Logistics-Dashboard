"use client";

import { formatRupiah } from "@/utils/format";
import type { CodRegionMetrics, CodRegionSummary } from "@/types/api";

import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";

type Props = {
  summary: CodRegionSummary | null;
  pending: boolean;
  message: string | null;
  hasFilters: boolean;
  onSelectRegion: (key: string) => void;
  onReset: () => void;
  onRetry: () => void;
};

const TH =
  "bg-page px-3 py-2.5 text-right text-xs font-semibold tracking-[0.04em] text-gray-500 uppercase";

function MetricCells({ metrics }: { metrics: CodRegionMetrics }) {
  return (
    <>
      <td className="px-3 text-right tabular-nums">{metrics.recordCount}</td>
      <td className="px-3 text-right tabular-nums">{formatRupiah(metrics.nominalTotal)}</td>
      <td className="px-3 text-right tabular-nums">{formatRupiah(metrics.paidTotal)}</td>
      <td className="px-3 text-right font-semibold text-danger tabular-nums">
        {formatRupiah(metrics.remainingTotal)}
      </td>
      <td className="px-3 text-right tabular-nums">{metrics.statusCounts.process}</td>
      <td className="px-3 text-right tabular-nums">{metrics.statusCounts.lost}</td>
      <td className="px-3 text-right tabular-nums">{metrics.statusCounts.close}</td>
    </>
  );
}

export function CodRegionSummaryTable({
  summary,
  pending,
  message,
  hasFilters,
  onSelectRegion,
  onReset,
  onRetry,
}: Props) {
  if (pending && summary === null) {
    return (
      <p role="status" className="text-[13px] text-muted-foreground">
        Memuat ringkasan…
      </p>
    );
  }

  if (message !== null && summary === null) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Notice>{message}</Notice>
        <Button type="button" variant="outline" onClick={onRetry}>
          Muat ulang
        </Button>
      </div>
    );
  }

  if (summary === null) return null;

  if (summary.groups.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-gray-500">
          {hasFilters
            ? "Tidak ada catatan yang cocok dengan filter ini."
            : "Belum ada catatan COD untuk dikelompokkan per kota/kabupaten."}
        </p>
        {hasFilters ? (
          <Button type="button" variant="outline" onClick={onReset}>
            Atur ulang filter
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="bg-page px-3 py-2.5 text-left text-xs font-semibold tracking-[0.04em] text-gray-500 uppercase">
              Kota/Kabupaten
            </th>
            <th className={TH}>Kasus</th>
            <th className={TH}>Nominal COD</th>
            <th className={TH}>Dibayar</th>
            <th className={TH}>Sisa</th>
            <th className={TH}>Diproses</th>
            <th className={TH}>Gagal</th>
            <th className={TH}>Selesai</th>
          </tr>
        </thead>
        <tbody>
          {summary.groups.map((group) => (
            <tr
              key={group.key}
              className="h-12 border-b border-gray-100 transition-colors duration-150 hover:bg-brand-50"
            >
              <td className="px-3">
                <button
                  type="button"
                  className="text-left font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => onSelectRegion(group.key)}
                >
                  {group.label}
                </button>
              </td>
              <MetricCells metrics={group} />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-gray-200 font-semibold">
            <td className="px-3 py-2.5">Total</td>
            <MetricCells metrics={summary.totals} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
