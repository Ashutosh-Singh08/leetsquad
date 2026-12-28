import "server-only";
import cron from "node-cron";
import { runScheduledSync, type SyncScope } from "@/lib/sync";

const globalForCron = globalThis as unknown as { leetsquadCronStarted?: boolean };

export function startCron() {
  if (globalForCron.leetsquadCronStarted) return;
  globalForCron.leetsquadCronStarted = true;

  const run = async (scope: SyncScope) => {
    try {
      const summary = await runScheduledSync(scope);
      if (summary.synced + summary.failed > 0) console.log(`[cron] ${scope} sync`, summary);
    } catch (error) {
      console.error(`[cron] ${scope} sync failed:`, error);
    }
  };

  cron.schedule("*/30 * * * *", () => run("all"), { noOverlap: true });
  // Every timezone is offset from UTC by a multiple of 15 minutes, so these four
  // minutes cover 11:59 PM everywhere.
  cron.schedule("14,29,44,59 * * * *", () => run("end-of-day"), { noOverlap: true });
  console.log("[cron] Background sync scheduled.");

  // Hosts that sleep when idle miss their schedule, so catch up on waking.
  if (process.env.NODE_ENV === "production") void run("all");
}
