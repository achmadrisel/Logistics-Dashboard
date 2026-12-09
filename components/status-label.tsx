import type { CodStatus } from "@/types/api";
import { cn } from "@/lib/utils";

export const STATUS_LABELS: Record<CodStatus, string> = {
  process: "Diproses",
  lost: "Gagal",
  close: "Selesai",
};

const TONES: Record<CodStatus, string> = {
  process: "bg-brand-50 text-primary border-brand-200",
  lost: "bg-danger-bg text-danger border-[#fecaca]",
  close: "bg-success-bg text-success border-[#bbf7d0]",
};

export function StatusLabel({ status, className }: { status: CodStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap",
        TONES[status],
        className,
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
