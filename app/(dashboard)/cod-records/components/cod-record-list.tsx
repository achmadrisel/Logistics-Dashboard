"use client";

import { Search } from "lucide-react";
import type { KeyboardEvent } from "react";
import Link from "next/link";

import { useCodRecordList } from "../hooks/use-cod-record-list";
import { CodRegionSummaryTable } from "./cod-region-summary";
import { Notice } from "@/components/notice";
import { STATUS_LABELS, StatusLabel } from "@/components/status-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { UNKNOWN_REGION_LABEL, type CodStatus } from "@/types/api";
import { formatDate, formatRupiah } from "@/utils/format";
import { whatsappUrl } from "@/utils/whatsapp";

const STATUS_OPTIONS: CodStatus[] = ["process", "lost", "close"];

const TAB =
  "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus";

const TH = "bg-page px-3 py-2.5 text-left text-xs font-semibold tracking-[0.04em] text-gray-500 uppercase";
const TH_NUM = `${TH} text-right`;

export function CodRecordList() {
  const {
    q,
    setQ,
    status,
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
    selectStatus,
    sync,
    syncing,
    syncMessage,
    syncError,
    reload,
  } = useCodRecordList();

  function handleTabKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const tabs = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    );
    const index = tabs.indexOf(event.target as HTMLButtonElement);
    if (index === -1) return;
    event.preventDefault();
    const nextIndex =
      event.key === "ArrowRight" ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
    tabs[nextIndex]?.focus();
    setView(nextIndex === 0 ? "list" : "summary");
  }

  const statusCounts = new Map(
    (list?.statuses ?? []).map((facet) => [facet.key, facet.recordCount]),
  );
  const allStatusCount =
    list === null ? undefined : list.statuses.reduce((sum, facet) => sum + facet.recordCount, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Tampilan data"
          onKeyDown={handleTabKeys}
        >
          {(
            [
              ["list", "Daftar"],
              ["summary", "Ringkasan per Kota/Kabupaten"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`cod-tab-${value}`}
              aria-selected={view === value}
              aria-controls="cod-records-panel"
              tabIndex={view === value ? 0 : -1}
              onClick={() => setView(value)}
              className={cn(
                TAB,
                view === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-gray-700 hover:border-brand-200 hover:bg-brand-50 hover:text-primary",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          loading={syncing}
          onClick={sync}
          disabled={view === "list" ? pending : summaryPending}
        >
          {syncing ? "Menyinkronkan…" : "Sinkronkan sekarang"}
        </Button>
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Saring berdasarkan status"
      >
        <span className="text-[13px] font-medium text-gray-500">Status:</span>
        {[
          { key: "", label: "Semua" },
          ...STATUS_OPTIONS.map((option) => ({ key: option as string, label: STATUS_LABELS[option] })),
        ].map((choice) => {
          const active = status === choice.key;
          const count =
            choice.key === "" ? allStatusCount : statusCounts.get(choice.key as CodStatus);
          return (
            <Button
              key={choice.key === "" ? "all" : choice.key}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              className="rounded-full px-3"
              aria-pressed={active}
              onClick={() => selectStatus(choice.key)}
            >
              {`${choice.label}${count === undefined ? "" : ` (${count})`}`}
            </Button>
          );
        })}
      </div>

      <form className="card-quiet flex flex-col gap-4 p-4" onSubmit={handleSubmit}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-700" htmlFor="cod-search">
              Cari
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-gray-400"
                strokeWidth={1.75}
              />
              <Input
                id="cod-search"
                value={q}
                placeholder="Nama, NIK Karyawan, atau NIK KTP"
                className="pl-10"
                onChange={(event) => setQ(event.target.value)}
              />
            </div>
          </div>
          {view === "list" ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-gray-700" htmlFor="cod-region">
                Kota/Kabupaten
              </label>
              <Select
                id="cod-region"
                value={region}
                onChange={(event) => setRegion(event.target.value)}
              >
                <option value="">Semua kota/kabupaten</option>
                {list?.regions.map((facet) => (
                  <option key={facet.key} value={facet.key}>
                    {`${facet.label} (${facet.recordCount})`}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit">Terapkan filter</Button>
          <Button type="button" variant="outline" onClick={reset}>
            Atur ulang
          </Button>
        </div>
      </form>

      {syncMessage !== null ? (
        <p className="text-[13px] text-muted-foreground" role="status" aria-live="polite">
          {syncMessage}
        </p>
      ) : null}

      {syncError !== null ? <Notice>{syncError}</Notice> : null}

      <div
        role="tabpanel"
        id="cod-records-panel"
        aria-labelledby={`cod-tab-${view}`}
        className="flex flex-col gap-5"
      >
        {view === "summary" ? (
          <CodRegionSummaryTable
            summary={summary}
            pending={summaryPending}
            message={summaryMessage}
            hasFilters={hasFilters}
            onSelectRegion={selectRegion}
            onReset={reset}
            onRetry={reload}
          />
        ) : (
        <>
          {pending && list === null ? (
            <p role="status" className="text-[13px] text-muted-foreground">
              Memuat catatan COD…
            </p>
          ) : null}

          {message !== null && list === null ? (
            <div className="flex flex-col items-start gap-3">
              <Notice>{message}</Notice>
              <Button type="button" variant="outline" onClick={reload}>
                Muat ulang
              </Button>
            </div>
          ) : null}

          {list !== null ? (
            <p className="text-sm text-muted-foreground">
              {`${list.total} catatan · Total COD ${formatRupiah(list.nominalTotal)}`}
            </p>
          ) : null}

          {list !== null && list.records.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-gray-500">
                {hasFilters
                  ? "Tidak ada catatan yang cocok dengan filter ini."
                  : "Belum ada catatan COD. Mulai dari ekstraksi PDF atau sinkronisasi data karyawan."}
              </p>
              {hasFilters ? (
                <Button type="button" variant="outline" onClick={reset}>
                  Atur ulang filter
                </Button>
              ) : null}
            </div>
          ) : null}

          {list !== null && list.records.length > 0 ? (
            <>
              <div className="hidden overflow-x-auto rounded-md border border-border lg:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className={TH}>Tanggal</th>
                      <th className={TH}>Karyawan</th>
                      <th className={TH}>Kota/Kabupaten</th>
                      <th className={TH_NUM}>Nominal COD</th>
                      <th className={TH_NUM}>Dibayar</th>
                      <th className={TH_NUM}>Sisa</th>
                      <th className={TH}>Status</th>
                      <th className="bg-page px-3 py-2.5">
                        <span className="sr-only">Tindakan</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.records.map((record) => {
                      const chatUrl = whatsappUrl(record.employee.phoneNumber);
                      return (
                        <tr
                          key={record.id}
                          className="h-12 border-b border-gray-100 transition-colors duration-150 last:border-0 hover:bg-brand-50"
                        >
                          <td className="px-3 whitespace-nowrap text-gray-700">
                            {formatDate(record.recordDate) ?? "—"}
                          </td>
                          <td className="px-3">
                            <span className="font-medium text-gray-900">
                              {record.employee.fullName ?? "—"}
                            </span>
                            <span className="block text-xs text-gray-500">
                              {record.employee.nikKaryawan ?? "—"}
                            </span>
                          </td>
                          <td className="px-3 text-gray-700">
                            {record.region?.label ?? UNKNOWN_REGION_LABEL}
                            {record.dropPointCode === null ? null : (
                              <span className="block text-xs text-gray-500">{record.dropPointCode}</span>
                            )}
                          </td>
                          <td className="px-3 text-right text-gray-900 tabular-nums">
                            {formatRupiah(record.nominalCod) ?? "—"}
                          </td>
                          <td className="px-3 text-right text-gray-900 tabular-nums">
                            {formatRupiah(record.paidAmount) ?? "—"}
                          </td>
                          <td className="px-3 text-right font-semibold text-danger tabular-nums">
                            {formatRupiah(record.remainingAmount) ?? "—"}
                          </td>
                          <td className="px-3">
                            <StatusLabel status={record.status} />
                          </td>
                          <td className="px-3 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <Link
                                href={`/cod-records/${record.id}`}
                                className="font-semibold text-primary underline-offset-4 hover:underline"
                              >
                                Detail
                              </Link>
                              {chatUrl === null ? null : (
                                <a
                                  href={chatUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-success underline-offset-4 hover:underline"
                                >
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="flex flex-col gap-2 lg:hidden">
                {list.records.map((record) => {
                  const chatUrl = whatsappUrl(record.employee.phoneNumber);
                  return (
                    <li key={record.id} className="card-quiet flex flex-col gap-2.5 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold break-words text-gray-900">
                            {record.employee.fullName ?? "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {record.employee.nikKaryawan ?? "—"}
                          </p>
                        </div>
                        <StatusLabel status={record.status} />
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                        <div>
                          <dt className="text-xs text-gray-500">Tanggal</dt>
                          <dd>{formatDate(record.recordDate) ?? "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Kota/Kabupaten</dt>
                          <dd>{record.region?.label ?? UNKNOWN_REGION_LABEL}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Nominal COD</dt>
                          <dd className="tabular-nums">{formatRupiah(record.nominalCod) ?? "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Sisa</dt>
                          <dd className="font-semibold text-danger tabular-nums">
                            {formatRupiah(record.remainingAmount) ?? "—"}
                          </dd>
                        </div>
                      </dl>
                      <div className="flex items-center gap-4">
                        <Link
                          href={`/cod-records/${record.id}`}
                          className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          Detail
                        </Link>
                        {chatUrl === null ? null : (
                          <a
                            href={chatUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold text-success underline-offset-4 hover:underline"
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          {list !== null && list.pageCount > 1 ? (
            <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={pending || list.page <= 1}
                onClick={() => goToPage(list.page - 1)}
              >
                Sebelumnya
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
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
    </div>
  );
}
