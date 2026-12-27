import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { mapWithConcurrency } from "@/lib/concurrency";
import { db } from "@/lib/db";
import { dedupeByUtcDay } from "@/lib/leetcode/normalize";
import { fetchRecentAccepted, resolveDifficulties } from "@/lib/leetcode/service";
import { isEndOfDay } from "@/lib/time";

/** A user fetched within this window is skipped, whoever asks. */
const USER_FRESH_MS = 60_000;
export const GROUP_COOLDOWN_MS = 90_000;
const SYNC_CONCURRENCY = 3;

export type SyncResult = { userId: string; status: "synced" | "skipped" | "failed" };

/**
 * Fetches a user's recent accepted submissions and stores them. Safe to run
 * repeatedly and concurrently: one caller claims the user, the rest skip.
 */
export async function syncUser(userId: string): Promise<SyncResult> {
  const now = new Date();
  const claimed = await db.user.updateManyAndReturn({
    where: {
      id: userId,
      isDemo: false,
      leetcodeUsername: { not: null },
      OR: [{ lastSyncAttemptAt: null }, { lastSyncAttemptAt: { lt: new Date(now.getTime() - USER_FRESH_MS) } }],
    },
    data: { lastSyncAttemptAt: now },
    select: { leetcodeUsername: true },
  });
  const username = claimed[0]?.leetcodeUsername;
  if (!username) return { userId, status: "skipped" };

  try {
    const submissions = await fetchRecentAccepted(username);
    const difficulties = await resolveDifficulties(submissions);
    const rows = dedupeByUtcDay(submissions).flatMap((solve) => {
      const difficulty = difficulties.get(solve.slug);
      // Without a difficulty the solve can't be scored. The next sync tries again.
      return difficulty ? [{ ...solve, difficulty }] : [];
    });

    await db.$transaction(async (tx) => {
      // The user may have linked another handle while LeetCode was answering.
      const [user] = await tx.$queryRaw<{ leetcodeUsername: string | null }[]>`
        SELECT "leetcodeUsername" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
      if (user?.leetcodeUsername !== username) return;

      if (rows.length > 0) {
        const values = rows.map(
          (r) => Prisma.sql`(
            gen_random_uuid()::text, ${userId}, ${r.slug}, ${r.title}, ${r.difficulty}::"Difficulty",
            ${r.solvedDate.toISOString().slice(0, 10)}::date, ${r.solvedAt}::timestamptz, ${r.lastSolvedAt}::timestamptz
          )`,
        );
        await tx.$executeRaw`
          INSERT INTO "SolvedProblem"
            ("id", "userId", "problemSlug", "problemTitle", "difficulty", "solvedDate", "solvedAt", "lastSolvedAt")
          VALUES ${Prisma.join(values)}
          ON CONFLICT ("userId", "problemSlug", "solvedDate") DO UPDATE SET
            "solvedAt" = LEAST("SolvedProblem"."solvedAt", EXCLUDED."solvedAt"),
            "lastSolvedAt" = GREATEST("SolvedProblem"."lastSolvedAt", EXCLUDED."lastSolvedAt")`;
      }
      await tx.user.update({ where: { id: userId }, data: { lastSyncedAt: new Date(), lastSyncError: null } });
    });
    return { userId, status: "synced" };
  } catch (error) {
    console.error(`[sync] ${username} failed:`, error);
    await db.user.updateMany({
      where: { id: userId, leetcodeUsername: username },
      data: { lastSyncError: "LeetCode could not be reached on the last attempt." },
    });
    return { userId, status: "failed" };
  }
}

export function syncUsers(userIds: string[]): Promise<SyncResult[]> {
  return mapWithConcurrency(userIds, SYNC_CONCURRENCY, syncUser);
}

/**
 * Starts the group's cooldown. Returns false, without changing anything, when
 * one is already running.
 */
export async function claimManualSync(groupId: string, now: Date): Promise<boolean> {
  const { count } = await db.group.updateMany({
    where: {
      id: groupId,
      OR: [{ lastManualSyncAt: null }, { lastManualSyncAt: { lte: new Date(now.getTime() - GROUP_COOLDOWN_MS) } }],
    },
    data: { lastManualSyncAt: now },
  });
  return count === 1;
}

export type SyncScope = "all" | "end-of-day";

/** Scheduled sync of everyone in a group, or only of groups whose day is ending. */
export async function runScheduledSync(scope: SyncScope): Promise<Record<SyncResult["status"], number>> {
  let groupIds: string[] | undefined;
  if (scope === "end-of-day") {
    const now = new Date();
    const groups = await db.group.findMany({ select: { id: true, timezone: true } });
    groupIds = groups.filter((group) => isEndOfDay(group.timezone, now)).map((group) => group.id);
  }

  const users = await db.user.findMany({
    where: {
      isDemo: false,
      leetcodeUsername: { not: null },
      memberships: { some: groupIds ? { groupId: { in: groupIds } } : {} },
    },
    orderBy: { lastSyncedAt: { sort: "asc", nulls: "first" } },
    select: { id: true },
  });

  const summary = { synced: 0, skipped: 0, failed: 0 };
  for (const { status } of await syncUsers(users.map((user) => user.id))) summary[status] += 1;
  return summary;
}
