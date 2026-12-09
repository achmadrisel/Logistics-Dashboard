import { MasterSyncError, runEmployeeSync } from "@/services/employees/sync";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(): Promise<Response> {
  try {
    const summary = await runEmployeeSync();
    return Response.json({ ok: true, summary });
  } catch (error) {
    if (error instanceof MasterSyncError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: "Sinkronisasi data karyawan gagal" }, { status: 500 });
  }
}
