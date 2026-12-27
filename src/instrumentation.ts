export async function register() {
  // Vercel functions don't stay alive between requests, so a schedule there would never fire.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.ENABLE_CRON !== "false" && !process.env.VERCEL) {
    const { startCron } = await import("@/lib/cron");
    startCron();
  }
}
