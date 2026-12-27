import { describe, expect, it } from "vitest";
import { computeStreaks, countByDay, rankMembers, toDailySolves, type Difficulty, type SolveRow } from "@/lib/leaderboard";

function row(userId: string, slug: string, solvedAt: string, difficulty: Difficulty = "EASY", lastSolvedAt = solvedAt): SolveRow {
  return {
    userId,
    problemSlug: slug,
    problemTitle: slug,
    difficulty,
    solvedAt: new Date(solvedAt),
    lastSolvedAt: new Date(lastSolvedAt),
  };
}

describe("toDailySolves", () => {
  it("counts a problem once per day, at the first accepted time", () => {
    const solves = toDailySolves([row("a", "two-sum", "2026-03-10T09:00:00Z", "EASY", "2026-03-10T17:00:00Z")], "UTC");
    expect(solves).toHaveLength(1);
    expect(solves[0]).toMatchObject({ day: "2026-03-10", solvedAt: new Date("2026-03-10T09:00:00Z") });
  });

  it("splits one UTC day at the group's midnight", () => {
    // Midnight in Kolkata is 18:30 UTC.
    const rows = [row("a", "two-sum", "2026-03-10T09:00:00Z", "EASY", "2026-03-10T19:00:00Z")];
    expect(toDailySolves(rows, "Asia/Kolkata").map((s) => s.day).sort()).toEqual(["2026-03-10", "2026-03-11"]);
    expect(toDailySolves(rows, "UTC")).toHaveLength(1);
  });

  it("merges two UTC days that fall on the same local day", () => {
    const rows = [row("a", "two-sum", "2026-03-10T19:00:00Z"), row("a", "two-sum", "2026-03-11T04:00:00Z")];
    const solves = toDailySolves(rows, "Asia/Kolkata");
    expect(solves).toHaveLength(1);
    expect(solves[0].solvedAt).toEqual(new Date("2026-03-10T19:00:00Z"));
  });
});

describe("rankMembers", () => {
  const rank = (rows: SolveRow[], ids: string[]) =>
    rankMembers(ids, toDailySolves(rows, "UTC")).map((s) => [s.userId, s.rank]);

  it("puts the most problems first, even against harder ones", () => {
    const rows = [
      row("a", "p1", "2026-03-10T01:00:00Z", "HARD"),
      row("b", "p1", "2026-03-10T01:00:00Z"),
      row("b", "p2", "2026-03-10T02:00:00Z"),
    ];
    expect(rank(rows, ["a", "b"])).toEqual([["b", 1], ["a", 2]]);
  });

  it("breaks ties on difficulty points, then on who finished earliest", () => {
    const rows = [
      row("late", "p1", "2026-03-10T09:00:00Z", "MEDIUM"),
      row("early", "p1", "2026-03-10T08:00:00Z", "MEDIUM"),
      row("hard", "p2", "2026-03-10T23:00:00Z", "HARD"),
    ];
    expect(rank(rows, ["late", "early", "hard"])).toEqual([["hard", 1], ["early", 2], ["late", 3]]);
  });

  it("shares a rank on a perfect tie and leaves idle members unranked", () => {
    const rows = [
      row("a", "p1", "2026-03-10T08:00:00Z"),
      row("b", "p2", "2026-03-10T08:00:00Z"),
      row("c", "p1", "2026-03-10T09:00:00Z"),
    ];
    expect(rank(rows, ["idle", "a", "b", "c"])).toEqual([["a", 1], ["b", 1], ["c", 3], ["idle", null]]);
  });
});

describe("computeStreaks", () => {
  it("keeps yesterday's streak alive until today ends", () => {
    const counts = { "2026-03-08": 1, "2026-03-09": 2 };
    expect(computeStreaks(counts, "2026-03-10")).toEqual({ current: 2, longest: 2 });
    expect(computeStreaks(counts, "2026-03-11")).toEqual({ current: 0, longest: 2 });
  });

  it("finds the longest run across month boundaries", () => {
    const counts = countByDay(
      toDailySolves(
        ["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-10"].map((d) => row("a", "p", `${d}T12:00:00Z`)),
        "UTC",
      ),
    );
    expect(computeStreaks(counts, "2026-03-10")).toEqual({ current: 1, longest: 3 });
  });
});
