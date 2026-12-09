"use client";

import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

import { LOOKUP_LABELS } from "@/services/employee-api";

import { EmployeeDetailCard } from "./employee-detail";
import { useEmployeeLookup } from "../hooks/use-employee-lookup";
import { Notice } from "@/components/notice";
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

  const ktpRef = useRef<HTMLInputElement>(null);
  const karyawanRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ktpValue = ktpRef.current?.value ?? "";
    const karyawanValue = karyawanRef.current?.value ?? "";
    if (ktpValue !== "" && nikKtp === "") setNikKtp(ktpValue);
    if (karyawanValue !== "" && nikKaryawan === "") setNikKaryawan(karyawanValue);
    // Hanya sinkronisasi nilai bawaan browser/pra-hidrasi saat mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const failureList = (tone: "warning" | "info") =>
    failures.map((failure) => (
      <Notice key={failure.key} tone={tone} className="mt-3">
        {failure.message}
      </Notice>
    ));

  return (
    <div className="flex flex-col">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nik-ktp">NIK KTP</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-gray-400"
                strokeWidth={1.75}
              />
              <Input
                ref={ktpRef}
                id="nik-ktp"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="16 digit NIK KTP"
                className="pl-10"
                value={nikKtp}
                onChange={(event) => setNikKtp(event.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nik-karyawan">NIK Karyawan</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-gray-400"
                strokeWidth={1.75}
              />
              <Input
                ref={karyawanRef}
                id="nik-karyawan"
                type="text"
                autoComplete="off"
                placeholder="contoh: PL24298"
                className="pl-10"
                value={nikKaryawan}
                onChange={(event) => setNikKaryawan(event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending} disabled={empty}>
            {pending ? "Mencari…" : "Cari"}
          </Button>
          <p className="text-[13px] text-muted-foreground" role="status" aria-live="polite">
            {searched ? "" : "Isi salah satu atau kedua kolom, lalu tekan Cari."}
          </p>
        </div>
      </form>

      {searched && successes.length === 0 ? failureList("warning") : null}

      {searched && successes.length === 1 ? <EmployeeDetailCard detail={successes[0].detail} /> : null}

      {searched && successes.length === 1 ? failureList("warning") : null}

      {sameEmployee ? (
        <>
          <EmployeeDetailCard detail={successes[0].detail} />
          <Notice tone="info" className="mt-3">
            NIK KTP dan NIK Karyawan menunjuk karyawan yang sama.
          </Notice>
        </>
      ) : null}

      {searched && successes.length === 2 && !sameEmployee ? (
        <>
          <Notice tone="warning" className="mt-3">
            Kedua identitas menunjuk karyawan berbeda.
          </Notice>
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
