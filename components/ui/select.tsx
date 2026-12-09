import * as React from "react"

import { cn } from "@/lib/utils";

export type SelectProps = React.ComponentProps<"select">;

export function Select({ className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-md border border-border bg-white px-3.5 text-[15px] text-gray-900 shadow-sm transition-[border-color,box-shadow] duration-150 ease-out outline-none hover:border-gray-400 focus-visible:border-brand-600 focus-visible:shadow-focus disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400",
        className,
      )}
      {...props}
    />
  )
}
