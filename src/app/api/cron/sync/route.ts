import { createHash, timingSafeEqual } from "node:crypto";
import { ApiError, route } from "@/lib/api";
import { runScheduledSync } from "@/lib/sync";

export const maxDuration = 300;

const digest = (value: string) => createHash("sha256").update(value).digest();

/** For external schedulers. Expects `Authorization: Bearer <CRON_SECRET>`. */
export const GET = route(async (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new ApiError(503, "Set CRON_SECRET to enable this endpoint.");
  const authorization = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) throw new ApiError(401, "Unauthorized.");

  const scope = new URL(request.url).searchParams.get("scope") ?? "all";
  if (scope !== "all" && scope !== "end-of-day") throw new ApiError(400, "scope must be all or end-of-day.");
  return runScheduledSync(scope);
});
