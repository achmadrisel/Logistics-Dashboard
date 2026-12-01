"use client";

import { useState, type FormEvent } from "react";

import { extractCodPdf, type CodExtractResult } from "@/services/cod-api";

export function useCodExtraction() {
  const [file, setFile] = useState<File | null>(null);
  const [fallbackNik, setFallbackNik] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<CodExtractResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file === null || pending) return;

    setPending(true);
    const nik = fallbackNik.trim();
    setResult(await extractCodPdf(file, nik === "" ? null : nik));
    setPending(false);
  }

  return { file, setFile, fallbackNik, setFallbackNik, pending, result, handleSubmit };
}
