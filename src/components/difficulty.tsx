import { cn } from "@/lib/utils";
import type { Difficulty } from "@/lib/leaderboard";

const STYLES: Record<Difficulty, { label: string; text: string }> = {
  EASY: { label: "Easy", text: "text-easy" },
  MEDIUM: { label: "Medium", text: "text-medium" },
  HARD: { label: "Hard", text: "text-hard" },
};

export function DifficultyLabel({ difficulty }: { difficulty: Difficulty }) {
  const { label, text } = STYLES[difficulty];
  return <span className={text}>{label}</span>;
}

/** "2 Easy • 1 Med • 1 Hard", leaving out difficulties with nothing solved. */
export function Breakdown({ easy, medium, hard, className }: { easy: number; medium: number; hard: number; className?: string }) {
  const parts = [
    { count: easy, label: "Easy", text: "text-easy" },
    { count: medium, label: "Med", text: "text-medium" },
    { count: hard, label: "Hard", text: "text-hard" },
  ].filter((part) => part.count > 0);
  if (parts.length === 0) return null;

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
        className,
      )}
    >
      {parts.map((part, i) => (
        <span key={part.label} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="text-muted-foreground" aria-hidden="true">
              •
            </span>
          )}
          <span className={part.text}>
            {part.count} {part.label}
          </span>
        </span>
      ))}
    </span>
  );
}

export function ProblemLink({ slug, title }: { slug: string; title: string }) {
  return (
    <a
      href={`https://leetcode.com/problems/${slug}/`}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm font-medium underline-offset-4 hover:underline"
    >
      {title}
    </a>
  );
}
