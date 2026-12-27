"use client";

import { DifficultyLabel, ProblemLink } from "@/components/difficulty";
import { UserAvatar } from "@/components/user-avatar";
import { useNow } from "@/hooks/use-browser";
import type { LeaderboardPayload } from "@/lib/dashboard";
import { timeAgo } from "@/lib/format";

export function ActivityFeed({ feed, serverNow }: { feed: LeaderboardPayload["feed"]; serverNow: string }) {
  const now = useNow(serverNow, 30_000);

  if (feed.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing solved yet today. New solves show up here after each sync.</p>;
  }
  return (
    <ul className="grid gap-4">
      {feed.map((solve) => (
        <li key={`${solve.member.userId}-${solve.slug}`} className="flex gap-3 text-sm">
          <UserAvatar name={solve.member.name} src={solve.member.avatarUrl} size="sm" />
          <div className="min-w-0 pt-0.5">
            <p className="break-words">
              {solve.member.isMe ? "You" : solve.member.name} solved <ProblemLink {...solve} />{" "}
              <span className="whitespace-nowrap">
                (<DifficultyLabel difficulty={solve.difficulty} />)
              </span>
            </p>
            <time dateTime={solve.solvedAt} className="text-muted-foreground">
              {timeAgo(solve.solvedAt, now)}
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}
