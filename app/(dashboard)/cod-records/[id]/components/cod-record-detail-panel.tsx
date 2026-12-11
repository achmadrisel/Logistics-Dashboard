"use client";

import { Fragment } from "react";
import Link from "next/link";

import { useCodRecord } from "../hooks/use-cod-record";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UNKNOWN_REGION_LABEL } from "@/types/api";
import { formatDate, formatRupiah } from "@/utils/format";

type Entry = readonly [label: string, value: string | null];

function ValueList({ entries }: { entries: Entry[] }) {
  return (
    <dl className="grid grid-cols-[minmax(120px,170px)_1fr] gap-x-4 gap-y-1.5 text-sm leading-relaxed">
      {entries.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground break-words">{label}</dt>
          <dd className="break-words">{value === null || value === "" ? "—" : value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

export function CodRecordDetailPanel({ id }: { id: string }) {
  const {
    detail,
    pending,
    message,
    remainingValue,
    setRemainingValue,
    statusValue,
    setStatusValue,
    saving,
    saveMessage,
    saveOk,
    save,
  } = useCodRecord(id);

  if (pending && detail === null) {
    return <p className="text-sm text-muted-foreground">Memuat catatan COD…</p>;
  }

  if (message !== null && detail === null) {
    return (
      <div className="flex flex-col gap-4">
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          {message}
        </div>
        <Link href="/cod-records" className="text-sm underline underline-offset-4">
          Kembali ke daftar
        </Link>
      </div>
    );
  }

  if (detail === null) return null;

  const { codRecord, employee } = detail;

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-4 p-5">
        <h3 className="font-heading text-lg leading-snug font-semibold">Catatan</h3>
        <ValueList
          entries={[
            ["Tanggal", formatDate(codRecord.recordDate)],
            ["Nominal COD", formatRupiah(codRecord.nominalCod)],
            ["Dibayar", formatRupiah(codRecord.paidAmount)],
            ["Sisa tagihan", formatRupiah(codRecord.remainingAmount)],
            ["Status", codRecord.status],
            ["Kota/Kabupaten", detail.region?.label ?? UNKNOWN_REGION_LABEL],
            ["Kode DP", codRecord.dropPointCode],
            ["ID", codRecord.id],
          ]}
        />
        {codRecord.fileName === null ? null : (
          <a
            href={`/cod/${codRecord.fileName}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm underline underline-offset-4"
          >
            Buka PDF
          </a>
        )}
      </Card>

      <Card className="gap-4 p-5">
        <h3 className="font-heading text-lg leading-snug font-semibold">Karyawan</h3>
        <ValueList
          entries={[
            ["Nama lengkap", employee.fullName],
            ["NIK Karyawan", employee.nikKaryawan],
            ["NIK KTP", employee.nikKtp],
          ]}
        />
      </Card>

      <Card className="gap-4 p-5">
        <h3 className="font-heading text-lg leading-snug font-semibold">Ubah catatan</h3>
        <form className="flex flex-col gap-4" onSubmit={save}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cod-edit-remaining">Sisa tagihan</Label>
            <Input
              id="cod-edit-remaining"
              inputMode="numeric"
              placeholder="0"
              value={remainingValue}
              onChange={(event) => setRemainingValue(event.target.value)}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sisa 0 otomatis menjadi close; selain itu process atau lost sesuai pilihan.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cod-edit-status">Status</Label>
            <select
              id="cod-edit-status"
              className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={statusValue}
              onChange={(event) => setStatusValue(event.target.value === "lost" ? "lost" : "process")}
            >
              <option value="process">Process</option>
              <option value="lost">Lost</option>
            </select>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sisa 0 otomatis menjadi close. Pilih lost untuk kasus yang menggerus MF.
            </p>
          </div>
          <div>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>

        {saveMessage !== null && saveOk ? (
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {saveMessage}
          </p>
        ) : null}

        {saveMessage !== null && !saveOk ? (
          <div
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
            role="alert"
          >
            {saveMessage}
          </div>
        ) : null}
      </Card>

      <Link href="/cod-records" className="text-sm underline underline-offset-4">
        Kembali ke daftar
      </Link>
    </div>
  );
}
