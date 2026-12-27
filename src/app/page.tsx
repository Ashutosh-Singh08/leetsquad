import Link from "next/link";
import { CodeEntry } from "@/components/code-entry";
import { Logo } from "@/components/logo";
import { Standings } from "@/components/standings";
import { Button } from "@/components/ui/button";
import type { SolveView, StandingView } from "@/lib/dashboard";
import type { Difficulty } from "@/lib/leaderboard";
import { getCurrentUser } from "@/lib/session";

const solve = (title: string, difficulty: Difficulty, time: string): SolveView => ({
  slug: title.toLowerCase().replaceAll(" ", "-"),
  title,
  difficulty,
  solvedAt: `2026-01-15T${time}:00Z`,
});

function example(rank: number | null, name: string, handle: string, solves: SolveView[]): StandingView {
  const count = (difficulty: Difficulty) => solves.filter((s) => s.difficulty === difficulty).length;
  const [easy, medium, hard] = [count("EASY"), count("MEDIUM"), count("HARD")];
  return {
    member: { userId: handle, name, handle: null, avatarUrl: null, isMe: false },
    rank,
    total: solves.length,
    points: easy + 2 * medium + 3 * hard,
    easy,
    medium,
    hard,
    lastSolvedAt: solves[0]?.solvedAt ?? null,
    solves,
  };
}

const EXAMPLE = [
  example(1, "Priya", "priya", [
    solve("Trapping Rain Water", "HARD", "18:42"),
    solve("Group Anagrams", "MEDIUM", "12:10"),
    solve("Valid Anagram", "EASY", "11:51"),
    solve("Two Sum", "EASY", "09:20"),
  ]),
  example(2, "Marcus", "marcus", [
    solve("LRU Cache", "MEDIUM", "16:05"),
    solve("Number of Islands", "MEDIUM", "08:31"),
  ]),
  example(3, "Jun", "jun", [solve("Climbing Stairs", "EASY", "21:14"), solve("Coin Change", "MEDIUM", "20:47")]),
  example(null, "Sofia", "sofia", []),
];

const RULES = [
  { term: "What counts", detail: "Every problem you get accepted. Solving the same one twice in a day counts once." },
  { term: "Ties", detail: "Difficulty points decide: hard is 3, medium 2, easy 1. Still level? Whoever finished first wins." },
  { term: "Reset", detail: "Midnight in the timezone your squad picks. Past days, weeks and streaks are kept." },
  { term: "Updates", detail: "Every 30 minutes and just before midnight. Can't wait? Press Sync now." },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        {user ? (
          <Button asChild variant="secondary">
            <Link href="/squads">Your squads</Link>
          </Button>
        ) : (
          <Button asChild variant="ghost">
            <Link href="/login">Sign in</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <section className="grid items-center gap-12 pt-10 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:pt-20 lg:pb-28">
          <div className="grid gap-6">
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
              Who solved the most LeetCode today?
            </h1>
            <p className="max-w-[46ch] text-lg text-muted-foreground">
              Put your friends in a private squad. LeetSquad counts everyone&apos;s accepted problems straight from
              LeetCode and ranks you, every day.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
              <Button asChild size="lg">
                <Link href={user ? "/squads" : "/signup"}>Create a squad</Link>
              </Button>
              <CodeEntry />
            </div>
          </div>

          <figure className="min-w-0">
            <Standings standings={EXAMPLE} timezone="UTC" />
            <figcaption className="mt-3 text-sm text-muted-foreground">
              An example day. Select someone to see what they solved.
            </figcaption>
          </figure>
        </section>

        <section className="border-t py-14">
          <h2 className="text-2xl font-semibold tracking-tight">How a day is scored</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-7 sm:grid-cols-2">
            {RULES.map(({ term, detail }) => (
              <div key={term}>
                <dt className="font-medium">{term}</dt>
                <dd className="mt-1 max-w-[52ch] text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 text-sm text-muted-foreground sm:px-6">
        <p className="border-t py-6">LeetSquad uses public LeetCode data and isn&apos;t affiliated with LeetCode.</p>
      </footer>
    </>
  );
}
