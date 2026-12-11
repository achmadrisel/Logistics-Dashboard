"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

import { lookupEmployee, type LookupKey } from "@/services/employee-api";
import type { EmployeeDetail } from "@/types/api";

export type LookupSuccess = { key: LookupKey; value: string; detail: EmployeeDetail };
export type LookupFailure = { key: LookupKey; message: string };

const STORAGE_KEY = "employee-lookup:v1";

type SavedLookup = {
  nikKtp: string;
  nikKaryawan: string;
  searched: boolean;
  successes: LookupSuccess[];
  failures: LookupFailure[];
};

const EMPTY_LOOKUP: SavedLookup = {
  nikKtp: "",
  nikKaryawan: "",
  searched: false,
  successes: [],
  failures: [],
};

let snapshot: SavedLookup = EMPTY_LOOKUP;
let loaded = false;
const listeners = new Set<() => void>();

function loadSnapshot() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<SavedLookup> | null;
    if (!saved || typeof saved !== "object") return;
    snapshot = {
      nikKtp: typeof saved.nikKtp === "string" ? saved.nikKtp : "",
      nikKaryawan: typeof saved.nikKaryawan === "string" ? saved.nikKaryawan : "",
      searched: saved.searched === true,
      successes: Array.isArray(saved.successes) ? saved.successes : [],
      failures: Array.isArray(saved.failures) ? saved.failures : [],
    };
  } catch {
    // Corrupt or unavailable storage: start from an empty lookup.
  }
}

function getSnapshot() {
  loadSnapshot();
  return snapshot;
}

function getServerSnapshot() {
  return EMPTY_LOOKUP;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateLookup(patch: Partial<SavedLookup>) {
  loadSnapshot();
  snapshot = { ...snapshot, ...patch };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage full or unavailable: searching still works, state just won't persist.
  }
  for (const listener of listeners) listener();
}

export function useEmployeeLookup() {
  const { nikKtp, nikKaryawan, searched, successes, failures } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [pending, setPending] = useState(false);

  const empty = nikKtp.trim() === "" && nikKaryawan.trim() === "";

  const sameEmployee =
    successes.length === 2 && successes[0].detail.employee.id === successes[1].detail.employee.id;

  function setNikKtp(value: string) {
    updateLookup({ nikKtp: value });
  }

  function setNikKaryawan(value: string) {
    updateLookup({ nikKaryawan: value });
  }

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

    updateLookup({
      successes: outcomes.flatMap((outcome) =>
        outcome.result.ok ? [{ key: outcome.key, value: outcome.value, detail: outcome.result.detail }] : [],
      ),
      failures: outcomes.flatMap((outcome) =>
        outcome.result.ok ? [] : [{ key: outcome.key, message: outcome.result.message }],
      ),
      searched: true,
    });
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
