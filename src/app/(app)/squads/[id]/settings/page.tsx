import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { InviteDetails } from "@/components/invite-details";
import {
  DeleteSquadButton,
  LeaveSquadButton,
  RegenerateCodeButton,
  RemoveMemberButton,
  SquadDetailsForm,
} from "@/components/squad-settings";
import { UserAvatar } from "@/components/user-avatar";
import { formatTimezone } from "@/lib/format";
import { getGroupForMember } from "@/lib/groups";
import { requireOnboardedUser } from "@/lib/session";
import { listTimezones } from "@/lib/timezones";

export const metadata: Metadata = { title: "Squad settings" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t py-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-10">
      <h2 className="font-medium">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function SettingsPage({ params }: PageProps<"/squads/[id]/settings">) {
  const { id } = await params;
  const user = await requireOnboardedUser(`/squads/${id}/settings`);
  const group = await getGroupForMember(id, user.id);
  if (!group) notFound();
  const isOwner = group.myRole === "OWNER";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/squads/${id}`}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        {group.name}
      </Link>
      <h1 className="mt-3 mb-8 text-2xl font-semibold tracking-tight">Squad settings</h1>

      <Section title="Details">
        {isOwner ? (
          <SquadDetailsForm groupId={id} name={group.name} timezone={group.timezone} timezones={listTimezones()} />
        ) : (
          <p className="text-muted-foreground">
            Days start and end at midnight in {formatTimezone(group.timezone)}. Only the owner can change the name or
            timezone.
          </p>
        )}
      </Section>

      <Section title="Invite">
        <InviteDetails inviteCode={group.inviteCode} />
        {isOwner && <RegenerateCodeButton groupId={id} />}
      </Section>

      <Section title="Members">
        <ul className="divide-y rounded-lg border bg-card">
          {group.members.map((member) => (
            <li key={member.userId} className="flex items-center gap-3 px-4 py-3">
              <UserAvatar name={member.user.name} src={member.user.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {member.user.name}
                  {member.userId === user.id && <span className="ml-1.5 font-normal text-muted-foreground">you</span>}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  @{member.user.leetcodeUsername}
                  {member.role === "OWNER" && " · Owner"}
                </p>
              </div>
              {isOwner && member.userId !== user.id && (
                <RemoveMemberButton groupId={id} userId={member.userId} name={member.user.name} />
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={isOwner ? "Leave or delete" : "Leave"}>
        <div className="flex flex-wrap gap-2">
          <LeaveSquadButton
            groupId={id}
            userId={user.id}
            consequence={
              group.members.length === 1
                ? "You're the only member, so the squad will be deleted."
                : isOwner
                  ? "Ownership passes to whoever has been here longest. You'll need an invite to come back."
                  : "You'll need an invite to come back. Your solves stay on your account."
            }
          />
          {isOwner && <DeleteSquadButton groupId={id} name={group.name} />}
        </div>
      </Section>
    </div>
  );
}
