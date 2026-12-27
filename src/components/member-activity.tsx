import { UserAvatar } from "@/components/user-avatar";
import type { ActivityView } from "@/lib/dashboard";
import { formatDay, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKS = 18;
const DAY_MS = 86_400_000;

/** Weeks as columns, Monday on top; the last column is the current week. */
function buildWeeks(today: string): string[][] {
  const end = Date.parse(`${today}T00:00:00Z`);
  const sinceMonday = (new Date(end).getUTCDay() + 6) % 7;
  const start = end - (sinceMonday + (WEEKS - 1) * 7) * DAY_MS;
  return Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => new Date(start + (week * 7 + day) * DAY_MS).toISOString().slice(0, 10)),
  );
}

function heatClass(count: number): string {
  if (count === 0) return "bg-heat-0";
  if (count === 1) return "bg-heat-1";
  if (count === 2) return "bg-heat-2";
  if (count <= 4) return "bg-heat-3";
  return "bg-heat-4";
}

export function MemberActivity({ activity, today }: { activity: ActivityView[]; today: string }) {
  const weeks = buildWeeks(today);
  return (
    <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
      {activity.map(({ member, currentStreak, longestStreak, days }) => {
        const total = Object.values(days).reduce((sum, count) => sum + count, 0);
        return (
          <li key={member.userId} className="grid content-start gap-3">
            <div className="flex items-center gap-2.5">
              <UserAvatar name={member.name} src={member.avatarUrl} size="sm" />
              <span className="min-w-0 flex-1 truncate font-medium">{member.name}</span>
              <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                <span className={cn(currentStreak > 0 && "font-medium text-foreground")}>{currentStreak}-day streak</span>
                {longestStreak > currentStreak && ` · best ${longestStreak}`}
              </span>
            </div>
            <div
              role="img"
              aria-label={`${plural(total, "problem")} solved in the last ${WEEKS} weeks`}
              className="grid w-full max-w-80 grid-flow-col grid-rows-7 gap-[3px]"
            >
              {weeks.flat().map((day) =>
                day > today ? (
                  <span key={day} />
                ) : (
                  <span
                    key={day}
                    title={`${formatDay(day, today)}: ${days[day] ?? 0} solved`}
                    className={cn("aspect-square rounded-[2px]", heatClass(days[day] ?? 0))}
                  />
                ),
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
