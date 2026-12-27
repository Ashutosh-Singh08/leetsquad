"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCwIcon, SettingsIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import useSWR from "swr";
import { ActivityFeed } from "@/components/activity-feed";
import { InviteDetails } from "@/components/invite-details";
import { MemberActivity } from "@/components/member-activity";
import { Standings } from "@/components/standings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNow } from "@/hooks/use-browser";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { LeaderboardPayload } from "@/lib/dashboard";
import { formatDay, formatTimezone, plural, timeAgo, timeUntil } from "@/lib/format";
import type { Period } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props = {
  group: { id: string; name: string; inviteCode: string; timezone: string };
  initial: LeaderboardPayload;
};

const TABS: { value: Period; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "This week" },
  { value: "all", label: "All time" },
];

const EMPTY: Record<Period, string> = {
  today: "Nobody has solved anything yet today. The first accepted answer takes the lead.",
  yesterday: "Nobody solved anything yesterday.",
  week: "Nobody has solved anything yet this week.",
  all: "No solves tracked yet. They appear after the next sync.",
};

function rangeLabel({ period, range, today }: LeaderboardPayload): string {
  if (range.from === null) return "Every solve since tracking began";
  const to = formatDay(range.to, today);
  return period === "week" && range.from !== range.to ? `${formatDay(range.from, today)} – ${to}` : to;
}

export function Dashboard({ group, initial }: Props) {
  const [period, setPeriod] = useState<Period>("today");
  const { data = initial, error, mutate } = useSWR<LeaderboardPayload>(
    `/api/groups/${group.id}/leaderboard?period=${period}`,
    apiFetch,
    { fallbackData: period === "today" ? initial : undefined, keepPreviousData: true, refreshInterval: 60_000 },
  );
  const switching = data.period !== period;
  const isAlone = data.standings.length < 2;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{group.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {plural(data.standings.length, "member")} · {formatTimezone(group.timezone)} ·{" "}
            <ResetCountdown resetsAt={data.resetsAt} serverNow={data.now} />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SyncButton groupId={group.id} sync={data.sync} serverNow={data.now} onSynced={() => mutate()} />
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">
                <UserPlusIcon />
                Invite
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Invite friends to {group.name}</DialogTitle>
                <DialogDescription>Anyone with the code or link can join.</DialogDescription>
              </DialogHeader>
              <InviteDetails inviteCode={group.inviteCode} />
            </DialogContent>
          </Dialog>
          <Button asChild variant="ghost" size="icon">
            <Link href={`/squads/${group.id}/settings`} aria-label="Squad settings">
              <SettingsIcon />
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t refresh the leaderboard: {errorMessage(error)}
        </p>
      )}

      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-label="Leaderboard" className="grid min-w-0 content-start gap-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Tabs value={period} onValueChange={(value) => setPeriod(value as Period)} className="max-sm:w-full">
              <TabsList className="h-9! max-sm:w-full">
                {TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="px-2.5 sm:px-3">
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <p className="text-sm text-muted-foreground">{rangeLabel(data)}</p>
          </div>

          <div className={cn("grid gap-3 transition-opacity", switching && "opacity-50")} aria-busy={switching}>
            <Standings standings={data.standings} timezone={group.timezone} showDates={data.period === "week" || data.period === "all"} />
            {data.standings.every((standing) => standing.total === 0) && (
              <p className="text-sm text-muted-foreground">{EMPTY[data.period]}</p>
            )}
          </div>

          {isAlone && (
            <div className="mt-3 grid gap-4 rounded-lg border border-dashed p-4 sm:p-5">
              <div>
                <h2 className="font-medium">You&apos;re the only one here</h2>
                <p className="mt-1 text-sm text-muted-foreground">Send this to a friend and you have a race.</p>
              </div>
              <InviteDetails inviteCode={group.inviteCode} />
            </div>
          )}
        </section>

        <aside className="lg:row-span-2 lg:border-l lg:pl-8">
          <h2 className="mb-4 font-medium lg:flex lg:h-9 lg:items-center">Solved today</h2>
          <ActivityFeed feed={data.feed} serverNow={data.now} />
        </aside>

        <section className="grid min-w-0 content-start gap-5 border-t pt-8">
          <h2 className="font-medium">Streaks and activity</h2>
          <MemberActivity activity={data.activity} today={data.today} />
        </section>
      </div>
    </div>
  );
}

function ResetCountdown({ resetsAt, serverNow }: { resetsAt: string; serverNow: string }) {
  const now = useNow(serverNow, 15_000);
  return <>resets in {timeUntil(resetsAt, now)}</>;
}

type SyncButtonProps = {
  groupId: string;
  sync: LeaderboardPayload["sync"];
  serverNow: string;
  onSynced: () => Promise<unknown>;
};

function SyncButton({ groupId, sync, serverNow, onSynced }: SyncButtonProps) {
  const [pending, setPending] = useState(false);
  const now = useNow(serverNow, 1000);
  const wait = sync.availableAt ? Math.ceil((Date.parse(sync.availableAt) - now) / 1000) : 0;

  async function start() {
    setPending(true);
    try {
      const result = await apiFetch<{ failed: number }>(`/api/groups/${groupId}/sync`, { method: "POST" });
      if (result.failed > 0) toast.warning(`LeetCode didn't answer for ${plural(result.failed, "member")}. We'll retry automatically.`);
      else toast.success("Leaderboard is up to date");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      await onSynced().catch(() => {});
      setPending(false);
    }
  }

  return (
    <>
      <span className="text-sm text-muted-foreground max-md:hidden">
        {sync.failedMembers.length > 0
          ? `Last sync failed for ${sync.failedMembers.join(", ")}`
          : sync.lastSyncedAt && `Synced ${timeAgo(sync.lastSyncedAt, now)}`}
      </span>
      <Button onClick={start} disabled={pending || wait > 0} className="tabular-nums">
        <RefreshCwIcon className={cn(pending && "animate-spin")} />
        {pending ? "Syncing…" : wait > 0 ? `Sync in ${wait}s` : "Sync now"}
      </Button>
    </>
  );
}
