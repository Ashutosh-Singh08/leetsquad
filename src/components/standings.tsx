"use client";

import { useState } from "react";
import { ChevronDownIcon, CrownIcon } from "lucide-react";
import { Breakdown, DifficultyLabel, ProblemLink } from "@/components/difficulty";
import { UserAvatar } from "@/components/user-avatar";
import type { StandingView } from "@/lib/dashboard";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  standings: StandingView[];
  timezone: string;
  /** Adds the date to each solve's time, for periods longer than a day. */
  showDates?: boolean;
};

export function Standings({ standings, timezone, showDates = false }: Props) {
  return (
    <ol className="divide-y overflow-hidden rounded-lg border bg-card">
      {standings.map((standing) => (
        <StandingRow key={standing.member.userId} standing={standing} timezone={timezone} showDates={showDates} />
      ))}
    </ol>
  );
}

function StandingRow({ standing, timezone, showDates }: { standing: StandingView; timezone: string; showDates: boolean }) {
  const [open, setOpen] = useState(false);
  const { member, rank, total, points, solves } = standing;
  const first = rank === 1;
  const expanded = open && total > 0;

  return (
    <li className={cn(first && "bg-primary/[0.07]")}>
      <div className="relative flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4 has-[>button:hover]:bg-foreground/[0.03]">
        <span
          className={cn(
            "w-6 shrink-0 text-center font-mono text-sm tabular-nums",
            first ? "font-semibold text-primary" : "text-muted-foreground",
          )}
        >
          <span className="sr-only">{rank ? "Rank " : "Not ranked"}</span>
          {rank ?? <span aria-hidden="true">–</span>}
        </span>

        <UserAvatar name={member.name} src={member.avatarUrl} />

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="truncate font-medium">{member.name}</span>
            {first && <CrownIcon className="size-4 shrink-0 fill-primary/25 text-primary" aria-label="In first place" />}
            {member.isMe && <span className="shrink-0 text-sm text-muted-foreground">you</span>}
          </p>
          {member.handle && (
            <a
              href={`https://leetcode.com/u/${member.handle}/`}
              target="_blank"
              rel="noreferrer"
              className="relative z-10 block w-fit max-w-full truncate text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              @{member.handle}
            </a>
          )}
          <Breakdown {...standing} className="mt-1.5 sm:hidden" />
        </div>

        <Breakdown {...standing} className="max-sm:hidden" />

        <p className={cn("w-12 shrink-0 text-right", total === 0 && "text-muted-foreground")}>
          <span className="block text-xl leading-6 font-semibold tabular-nums">{total}</span>
          <span className="block text-xs text-muted-foreground">solved</span>
        </p>

        <ChevronDownIcon
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180", total === 0 && "invisible")}
          aria-hidden="true"
        />
        {total > 0 && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={`Problems solved by ${member.name}`}
            className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2"
          />
        )}
      </div>

      {expanded && (
        <div className="px-3 pb-4 sm:px-4 sm:pl-[6.5rem]">
          <ul className="grid gap-2 border-t pt-3 text-sm">
            {solves.map((solve) => (
              <li key={`${solve.slug}-${solve.solvedAt}`} className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1">
                  <ProblemLink {...solve} />
                </span>
                <DifficultyLabel difficulty={solve.difficulty} />
                <time dateTime={solve.solvedAt} className="shrink-0 text-right text-muted-foreground tabular-nums">
                  {new Intl.DateTimeFormat("en-GB", {
                    timeZone: timezone,
                    ...(showDates && { day: "numeric", month: "short" }),
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(solve.solvedAt))}
                </time>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            {plural(points, "difficulty point")}
            {total > solves.length && ` · showing the latest ${solves.length} of ${total}`}
          </p>
        </div>
      )}
    </li>
  );
}
