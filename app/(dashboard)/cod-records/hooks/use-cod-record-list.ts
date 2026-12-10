"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { getCodRegionSummary, listCodRecords, syncCodRecords } from "@/services/cod-api";
import type { CodRecordList, CodRegionSummary } from "@/types/api";

export type CodRecordsView = "list" | "summary";

type NextParams = {
  q?: string;
  status?: string;
  region?: string;
  page?: number;
  view?: CodRecordsView;
};

const SEP = "\u0000";

export function useCodRecordList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const applied = {
    q: searchParams.get("q") ?? "",
    status: searchParams.get("status") ?? "",
    region: searchParams.get("region") ?? "",
    page: Math.max(1, Number(searchParams.get("page") ?? "1") || 1),
    view: (searchParams.get("view") === "summary" ? "summary" : "list") as CodRecordsView,
  };

  const [q, setQ] = useState(applied.q);
  const [status, setStatus] = useState(applied.status);
  const [region, setRegion] = useState(applied.region);

  // URL is the source of truth: re-seed the draft inputs when it changes (back/forward, links).
  const appliedKey = `${applied.q}${SEP}${applied.status}${SEP}${applied.region}`;
  const [draftKey, setDraftKey] = useState(appliedKey);
  if (draftKey !== appliedKey) {
    setDraftKey(appliedKey);
    setQ(applied.q);
    setStatus(applied.status);
    setRegion(applied.region);
  }

  const [list, setList] = useState<CodRecordList | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<CodRegionSummary | null>(null);
  const [summaryMessage, setSummaryMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // `pending` is derived from the key of the request that already landed, never set inside an effect.
  const listRequestKey = `${applied.q}${SEP}${applied.status}${SEP}${applied.region}${SEP}${applied.page}${SEP}${reloadToken}`;
  const summaryRequestKey = `${applied.q}${SEP}${applied.status}${SEP}${reloadToken}`;
  const [listLoadedKey, setListLoadedKey] = useState<string | null>(null);
  const [summaryLoadedKey, setSummaryLoadedKey] = useState<string | null>(null);
  const pending = listLoadedKey !== listRequestKey;
  const summaryPending = summaryLoadedKey !== summaryRequestKey;

  useEffect(() => {
    if (applied.view !== "list") return;
    const key = `${applied.q}${SEP}${applied.status}${SEP}${applied.region}${SEP}${applied.page}${SEP}${reloadToken}`;
    let cancelled = false;

    listCodRecords({
      q: applied.q,
      status: applied.status,
      region: applied.region,
      page: applied.page,
    })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setList(result.list);
          setMessage(null);
        } else {
          setMessage(result.message);
        }
        setListLoadedKey(key);
      })
      .catch(() => {
        if (cancelled) return;
        setMessage(null);
        setListLoadedKey(key);
      });

    return () => {
      cancelled = true;
    };
  }, [applied.q, applied.status, applied.region, applied.page, applied.view, reloadToken]);

  useEffect(() => {
    if (applied.view !== "summary") return;
    const key = `${applied.q}${SEP}${applied.status}${SEP}${reloadToken}`;
    let cancelled = false;

    getCodRegionSummary({ q: applied.q, status: applied.status })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setSummary(result.summary);
          setSummaryMessage(null);
        } else {
          setSummaryMessage(result.message);
        }
        setSummaryLoadedKey(key);
      })
      .catch(() => {
        if (cancelled) return;
        setSummaryMessage(null);
        setSummaryLoadedKey(key);
      });

    return () => {
      cancelled = true;
    };
  }, [applied.q, applied.status, applied.view, reloadToken]);

  function navigate(next: NextParams) {
    const params = new URLSearchParams(searchParams.toString());
    const assign = (key: string, value: string | null) => {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    };

    if (next.q !== undefined) assign("q", next.q);
    if (next.status !== undefined) assign("status", next.status);
    if (next.region !== undefined) assign("region", next.region);
    if (next.page !== undefined) assign("page", next.page <= 1 ? null : String(next.page));
    if (next.view !== undefined) assign("view", next.view === "list" ? null : next.view);

    const query = params.toString();
    router.push(query === "" ? pathname : `${pathname}?${query}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({ q: q.trim(), status, region, page: 1 });
  }

  function reset() {
    setQ("");
    setStatus("");
    setRegion("");
    navigate({ q: "", status: "", region: "", page: 1 });
  }

  function goToPage(next: number) {
    if (next < 1) return;
    navigate({ page: next });
  }

  function setView(next: CodRecordsView) {
    if (next === "summary") navigate({ view: "summary", region: "", page: 1 });
    else navigate({ view: "list" });
  }

  function selectRegion(key: string) {
    navigate({ view: "list", region: key, page: 1 });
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

    const { created, updated, unchanged, skipped } = result.summary;
    const parts: string[] = [];
    if (created > 0) parts.push(`${created} catatan dibuat`);
    if (updated > 0) parts.push(`${updated} catatan diperbarui`);
    parts.push(`${unchanged} tidak berubah`);
    if (skipped > 0) parts.push(`${skipped} dilewati`);
    setSyncMessage(
      created === 0 && updated === 0
        ? "Sudah sinkron. Tidak ada perubahan."
        : `${parts.join(", ")}.`,
    );
    setReloadToken((value) => value + 1);
  }

  return {
    q,
    setQ,
    status,
    setStatus,
    region,
    setRegion,
    list,
    pending,
    message,
    summary,
    summaryPending,
    summaryMessage,
    view: applied.view,
    hasFilters: applied.q !== "" || applied.status !== "" || applied.region !== "",
    handleSubmit,
    reset,
    goToPage,
    setView,
    selectRegion,
    sync,
    syncing,
    syncMessage,
    syncError,
    reload: () => setReloadToken((value) => value + 1),
  };
}
