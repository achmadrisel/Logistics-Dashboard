import type { ReactNode } from "react";

export type ValueEntry = readonly [label: string, value: ReactNode];

function isEmpty(value: ReactNode) {
  return value === null || value === undefined || value === "";
}

export function ValueList({ entries }: { entries: ValueEntry[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-[15px] leading-[1.5] break-words text-gray-900 tabular-nums">
            {isEmpty(value) ? <span className="text-gray-400">—</span> : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
