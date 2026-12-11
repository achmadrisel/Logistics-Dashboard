"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { syncCodRecords } from "@/services/cod-api";

export function CodSyncControl() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    if (pending) return;
    setPending(true);
    setMessage(null);
    setError(null);

    const result = await syncCodRecords();
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    const { created, updated, unchanged, skipped } = result.summary;
    const parts: string[] = [];
    if (created > 0) parts.push(`${created} catatan dibuat`);
    if (updated > 0) parts.push(`${updated} catatan diperbarui`);
    parts.push(`${unchanged} tidak berubah`);
    if (skipped > 0) parts.push(`${skipped} dilewati`);

    setMessage(
      created === 0 && updated === 0
        ? "Sudah sinkron. Tidak ada perubahan."
        : `${parts.join(", ")}.`,
    );
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[1.5] text-gray-700">
          Tarik catatan COD terbaru dari sheet Apps Script, lalu ringkasan ini ikut diperbarui.
        </p>
        <Button type="button" variant="outline" loading={pending} onClick={handleSync}>
          {pending ? "Menyinkronkan…" : "Sinkronkan COD"}
        </Button>
      </div>

      {message === null ? null : (
        <p className="text-[13px] text-muted-foreground" role="status" aria-live="polite">
          {message}
        </p>
      )}

      {error === null ? null : <Notice>{error}</Notice>}
    </div>
  );
}
