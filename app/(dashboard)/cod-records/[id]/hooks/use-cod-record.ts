"use client";

import { useEffect, useState, type FormEvent } from "react";

import { getCodRecord, updateCodRecord } from "@/services/cod-api";
import type { CodRecordDetail } from "@/types/api";

export function useCodRecord(id: string) {
  const [detail, setDetail] = useState<CodRecordDetail | null>(null);
  const [pending, setPending] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [remainingValue, setRemainingValue] = useState("");
  const [statusValue, setStatusValue] = useState<"process" | "lost">("process");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getCodRecord(id)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setDetail(result.detail);
          setMessage(null);
          setRemainingValue(result.detail.codRecord.remainingAmount ?? "");
          setStatusValue(result.detail.codRecord.status === "lost" ? "lost" : "process");
        } else {
          setMessage(result.message);
        }
        setPending(false);
      })
      .catch(() => {
        if (cancelled) return;
        setMessage(null);
        setPending(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const remaining = remainingValue.trim();
    if (!/^\d+$/.test(remaining)) {
      setSaveOk(false);
      setSaveMessage("Sisa tagihan harus bilangan bulat 0 atau lebih.");
      return;
    }

    setSaving(true);
    const result = await updateCodRecord(id, { remainingAmount: Number(remaining), status: statusValue });
    setSaving(false);

    if (result.ok) {
      setDetail((current) =>
        current === null ? current : { ...current, codRecord: result.codRecord },
      );
      setSaveOk(true);
      setSaveMessage("Perubahan disimpan.");
    } else {
      setSaveOk(false);
      setSaveMessage(result.message);
    }
  }

  return {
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
  };
}
