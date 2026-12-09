"use client";

import { useState, type FormEvent } from "react";

import { importWorkbook, type ImportResult } from "@/services/employee-api";

export function useWorkbookImport() {
  const [file, setFileState] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  function setFile(nextFile: File | null) {
    setFileState(nextFile);
    setResult(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file === null || pending) return;

    setPending(true);
    setResult(null);
    setResult(await importWorkbook(file));
    setPending(false);
  }

  return { file, setFile, pending, result, handleSubmit };
}
