"use client";

import Link from "next/link";

import { useCodRecordList } from "../hooks/use-cod-record-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatRupiah } from "@/utils/format";

export function CodRecordList() {
  const {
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
  } = useCodRecordList();

  return (
    <div className="flex flex-col gap-4">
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
            {list?.statuses.map((option) => (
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
          disabled={syncing || pending}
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
        <p className="py-6 text-sm text-muted-foreground">Belum ada catatan COD.</p>
      ) : null}

      {list !== null && list.records.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pb-2 font-medium">Tanggal</th>
                <th className="pb-2 font-medium">Karyawan</th>
                <th className="pb-2 font-medium">NIK Karyawan</th>
                <th className="pb-2 font-medium">Nominal COD</th>
                <th className="pb-2 font-medium">Dibayar</th>
                <th className="pb-2 font-medium">Sisa tagihan</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {list.records.map((record) => (
                <tr key={record.id} className="border-t border-border/60">
                  <td className="py-2 pr-3">{formatDate(record.recordDate) ?? "—"}</td>
                  <td className="py-2 pr-3">{record.employee.fullName ?? "—"}</td>
                  <td className="py-2 pr-3">{record.employee.nikKaryawan ?? "—"}</td>
                  <td className="py-2 pr-3">{formatRupiah(record.nominalCod) ?? "—"}</td>
                  <td className="py-2 pr-3">{formatRupiah(record.paidAmount) ?? "—"}</td>
                  <td className="py-2 pr-3">{formatRupiah(record.remainingAmount) ?? "—"}</td>
                  <td className="py-2 pr-3">{record.status}</td>
                  <td className="py-2">
                    <Link
                      href={`/cod-records/${record.id}`}
                      className="underline underline-offset-4"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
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
    </div>
  );
}
