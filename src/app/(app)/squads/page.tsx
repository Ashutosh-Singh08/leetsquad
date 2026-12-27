import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { CreateSquadForm, JoinSquadForm } from "@/components/squad-forms";
import { formatTimezone, plural } from "@/lib/format";
import { listGroups } from "@/lib/groups";
import { requireOnboardedUser } from "@/lib/session";
import { listTimezones } from "@/lib/timezones";

export const metadata: Metadata = { title: "Your squads" };

export default async function SquadsPage() {
  const user = await requireOnboardedUser("/squads");
  const groups = await listGroups(user.id);

  return (
    <div className="grid gap-10">
      {groups.length > 0 ? (
        <section className="grid gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Your squads</h1>
          <ul className="divide-y rounded-lg border bg-card">
            {groups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/squads/${group.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{group.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {plural(group.memberCount, "member")} · {formatTimezone(group.timezone)}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Start a squad, or join one</h1>
          <p className="max-w-prose text-muted-foreground">
            A squad is a private leaderboard. Create one and send your friends the code, or enter the code you were sent.
          </p>
        </div>
      )}

      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <section className="grid content-start gap-4">
          <h2 className="text-lg font-medium">Create a squad</h2>
          <CreateSquadForm timezones={listTimezones()} />
        </section>
        <section className="grid content-start gap-4">
          <h2 className="text-lg font-medium">Join with a code</h2>
          <JoinSquadForm />
        </section>
      </div>
    </div>
  );
}
