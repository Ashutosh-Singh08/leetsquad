import "server-only";
import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { isUniqueViolation } from "@/lib/groups";
import type { LeetCodeProfile } from "@/lib/leetcode/normalize";
import { fetchProfile } from "@/lib/leetcode/service";
import { allowRequest } from "@/lib/rate-limit";
import { syncUser } from "@/lib/sync";

/** Looks a handle up on LeetCode and checks it's free to link. */
export async function verifyHandle(userId: string, username: string): Promise<LeetCodeProfile> {
  if (!allowRequest(`verify:${userId}`, 15, 60_000)) {
    throw new ApiError(429, "Too many lookups. Wait a minute and try again.");
  }
  const profile = await fetchProfile(username);
  if (!profile) throw new ApiError(404, `LeetCode has no user called "${username}".`);

  const owner = await db.user.findUnique({ where: { leetcodeUsername: profile.username }, select: { id: true } });
  if (owner && owner.id !== userId) throw new ApiError(409, handleTaken(profile.username));
  return profile;
}

const handleTaken = (username: string) => `${username} is already linked to another LeetSquad account.`;

/**
 * Links a verified handle and imports its recent solves. Switching to a different
 * handle drops the solves of the old one: they belong to another LeetCode account.
 */
export async function linkHandle(userId: string, username: string): Promise<LeetCodeProfile> {
  const profile = await verifyHandle(userId, username);
  try {
    await db.$transaction(async (tx) => {
      const [user] = await tx.$queryRaw<{ leetcodeUsername: string | null }[]>`
        SELECT "leetcodeUsername" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
      const switched = user.leetcodeUsername !== profile.username;
      if (switched) await tx.solvedProblem.deleteMany({ where: { userId } });
      await tx.user.update({
        where: { id: userId },
        data: {
          leetcodeUsername: profile.username,
          avatarUrl: profile.avatarUrl,
          ...(switched && { lastSyncAttemptAt: null, lastSyncedAt: null, lastSyncError: null }),
        },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, handleTaken(profile.username));
    throw error;
  }
  // A failure here is recorded on the user; the next scheduled sync picks it up.
  await syncUser(userId);
  return profile;
}
