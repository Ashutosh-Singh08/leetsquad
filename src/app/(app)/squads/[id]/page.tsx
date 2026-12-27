import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { getLeaderboard } from "@/lib/dashboard";
import { getGroupForMember } from "@/lib/groups";
import { getCurrentUser, requireOnboardedUser } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/squads/[id]">): Promise<Metadata> {
  const user = await getCurrentUser();
  const group = user && (await getGroupForMember((await params).id, user.id));
  return { title: group?.name ?? "Squad" };
}

export default async function SquadPage({ params }: PageProps<"/squads/[id]">) {
  const { id } = await params;
  const user = await requireOnboardedUser(`/squads/${id}`);
  const group = await getGroupForMember(id, user.id);
  if (!group) notFound();

  return (
    <Dashboard
      key={id}
      group={{ id, name: group.name, inviteCode: group.inviteCode, timezone: group.timezone }}
      initial={await getLeaderboard(group, user.id, "today")}
    />
  );
}
