import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";

import { cn } from "@/lib/utils";

type Props = {
  accept: string;
  file: File | null;
  onFile: (file: File | null) => void;
  inputId?: string;
  helper?: string;
  error?: string;
  describedBy?: string;
  disabled?: boolean;
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropzone({
  accept,
  file,
  onFile,
  inputId,
  helper,
  error,
  describedBy,
  disabled,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const helperId = useId();
  const errorId = useId();

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onFile(dropped);
  }

  if (file !== null) {
    return (
      <div className="flex flex-col gap-1.5">
        <div
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-md border bg-white px-4 py-3.5 shadow-sm",
            error ? "border-danger" : "border-border",
          )}
          aria-describedby={describedBy}
        >
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-sm bg-success-bg text-success"
          >
            <FileSpreadsheet className="size-5" strokeWidth={1.75} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold text-gray-900">{file.name}</span>
            <span className="text-[13px] text-gray-500">{formatSize(file.size)}</span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-semibold text-primary transition-colors duration-150 hover:border-brand-200 hover:bg-brand-50 focus-visible:shadow-focus focus-visible:outline-none disabled:text-gray-400"
          >
            Ganti
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label={`Hapus ${file.name}`}
            onClick={() => {
              onFile(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="grid size-9 place-items-center rounded-md text-gray-500 transition-colors duration-150 hover:bg-gray-100 hover:text-gray-900 focus-visible:shadow-focus focus-visible:outline-none disabled:text-gray-400"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            className="hidden"
            disabled={disabled}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => {
              const selected = event.target.files?.[0] ?? null;
              event.currentTarget.value = "";
              onFile(selected);
            }}
          />
        </div>
        {error ? (
          <p id={errorId} className="text-[13px] text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  const ariaDescribedBy = [
    helper ? helperId : null,
    error ? errorId : null,
    describedBy ?? null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-describedby={ariaDescribedBy || undefined}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "group flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-[12px] border-[1.5px] border-dashed px-4 py-6 text-center text-[15px] text-gray-700 transition-colors duration-150 ease-out focus-visible:shadow-focus focus-visible:outline-none",
          error
            ? "border-danger bg-danger-bg"
            : dragging
              ? "border-brand-600 bg-brand-100"
              : "border-brand-200 bg-brand-50 hover:border-brand-600 hover:bg-brand-100",
          disabled && "pointer-events-none cursor-not-allowed opacity-60",
        )}
      >
        <UploadCloud
          aria-hidden="true"
          className={cn("size-6", error ? "text-danger" : "text-primary")}
          strokeWidth={1.75}
        />
        <p>
          Seret file ke sini atau{" "}
          <span className="font-semibold text-primary underline-offset-2 group-hover:underline">
            Pilih File
          </span>
        </p>
        {helper === undefined ? null : (
          <p id={helperId} className="text-[13px] text-gray-500">
            {helper}
          </p>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          className="hidden"
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const selected = event.target.files?.[0] ?? null;
            event.currentTarget.value = "";
            onFile(selected);
          }}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
