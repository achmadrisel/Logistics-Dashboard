"use client";

import Link from "next/link";

import { useCodRecord } from "../hooks/use-cod-record";
import { Notice } from "@/components/notice";
import { StatusLabel } from "@/components/status-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ValueList, type ValueEntry } from "@/components/value-list";
import { UNKNOWN_REGION_LABEL } from "@/types/api";
import { formatDate, formatRupiah } from "@/utils/format";

const LINK_CLASS =
  "inline-flex h-9 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline";

const BLOCK_TITLE = "text-xs font-semibold tracking-[0.08em] text-gray-500 uppercase";

function Money({ value, signal = false }: { value: string | null; signal?: boolean }) {
  return (
    <span className={signal ? "font-semibold text-danger tabular-nums" : "tabular-nums"}>
      {formatRupiah(value) ?? "—"}
    </span>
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
    return (
      <p role="status" className="text-[13px] text-muted-foreground">
        Memuat catatan COD…
      </p>
    );
  }

  if (message !== null && detail === null) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Notice>{message}</Notice>
        <Link href="/cod-records" className={LINK_CLASS}>
          Kembali ke daftar
        </Link>
      </div>
    );
  }

  if (detail === null) return null;

  const { codRecord, employee, region } = detail;
  const remaining = Number(codRecord.remainingAmount ?? 0) > 0;

  const recordEntries: ValueEntry[] = [
    ["Tanggal", formatDate(codRecord.recordDate)],
    ["Nominal COD", <Money key="nominal" value={codRecord.nominalCod} />],
    ["Dibayar", <Money key="paid" value={codRecord.paidAmount} />],
    ["Sisa tagihan", <Money key="remaining" value={codRecord.remainingAmount} signal={remaining} />],
    ["Status", <StatusLabel key="status" status={codRecord.status} />],
    ["Kota/Kabupaten", region?.label ?? UNKNOWN_REGION_LABEL],
    ["Kode DP", codRecord.dropPointCode],
    ["ID", <span key="id" className="text-xs break-all">{codRecord.id}</span>],
  ];

  const employeeEntries: ValueEntry[] = [
    ["Nama lengkap", employee.fullName],
    ["NIK Karyawan", employee.nikKaryawan],
    ["NIK KTP", employee.nikKtp],
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2.5">
        <h2 className={BLOCK_TITLE}>Catatan</h2>
        <ValueList entries={recordEntries} />
        {codRecord.fileName === null ? null : (
          <a
            href={`/cod/${codRecord.fileName}`}
            target="_blank"
            rel="noreferrer"
            className={`${LINK_CLASS} self-start`}
          >
            Buka PDF
          </a>
        )}
      </section>

      <section className="flex flex-col gap-2.5 border-t border-gray-100 pt-5">
        <h2 className={BLOCK_TITLE}>Karyawan</h2>
        <ValueList entries={employeeEntries} />
      </section>

      <section className="flex flex-col gap-4 border-t border-gray-100 pt-5">
        <h2 className="text-xl leading-[1.3] font-semibold text-gray-900">Ubah catatan</h2>

        <form className="flex max-w-md flex-col gap-4" onSubmit={save}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cod-edit-remaining">Sisa tagihan</Label>
            <Input
              id="cod-edit-remaining"
              inputMode="numeric"
              placeholder="0"
              value={remainingValue}
              onChange={(event) => setRemainingValue(event.target.value)}
            />
            <p className="text-[13px] text-muted-foreground">
              Sisa 0 otomatis menjadi Selesai; selain itu Diproses atau Gagal sesuai pilihan.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cod-edit-status">Status</Label>
            <Select
              id="cod-edit-status"
              value={statusValue}
              onChange={(event) => setStatusValue(event.target.value === "lost" ? "lost" : "process")}
            >
              <option value="process">Diproses</option>
              <option value="lost">Gagal</option>
            </Select>
            <p className="text-[13px] text-muted-foreground">
              Sisa 0 otomatis menjadi Selesai. Pilih Gagal untuk kasus yang menggerus MF.
            </p>
          </div>

          <div>
            <Button type="submit" loading={saving}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>

        {saveMessage !== null && saveOk ? (
          <Notice tone="success" title="Tersimpan">
            {saveMessage}
          </Notice>
        ) : null}

        {saveMessage !== null && !saveOk ? <Notice>{saveMessage}</Notice> : null}
      </section>

      <Link href="/cod-records" className={`${LINK_CLASS} border-t border-gray-100 pt-4`}>
        Kembali ke daftar
      </Link>
    </div>
  );
}
