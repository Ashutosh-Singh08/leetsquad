import "server-only";
import { db } from "@/lib/db";
import type { Difficulty } from "@/lib/leaderboard";
import { mapWithConcurrency } from "@/lib/concurrency";
import { callLeetCodeTool, LeetCodeUnavailableError } from "@/lib/leetcode/mcp-client";
import {
  parseAcceptedSubmissions,
  parseDifficulty,
  parseProfile,
  type AcceptedSubmission,
  type LeetCodeProfile,
} from "@/lib/leetcode/normalize";

/** LeetCode never returns more than this, whatever limit is asked for. */
export const RECENT_LIMIT = 20;

async function call<T>(tool: string, args: Record<string, unknown>, parse: (payload: unknown) => T): Promise<T> {
  const payload = await callLeetCodeTool(tool, args);
  try {
    return parse(payload);
  } catch (cause) {
    throw new LeetCodeUnavailableError(`Unexpected response from LeetCode MCP tool ${tool}.`, { cause });
  }
}

/** Returns null when no LeetCode user has this name. */
export function fetchProfile(username: string): Promise<LeetCodeProfile | null> {
  return call("get_user_profile", { username }, parseProfile);
}

export function fetchRecentAccepted(username: string): Promise<AcceptedSubmission[]> {
  return call("get_recent_ac_submissions", { username, limit: RECENT_LIMIT }, parseAcceptedSubmissions);
}

/**
 * Looks up difficulties, asking LeetCode only for problems not seen before.
 * Problems whose lookup fails are left out of the result.
 */
export async function resolveDifficulties(problems: { slug: string; title: string }[]): Promise<Map<string, Difficulty>> {
  const titles = new Map(problems.map(({ slug, title }) => [slug, title]));
  const cached = await db.problem.findMany({ where: { slug: { in: [...titles.keys()] } } });
  const result = new Map<string, Difficulty>(cached.map((p) => [p.slug, p.difficulty]));

  const missing = [...titles].filter(([slug]) => !result.has(slug));
  await mapWithConcurrency(missing, 4, async ([slug, title]) => {
    try {
      const difficulty = await call("get_problem", { titleSlug: slug }, parseDifficulty);
      await db.problem.upsert({ where: { slug }, create: { slug, title, difficulty }, update: { title, difficulty } });
      result.set(slug, difficulty);
    } catch (error) {
      console.warn(`[leetcode] Could not look up the difficulty of ${slug}:`, error);
    }
  });
  return result;
}
