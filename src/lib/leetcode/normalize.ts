import { z } from "zod";
import type { Difficulty } from "@/lib/leaderboard";

export type LeetCodeProfile = {
  /** Canonical spelling, whatever casing was looked up. */
  username: string;
  realName: string | null;
  avatarUrl: string | null;
  ranking: number | null;
  totalSolved: number;
};

export type AcceptedSubmission = {
  slug: string;
  title: string;
  acceptedAt: Date;
};

const profileSchema = z.object({
  username: z.string().min(1),
  realName: z.string().nullish(),
  userAvatar: z.string().nullish(),
  ranking: z.number().nullish(),
  totalSubmissionNum: z.array(z.object({ difficulty: z.string(), count: z.number() })).nullish(),
});

/** For unknown users the tool still succeeds, with `matchedUser: null` in place of a profile. */
export function parseProfile(payload: unknown): LeetCodeProfile | null {
  const { profile } = z.object({ profile: z.unknown() }).parse(payload);
  const missing = z.object({ matchedUser: z.null() }).safeParse(profile);
  if (profile == null || missing.success) return null;

  const data = profileSchema.parse(profile);
  return {
    username: data.username,
    realName: data.realName || null,
    avatarUrl: data.userAvatar || null,
    ranking: data.ranking ?? null,
    totalSolved: data.totalSubmissionNum?.find((row) => row.difficulty === "All")?.count ?? 0,
  };
}

const submissionListSchema = z.array(
  z.object({
    title: z.string(),
    titleSlug: z.string().min(1),
    timestamp: z.coerce.number().int().positive(),
  }),
);

/** The tool wraps LeetCode's raw GraphQL response, and reports failures as `{ error, message }`. */
export function parseAcceptedSubmissions(payload: unknown): AcceptedSubmission[] {
  const { submissions } = z
    .object({
      submissions: z.object({
        data: z.object({ recentAcSubmissionList: submissionListSchema }),
      }),
    })
    .parse(payload);
  return submissions.data.recentAcSubmissionList.map((item) => ({
    slug: item.titleSlug,
    title: item.title,
    acceptedAt: new Date(item.timestamp * 1000),
  }));
}

export function parseDifficulty(payload: unknown): Difficulty {
  const { problem } = z
    .object({ problem: z.object({ difficulty: z.enum(["Easy", "Medium", "Hard"]) }) })
    .parse(payload);
  return problem.difficulty.toUpperCase() as Difficulty;
}

export type SolvedDay = {
  slug: string;
  title: string;
  /** UTC midnight of the day. */
  solvedDate: Date;
  solvedAt: Date;
  lastSolvedAt: Date;
};

/** Collapses submissions into one entry per problem and UTC day, matching the database's unique key. */
export function dedupeByUtcDay(submissions: AcceptedSubmission[]): SolvedDay[] {
  const byKey = new Map<string, SolvedDay>();
  for (const { slug, title, acceptedAt } of submissions) {
    const day = acceptedAt.toISOString().slice(0, 10);
    const key = `${slug}|${day}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        slug,
        title,
        solvedDate: new Date(`${day}T00:00:00Z`),
        solvedAt: acceptedAt,
        lastSolvedAt: acceptedAt,
      });
      continue;
    }
    if (acceptedAt < existing.solvedAt) existing.solvedAt = acceptedAt;
    if (acceptedAt > existing.lastSolvedAt) existing.lastSolvedAt = acceptedAt;
  }
  return [...byKey.values()];
}
