"use client";

import { useEffect, useState, type FormEvent } from "react";

import { listCodRecords, syncCodRecords } from "@/services/cod-api";
import type { CodRecordList } from "@/types/api";

export function useCodRecordList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ q: "", status: "" });
  const [page, setPage] = useState(1);
  const [list, setList] = useState<CodRecordList | null>(null);
  const [pending, setPending] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    listCodRecords({ ...applied, page })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setList(result.list);
          setMessage(null);
        } else {
          setMessage(result.message);
        }
        setPending(false);
      })
      .catch(() => {
        if (cancelled) return;
        setMessage(null);
        setPending(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applied, page, reloadToken]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setApplied({ q: q.trim(), status });
    setPage(1);
  }

  function reset() {
    setPending(true);
    setQ("");
    setStatus("");
    setApplied({ q: "", status: "" });
    setPage(1);
  }

  function goToPage(next: number) {
    if (next < 1) return;
    setPending(true);
    setPage(next);
  }

  async function sync() {
    setSyncing(true);
    setSyncMessage(null);
    setSyncError(null);

    const result = await syncCodRecords();
    setSyncing(false);

    if (!result.ok) {
      setSyncError(result.message);
      return;
    }

    const { updated, unchanged, skipped } = result.summary;
    setSyncMessage(
      updated === 0
        ? "Sudah sinkron. Tidak ada perubahan."
        : `${updated} catatan diperbarui, ${unchanged} tidak berubah${skipped > 0 ? `, ${skipped} dilewati` : ""}.`,
    );
    setPending(true);
    setReloadToken((value) => value + 1);
  }

  return {
    q,
    setQ,
    status,
    setStatus,
    list,
    pending,
    message,
    syncing,
    syncMessage,
    syncError,
    handleSubmit,
    reset,
    goToPage,
    sync,
  };
}
