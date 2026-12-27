/**
 * Fills the database with a demo squad so there's something to look at.
 *
 * The people and their solves are made up and are never synced with LeetCode.
 * Running it again regenerates their history up to the current time; real
 * accounts that joined the demo squad stay in it.
 */
import "dotenv/config";
import { hashSync } from "bcryptjs";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import type { Difficulty } from "../src/lib/leaderboard";

const PASSWORD = "leetsquad-demo";
const INVITE_CODE = "DEMO42";
const HISTORY_DAYS = 120;

const PROBLEMS: Record<Difficulty, string[]> = {
  EASY: [
    "Two Sum", "Valid Parentheses", "Merge Two Sorted Lists", "Best Time to Buy and Sell Stock", "Valid Palindrome",
    "Invert Binary Tree", "Valid Anagram", "Binary Search", "Flood Fill", "Balanced Binary Tree", "Linked List Cycle",
    "First Bad Version", "Ransom Note", "Climbing Stairs", "Longest Palindrome", "Reverse Linked List",
    "Majority Element", "Add Binary", "Middle of the Linked List", "Contains Duplicate", "Missing Number",
  ],
  MEDIUM: [
    "Maximum Subarray", "Insert Interval", "01 Matrix", "K Closest Points to Origin", "3Sum", "Clone Graph",
    "Course Schedule", "Coin Change", "Product of Array Except Self", "Number of Islands", "Rotting Oranges",
    "Combination Sum", "Permutations", "Merge Intervals", "Time Based Key Value Store", "Accounts Merge",
    "Sort Colors", "Word Break", "LRU Cache", "Group Anagrams", "Unique Paths", "Container With Most Water",
  ],
  HARD: [
    "Minimum Window Substring", "Trapping Rain Water", "Find Median from Data Stream", "Word Ladder",
    "Basic Calculator", "Merge k Sorted Lists", "Largest Rectangle in Histogram",
  ],
};

/** `activity` is the chance of solving anything on a given day. */
const PEOPLE = [
  { name: "Alex Rivera", handle: "demo_alex", activity: 0.85, mostPerDay: 5 },
  { name: "Priya Nair", handle: "demo_priya", activity: 0.92, mostPerDay: 4 },
  { name: "Marcus Lee", handle: "demo_marcus", activity: 0.55, mostPerDay: 3 },
  { name: "Sofia Conti", handle: "demo_sofia", activity: 0.35, mostPerDay: 6 },
];

/** Small seeded generator (mulberry32), so every run gives the same history. */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slugify = (title: string) => title.toLowerCase().replaceAll(" ", "-");

function buildHistory(userId: string, person: (typeof PEOPLE)[number], seed: number): Prisma.SolvedProblemCreateManyInput[] {
  const random = createRandom(seed);
  const now = Date.now();
  const today = Date.parse(new Date(now).toISOString().slice(0, 10));
  const rows: Prisma.SolvedProblemCreateManyInput[] = [];

  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo--) {
    // Everyone but the last person has solved something today, so the board isn't empty.
    const active = daysAgo === 0 ? person !== PEOPLE.at(-1) : random() < person.activity;
    if (!active) continue;

    const dayStart = today - daysAgo * 86_400_000;
    const dayLength = daysAgo === 0 ? now - dayStart : 86_400_000;
    const solved = new Set<string>();
    for (let i = Math.ceil(random() * person.mostPerDay); i > 0; i--) {
      const roll = random();
      const difficulty: Difficulty = roll < 0.45 ? "EASY" : roll < 0.88 ? "MEDIUM" : "HARD";
      const title = PROBLEMS[difficulty][Math.floor(random() * PROBLEMS[difficulty].length)];
      if (solved.has(title)) continue;
      solved.add(title);
      const solvedAt = new Date(dayStart + Math.floor(random() * dayLength));
      rows.push({
        userId,
        problemSlug: slugify(title),
        problemTitle: title,
        difficulty,
        solvedDate: new Date(dayStart),
        solvedAt,
        lastSolvedAt: solvedAt,
      });
    }
  }
  return rows;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The demo seed has a public password. Don't run it in production.");

  const group = await db.group.upsert({
    where: { inviteCode: INVITE_CODE },
    create: { name: "Demo Squad", inviteCode: INVITE_CODE, timezone: "UTC" },
    update: {},
  });

  const passwordHash = hashSync(PASSWORD, 12);
  for (const [i, person] of PEOPLE.entries()) {
    const email = `${person.handle.replace("demo_", "")}@demo.leetsquad.test`;
    const user = await db.user.upsert({
      where: { email },
      create: { email, name: person.name, leetcodeUsername: person.handle, passwordHash, isDemo: true },
      update: {},
    });
    await db.groupMember.upsert({
      where: { userId_groupId: { userId: user.id, groupId: group.id } },
      create: { userId: user.id, groupId: group.id, role: i === 0 ? "OWNER" : "MEMBER" },
      update: {},
    });
    await db.solvedProblem.deleteMany({ where: { userId: user.id } });
    await db.solvedProblem.createMany({ data: buildHistory(user.id, person, i + 1) });
  }

  console.log(`Demo squad ready. Sign in as alex@demo.leetsquad.test / ${PASSWORD}, or join with code ${INVITE_CODE}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
