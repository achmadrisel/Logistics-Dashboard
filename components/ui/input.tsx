import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-border bg-white px-3.5 text-[15px] text-gray-900 shadow-sm transition-[border-color,box-shadow,background-color] duration-150 ease-out outline-none file:inline-flex file:h-8 file:border-0 file:rounded-sm file:bg-brand-50 file:px-3 file:text-sm file:font-semibold file:text-primary placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-brand-600 focus-visible:shadow-focus disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 aria-invalid:border-danger aria-invalid:shadow-[0_0_0_3px_rgb(220_38_38_/_0.15)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
