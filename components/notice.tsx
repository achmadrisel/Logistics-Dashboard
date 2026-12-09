import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tone = "danger" | "warning" | "success" | "info";

const TONES: Record<Tone, { box: string; iconColor: string; Icon: LucideIcon; label: string }> = {
  danger: {
    box: "bg-danger-bg border-danger",
    iconColor: "text-danger",
    Icon: AlertCircle,
    label: "Gagal",
  },
  warning: {
    box: "bg-warning-bg border-warning",
    iconColor: "text-warning",
    Icon: AlertTriangle,
    label: "Perhatian",
  },
  success: {
    box: "bg-success-bg border-success",
    iconColor: "text-success",
    Icon: CheckCircle2,
    label: "Berhasil",
  },
  info: {
    box: "bg-info-bg border-info",
    iconColor: "text-info",
    Icon: Info,
    label: "Info",
  },
};

const ROLES: Record<Tone, "alert" | "status"> = {
  danger: "alert",
  warning: "alert",
  success: "status",
  info: "status",
};

export function Notice({
  tone = "danger",
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { box, iconColor, Icon, label } = TONES[tone];

  return (
    <div
      role={ROLES[tone]}
      className={cn(
        "flex items-start gap-3 rounded-sm border border-l-4 px-3.5 py-3 text-[13px] leading-[1.5] text-gray-700",
        box,
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-[18px] shrink-0", iconColor)} strokeWidth={1.75} />
      <div className="flex min-w-0 flex-col gap-0.5 break-words">
        <span className="font-semibold text-gray-900">{title ?? label}</span>
        <span>{children}</span>
      </div>
    </div>
  );
}
