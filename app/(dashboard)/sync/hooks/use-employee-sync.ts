"use client";

import { useState } from "react";

import { syncEmployees, type SyncResult } from "@/services/employee-api";

export function useEmployeeSync() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);

  async function sync() {
    if (pending) return;
    setPending(true);
    setResult(await syncEmployees());
    setPending(false);
  }

  return { pending, result, sync };
}
