import type { CodSummary } from "@/types/api";
import { Card } from "@/components/ui/card";
import { formatPercent, formatRupiah } from "@/utils/format";

export function CodSummaryCards({ summary }: { summary: CodSummary }) {
  const total = summary.remainingTotal + summary.paidTotal;
  const remainingPercent = total === 0 ? 0 : (summary.remainingTotal / total) * 100;
  const paidPercent = total === 0 ? 0 : (summary.paidTotal / total) * 100;

  const cards = [
    { label: "Sisa Tanggungan", value: formatRupiah(summary.remainingTotal) ?? "—" },
    { label: "Total Pembayaran", value: formatRupiah(summary.paidTotal) ?? "—" },
    { label: "Presentase Tanggungan", value: formatPercent(remainingPercent) },
    { label: "Presentase Pembayaran", value: formatPercent(paidPercent) },
    { label: "Jumlah Lost", value: String(summary.lostCount) },
    { label: "Jumlah Process", value: String(summary.processCount) },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.label} className="gap-2 p-5">
          <p className="text-sm text-muted-foreground">{card.label}</p>
          <p className="text-2xl leading-tight font-semibold tracking-tight">{card.value}</p>
        </Card>
      ))}
    </div>
  );
}
