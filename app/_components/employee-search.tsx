"use client";

import { useState } from "react";

import { LOOKUP_LABELS, lookupEmployee, type LookupKey } from "@/lib/employee-api";
import type { EmployeeDetail } from "@/lib/api-types";

import { EmployeeDetailCard } from "./employee-detail";
import styles from "../dashboard.module.css";

type Success = { key: LookupKey; value: string; detail: EmployeeDetail };
type Failure = { key: LookupKey; message: string };

export function EmployeeSearch() {
  const [nikKtp, setNikKtp] = useState("");
  const [nikKaryawan, setNikKaryawan] = useState("");
  const [pending, setPending] = useState(false);
  const [searched, setSearched] = useState(false);
  const [successes, setSuccesses] = useState<Success[]>([]);
  const [failures, setFailures] = useState<Failure[]>([]);

  const empty = nikKtp.trim() === "" && nikKaryawan.trim() === "";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const entries = (
      [
        ["nikKtp", nikKtp.trim()],
        ["nikKaryawan", nikKaryawan.trim()],
      ] as const
    ).filter(([, value]) => value !== "");

    if (entries.length === 0 || pending) return;

    setPending(true);
    const outcomes = await Promise.all(
      entries.map(async ([key, value]) => ({ key, value, result: await lookupEmployee(key, value) })),
    );

    setSuccesses(
      outcomes.flatMap((outcome) =>
        outcome.result.ok ? [{ key: outcome.key, value: outcome.value, detail: outcome.result.detail }] : [],
      ),
    );
    setFailures(
      outcomes.flatMap((outcome) =>
        outcome.result.ok ? [] : [{ key: outcome.key, message: outcome.result.message }],
      ),
    );
    setSearched(true);
    setPending(false);
  }

  const sameEmployee =
    successes.length === 2 && successes[0].detail.employee.id === successes[1].detail.employee.id;

  return (
    <div>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="nik-ktp">
            NIK KTP
          </label>
          <input
            className={styles.input}
            id="nik-ktp"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="16 digit NIK KTP"
            value={nikKtp}
            onChange={(event) => setNikKtp(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="nik-karyawan">
            NIK Karyawan
          </label>
          <input
            className={styles.input}
            id="nik-karyawan"
            type="text"
            autoComplete="off"
            placeholder="contoh: PL24298"
            value={nikKaryawan}
            onChange={(event) => setNikKaryawan(event.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <button className={styles.button} type="submit" disabled={pending || empty}>
            {pending ? "Mencari…" : "Cari"}
          </button>
        </div>
      </form>

      <p className={styles.status} role="status" aria-live="polite">
        {searched ? "" : "Isi salah satu atau kedua kolom, lalu tekan Cari."}
      </p>

      {searched && successes.length === 0
        ? failures.map((failure) => (
            <p key={failure.key} className={styles.noticeError} role="alert">
              {failure.message}
            </p>
          ))
        : null}

      {searched && successes.length === 1 ? <EmployeeDetailCard detail={successes[0].detail} /> : null}

      {searched && successes.length === 1
        ? failures.map((failure) => (
            <p key={failure.key} className={styles.noticeWarn}>
              {failure.message}
            </p>
          ))
        : null}

      {sameEmployee ? <EmployeeDetailCard detail={successes[0].detail} /> : null}

      {sameEmployee ? (
        <p className={styles.notice}>NIK KTP dan NIK Karyawan menunjuk karyawan yang sama.</p>
      ) : null}

      {searched && successes.length === 2 && !sameEmployee ? (
        <>
          <p className={styles.noticeWarn}>Kedua identitas menunjuk karyawan berbeda.</p>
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
