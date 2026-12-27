import "server-only";
import { db } from "@/lib/db";
import type { GroupWithMembers } from "@/lib/groups";
import {
  computeStreaks,
  countByDay,
  rankMembers,
  toDailySolves,
  type DailySolve,
  type Difficulty,
} from "@/lib/leaderboard";
import { GROUP_COOLDOWN_MS } from "@/lib/sync";
import { addDays, dayKey, nextMidnight, periodDays, type Period } from "@/lib/time";

const HEATMAP_DAYS = 18 * 7;
const FEED_LIMIT = 50;
const SOLVES_PER_MEMBER = 50;

export type SolveView = { slug: string; title: string; difficulty: Difficulty; solvedAt: string };

export type MemberView = { userId: string; name: string; avatarUrl: string | null; handle: string | null; isMe: boolean };

export type StandingView = {
  member: MemberView;
  rank: number | null;
  total: number;
  points: number;
  easy: number;
  medium: number;
  hard: number;
  lastSolvedAt: string | null;
  /** The most recent ones, capped; `total` has the full count. */
  solves: SolveView[];
};

export type ActivityView = {
  member: MemberView;
  currentStreak: number;
  longestStreak: number;
  /** Solved count by group-local day; days without solves are omitted. */
  days: Record<string, number>;
};

export type LeaderboardPayload = {
  period: Period;
  range: { from: string | null; to: string };
  /** Server time. Countdowns and "x minutes ago" start from this, not the client's clock. */
  now: string;
  today: string;
  resetsAt: string;
  standings: StandingView[];
  feed: (SolveView & { member: MemberView })[];
  activity: ActivityView[];
  sync: { lastSyncedAt: string | null; availableAt: string | null; failedMembers: string[] };
};

const toSolveView = ({ slug, title, difficulty, solvedAt }: DailySolve): SolveView => ({
  slug,
  title,
  difficulty,
  solvedAt: solvedAt.toISOString(),
});

export async function getLeaderboard(group: GroupWithMembers, viewerId: string, period: Period): Promise<LeaderboardPayload> {
  const now = new Date();
  const tz = group.timezone;
  const today = dayKey(now, tz);
  const range = periodDays(period, tz, now);

  const members = new Map<string, MemberView>(
    group.members.map(({ userId, user }) => [
      userId,
      {
        userId,
        name: user.name,
        avatarUrl: user.avatarUrl,
        handle: user.leetcodeUsername,
        isMe: userId === viewerId,
      },
    ]),
  );
  const memberIds = [...members.keys()];

  const rows = await db.solvedProblem.findMany({ where: { userId: { in: memberIds } } });
  const solves = toDailySolves(rows, tz);
  const inPeriod = solves.filter(({ day }) => day <= range.to && (range.from === null || day >= range.from));

  const solvesByMember = new Map<string, DailySolve[]>(memberIds.map((id) => [id, []]));
  for (const solve of solves) solvesByMember.get(solve.userId)?.push(solve);
  const heatmapStart = addDays(today, -HEATMAP_DAYS);

  const syncTimes = group.members.flatMap(({ user }) => user.lastSyncedAt?.getTime() ?? []);
  const availableAt = group.lastManualSyncAt ? group.lastManualSyncAt.getTime() + GROUP_COOLDOWN_MS : 0;

  return {
    period,
    range,
    now: now.toISOString(),
    today,
    resetsAt: nextMidnight(tz, now).toISOString(),
    standings: rankMembers(memberIds, inPeriod).map(({ userId, lastSolvedAt, solves: memberSolves, ...counts }) => ({
      ...counts,
      member: members.get(userId)!,
      lastSolvedAt: lastSolvedAt?.toISOString() ?? null,
      solves: memberSolves.slice(0, SOLVES_PER_MEMBER).map(toSolveView),
    })),
    feed: solves
      .filter(({ day }) => day === today)
      .slice(0, FEED_LIMIT)
      .map((solve) => ({ ...toSolveView(solve), member: members.get(solve.userId)! })),
    activity: memberIds.map((id) => {
      const counts = countByDay(solvesByMember.get(id)!);
      const streaks = computeStreaks(counts, today);
      return {
        member: members.get(id)!,
        currentStreak: streaks.current,
        longestStreak: streaks.longest,
        days: Object.fromEntries(Object.entries(counts).filter(([day]) => day > heatmapStart)),
      };
    }),
    sync: {
      lastSyncedAt: syncTimes.length ? new Date(Math.max(...syncTimes)).toISOString() : null,
      availableAt: availableAt > now.getTime() ? new Date(availableAt).toISOString() : null,
      failedMembers: group.members.filter(({ user }) => user.lastSyncError).map(({ user }) => user.name),
    },
  };
}
