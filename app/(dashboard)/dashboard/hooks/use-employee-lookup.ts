"use client";

import { useState, type FormEvent } from "react";

import { lookupEmployee, type LookupKey } from "@/services/employee-api";
import type { EmployeeDetail } from "@/types/api";

export type LookupSuccess = { key: LookupKey; value: string; detail: EmployeeDetail };
export type LookupFailure = { key: LookupKey; message: string };

export function useEmployeeLookup() {
  const [nikKtp, setNikKtp] = useState("");
  const [nikKaryawan, setNikKaryawan] = useState("");
  const [pending, setPending] = useState(false);
  const [searched, setSearched] = useState(false);
  const [successes, setSuccesses] = useState<LookupSuccess[]>([]);
  const [failures, setFailures] = useState<LookupFailure[]>([]);

  const empty = nikKtp.trim() === "" && nikKaryawan.trim() === "";

  const sameEmployee =
    successes.length === 2 && successes[0].detail.employee.id === successes[1].detail.employee.id;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

  return {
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
  };
}
