"use client";

import { LOOKUP_LABELS } from "@/services/employee-api";

import { EmployeeDetailCard } from "./employee-detail";
import { useEmployeeLookup } from "../hooks/use-employee-lookup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EmployeeSearch() {
  const {
    nikKtp,
    setNikKtp,
    nikKaryawan,
    setNikKaryawan,
    pending,
    searched,
    successes,
    failures,
    empty,
    sameEmployee,
    handleSubmit,
  } = useEmployeeLookup();

  return (
    <div className="flex flex-col gap-1">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nik-ktp">NIK KTP</Label>
          <Input
            id="nik-ktp"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="16 digit NIK KTP"
            value={nikKtp}
            onChange={(event) => setNikKtp(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nik-karyawan">NIK Karyawan</Label>
          <Input
            id="nik-karyawan"
            type="text"
            autoComplete="off"
            placeholder="contoh: PL24298"
            value={nikKaryawan}
            onChange={(event) => setNikKaryawan(event.target.value)}
          />
        </div>
        <div className="mt-2 flex gap-2">
          <Button type="submit" size="lg" className="h-10 px-5" disabled={pending || empty}>
            {pending ? "Mencari…" : "Cari"}
          </Button>
        </div>
      </form>

      <p className="mt-3 min-h-6 text-sm text-muted-foreground" role="status" aria-live="polite">
        {searched ? "" : "Isi salah satu atau kedua kolom, lalu tekan Cari."}
      </p>

      {searched && successes.length === 0
        ? failures.map((failure) => (
            <div
              key={failure.key}
              className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive break-words"
              role="alert"
            >
              {failure.message}
            </div>
          ))
        : null}

      {searched && successes.length === 1 ? <EmployeeDetailCard detail={successes[0].detail} /> : null}

      {searched && successes.length === 1
        ? failures.map((failure) => (
            <div
              key={failure.key}
              className="mt-3 rounded-lg border border-amber-600/40 bg-amber-500/10 px-3.5 py-2.5 text-sm leading-relaxed text-amber-700 break-words dark:text-amber-400"
            >
              {failure.message}
            </div>
          ))
        : null}

      {sameEmployee ? <EmployeeDetailCard detail={successes[0].detail} /> : null}

      {sameEmployee ? (
        <div className="mt-3 rounded-lg border border-border bg-muted/50 px-3.5 py-2.5 text-sm leading-relaxed break-words">
          NIK KTP dan NIK Karyawan menunjuk karyawan yang sama.
        </div>
      ) : null}

      {searched && successes.length === 2 && !sameEmployee ? (
        <>
          <div className="mt-3 rounded-lg border border-amber-600/40 bg-amber-500/10 px-3.5 py-2.5 text-sm leading-relaxed text-amber-700 break-words dark:text-amber-400">
            Kedua identitas menunjuk karyawan berbeda.
          </div>
          {successes.map((success) => (
            <EmployeeDetailCard
              key={success.key}
              detail={success.detail}
              title={`Hasil untuk ${LOOKUP_LABELS[success.key]} ${success.value}`}
            />
          ))}
        </>
      ) : null}
    </div>
  );
}
