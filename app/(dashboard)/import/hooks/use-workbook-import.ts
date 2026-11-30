"use client";

import { useState, type FormEvent } from "react";

import { importWorkbook, type ImportResult } from "@/services/employee-api";

export function useWorkbookImport() {
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file === null || pending) return;

    setPending(true);
    setResult(await importWorkbook(file));
    setPending(false);
  }

  return { file, setFile, pending, result, handleSubmit };
}
