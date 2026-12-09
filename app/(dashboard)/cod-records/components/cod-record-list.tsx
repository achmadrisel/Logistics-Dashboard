"use client";

import Link from "next/link";

import { useCodRecordList } from "../hooks/use-cod-record-list";
import { CodRegionSummaryTable } from "./cod-region-summary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UNKNOWN_REGION_LABEL, type CodStatus } from "@/types/api";
import { formatDate, formatRupiah } from "@/utils/format";
import { whatsappUrl } from "@/utils/whatsapp";

const STATUS_OPTIONS: CodStatus[] = ["process", "lost", "close"];

const TAB_CLASS = "border-b-2 pb-2 transition-colors";

export function CodRecordList() {
  const {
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
    view,
    hasFilters,
    handleSubmit,
    reset,
    goToPage,
    setView,
    selectRegion,
    sync,
    syncing,
    syncMessage,
    syncError,
  } = useCodRecordList();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4 text-sm">
        <button
          type="button"
          className={`${TAB_CLASS} ${view === "list" ? "border-foreground font-medium" : "border-transparent text-muted-foreground"}`}
          onClick={() => setView("list")}
        >
          Daftar
        </button>
        <button
          type="button"
          className={`${TAB_CLASS} ${view === "summary" ? "border-foreground font-medium" : "border-transparent text-muted-foreground"}`}
          onClick={() => setView("summary")}
        >
          Ringkasan per Kota/Kabupaten
        </button>
      </div>

      <form className="flex flex-wrap items-end gap-2" onSubmit={handleSubmit}>
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="cod-search">
            Cari
          </label>
          <Input
            id="cod-search"
            value={q}
            placeholder="Nama, NIK Karyawan, atau NIK KTP"
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        {view === "list" ? (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor="cod-region">
              Kota/Kabupaten
            </label>
            <select
              id="cod-region"
              className="h-8 max-w-64 rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={region}
              onChange={(event) => setRegion(event.target.value)}
            >
              <option value="">Semua kota/kabupaten</option>
              {list?.regions.map((facet) => (
                <option key={facet.key} value={facet.key}>
                  {`${facet.label} (${facet.recordCount})`}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="cod-status">
            Status
          </label>
          <select
            id="cod-status"
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Terapkan filter</Button>
        <Button type="button" variant="outline" onClick={reset}>
          Atur ulang
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={sync}
          disabled={syncing || (view === "list" ? pending : summaryPending)}
        >
          {syncing ? "Menyinkronkan…" : "Sinkronkan sekarang"}
        </Button>
      </form>

      {syncMessage !== null ? (
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {syncMessage}
        </p>
      ) : null}

      {syncError !== null ? (
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          {syncError}
        </div>
      ) : null}

      {view === "summary" ? (
        <CodRegionSummaryTable
          summary={summary}
          pending={summaryPending}
          message={summaryMessage}
          onSelectRegion={selectRegion}
        />
      ) : (
        <>
          {list !== null ? (
            <p className="text-sm text-muted-foreground">
              {`${list.total} catatan · Total COD ${formatRupiah(list.nominalTotal)}`}
            </p>
          ) : null}

          {message !== null ? (
            <div
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
              role="alert"
            >
              {message}
            </div>
          ) : null}

          {list !== null && list.records.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              {hasFilters ? "Tidak ada catatan yang cocok." : "Belum ada catatan COD."}
            </p>
          ) : null}

          {list !== null && list.records.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Tanggal</th>
                    <th className="pb-2 font-medium">Karyawan</th>
                    <th className="pb-2 font-medium">Kota/Kabupaten</th>
                    <th className="pb-2 font-medium">Nominal COD</th>
                    <th className="pb-2 font-medium">Dibayar</th>
                    <th className="pb-2 font-medium">Sisa tagihan</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {list.records.map((record) => {
                    const chatUrl = whatsappUrl(record.employee.phoneNumber);
                    return (
                      <tr key={record.id} className="border-t border-border/60">
                        <td className="py-2 pr-3">{formatDate(record.recordDate) ?? "—"}</td>
                        <td className="py-2 pr-3">
                          {record.employee.fullName ?? "—"}
                          <span className="block text-xs text-muted-foreground">
                            {record.employee.nikKaryawan ?? "—"}
                          </span>
                        </td>
                        <td className="py-2 pr-3">
                          {record.region?.label ?? UNKNOWN_REGION_LABEL}
                          {record.dropPointCode === null ? null : (
                            <span className="block text-xs text-muted-foreground">
                              {record.dropPointCode}
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3">{formatRupiah(record.nominalCod) ?? "—"}</td>
                        <td className="py-2 pr-3">{formatRupiah(record.paidAmount) ?? "—"}</td>
                        <td className="py-2 pr-3">{formatRupiah(record.remainingAmount) ?? "—"}</td>
                        <td className="py-2 pr-3">{record.status}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/cod-records/${record.id}`}
                              className="underline underline-offset-4"
                            >
                              Detail
                            </Link>
                            {chatUrl === null ? null : (
                              <Button
                                asChild
                                size="sm"
                                className="bg-green-600 text-white hover:bg-green-700"
                              >
                                <a href={chatUrl} target="_blank" rel="noopener noreferrer">
                                  WhatsApp
                                </a>
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {list !== null ? (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={pending || list.page <= 1}
                onClick={() => goToPage(list.page - 1)}
              >
                Sebelumnya
              </Button>
              <span className="text-sm text-muted-foreground">
                {`Halaman ${list.page} dari ${list.pageCount}`}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pending || list.page >= list.pageCount}
                onClick={() => goToPage(list.page + 1)}
              >
                Berikutnya
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
