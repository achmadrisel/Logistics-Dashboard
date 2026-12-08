"use client";

import { formatRupiah } from "@/utils/format";
import type { CodRegionMetrics, CodRegionSummary } from "@/types/api";

type Props = {
  summary: CodRegionSummary | null;
  pending: boolean;
  message: string | null;
  onSelectRegion: (key: string) => void;
};

function MetricCells({ metrics }: { metrics: CodRegionMetrics }) {
  return (
    <>
      <td className="py-2 pr-3 text-right tabular-nums">{metrics.recordCount}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(metrics.nominalTotal)}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(metrics.paidTotal)}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(metrics.remainingTotal)}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{metrics.statusCounts.process}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{metrics.statusCounts.lost}</td>
      <td className="py-2 text-right tabular-nums">{metrics.statusCounts.close}</td>
    </>
  );
}

export function CodRegionSummaryTable({ summary, pending, message, onSelectRegion }: Props) {
  if (pending && summary === null) {
    return <p className="text-sm text-muted-foreground">Memuat ringkasan…</p>;
  }

  if (message !== null && summary === null) {
    return (
      <div
        className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
        role="alert"
      >
        {message}
      </div>
    );
  }

  if (summary === null) return null;

  if (summary.groups.length === 0) {
    return <p className="py-6 text-sm text-muted-foreground">Belum ada catatan COD.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="pb-2 font-medium">Kota/Kabupaten</th>
            <th className="pb-2 pr-3 text-right font-medium">Kasus</th>
            <th className="pb-2 pr-3 text-right font-medium">Nominal COD</th>
            <th className="pb-2 pr-3 text-right font-medium">Dibayar</th>
            <th className="pb-2 pr-3 text-right font-medium">Sisa</th>
            <th className="pb-2 pr-3 text-right font-medium">Proses</th>
            <th className="pb-2 pr-3 text-right font-medium">Lost</th>
            <th className="pb-2 text-right font-medium">Close</th>
          </tr>
        </thead>
        <tbody>
          {summary.groups.map((group) => (
            <tr key={group.key} className="border-t border-border/60">
              <td className="py-2 pr-3">
                <button
                  type="button"
                  className="text-left underline underline-offset-4"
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
          <tr className="border-t border-border font-semibold">
            <td className="py-2 pr-3">Total</td>
            <MetricCells metrics={summary.totals} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
