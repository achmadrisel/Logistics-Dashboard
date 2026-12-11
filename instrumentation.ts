export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.ENABLE_COD_SYNC_CRON !== "true") return;

  // Keep node-only modules out of the edge instrumentation bundle.
  const { schedule } = await import("node-cron");
  const { runCodSync } = await import("./services/cod/sync");

  schedule(
    "0 0 * * *",
    async () => {
      try {
        console.log("[cod-sync] cron", await runCodSync());
      } catch (error) {
        console.error("[cod-sync] cron failed", error);
      }
    },
    { timezone: "Asia/Jakarta", noOverlap: true },
  );
}
