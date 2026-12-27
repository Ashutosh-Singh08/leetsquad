import { addDays, dayKey } from "@/lib/time";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export const DIFFICULTY_POINTS: Record<Difficulty, number> = { EASY: 1, MEDIUM: 2, HARD: 3 };

/** A SolvedProblem row: first and last accepted time within one UTC day. */
export type SolveRow = {
  userId: string;
  problemSlug: string;
  problemTitle: string;
  difficulty: Difficulty;
  solvedAt: Date;
  lastSolvedAt: Date;
};

/** A problem counted for one member on one group-local day. */
export type DailySolve = {
  userId: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  solvedAt: Date;
  day: string;
};

export type Standing = {
  userId: string;
  /** Null when the member has nothing solved in the period. */
  rank: number | null;
  total: number;
  points: number;
  easy: number;
  medium: number;
  hard: number;
  lastSolvedAt: Date | null;
  /** Most recent first. */
  solves: DailySolve[];
};

/**
 * Regroups UTC-day rows into group-local days. Each problem counts once per member
 * per local day, at the time it was first solved that day.
 */
export function toDailySolves(rows: SolveRow[], tz: string): DailySolve[] {
  const byKey = new Map<string, DailySolve>();
  for (const row of rows) {
    for (const solvedAt of [row.solvedAt, row.lastSolvedAt]) {
      const day = dayKey(solvedAt, tz);
      const key = `${row.userId}|${row.problemSlug}|${day}`;
      const existing = byKey.get(key);
      if (existing && existing.solvedAt <= solvedAt) continue;
      byKey.set(key, {
        userId: row.userId,
        slug: row.problemSlug,
        title: row.problemTitle,
        difficulty: row.difficulty,
        solvedAt,
        day,
      });
    }
  }
  return [...byKey.values()].sort((a, b) => b.solvedAt.getTime() - a.solvedAt.getTime());
}

/**
 * Most problems first, then most difficulty points, then whoever finished earliest.
 * Members without solves come last, unranked, in the order given.
 */
export function rankMembers(memberIds: string[], solves: DailySolve[]): Standing[] {
  const standings = new Map<string, Standing>(
    memberIds.map((userId) => [
      userId,
      { userId, rank: null, total: 0, points: 0, easy: 0, medium: 0, hard: 0, lastSolvedAt: null, solves: [] },
    ]),
  );

  for (const solve of solves) {
    const standing = standings.get(solve.userId);
    if (!standing) continue;
    standing.total += 1;
    standing.points += DIFFICULTY_POINTS[solve.difficulty];
    if (solve.difficulty === "EASY") standing.easy += 1;
    else if (solve.difficulty === "MEDIUM") standing.medium += 1;
    else standing.hard += 1;
    if (!standing.lastSolvedAt || solve.solvedAt > standing.lastSolvedAt) standing.lastSolvedAt = solve.solvedAt;
    standing.solves.push(solve);
  }

  const compare = (a: Standing, b: Standing) =>
    b.total - a.total ||
    b.points - a.points ||
    (a.lastSolvedAt?.getTime() ?? 0) - (b.lastSolvedAt?.getTime() ?? 0);

  const sorted = [...standings.values()].sort(compare);
  sorted.forEach((standing, i) => {
    if (standing.total === 0) return;
    const previous = sorted[i - 1];
    // Identical on every tie-breaker: share the rank.
    standing.rank = previous && compare(previous, standing) === 0 ? previous.rank : i + 1;
  });
  return sorted;
}

/** Solved count per day, for the heatmap and streaks. */
export function countByDay(solves: DailySolve[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { day } of solves) counts[day] = (counts[day] ?? 0) + 1;
  return counts;
}

/** The current streak stays alive until the end of the day after the last solve. */
export function computeStreaks(counts: Record<string, number>, today: string): { current: number; longest: number } {
  let current = 0;
  for (let day = counts[today] ? today : addDays(today, -1); counts[day]; day = addDays(day, -1)) current += 1;

  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of Object.keys(counts).sort()) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return { current, longest };
}
