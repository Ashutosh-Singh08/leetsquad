import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinButton } from "@/components/squad-forms";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { plural } from "@/lib/format";
import { INVITE_CODE } from "@/lib/schemas";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Join a squad", robots: { index: false } };

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const code = (await params).code.toUpperCase();
  const user = await getCurrentUser();
  const group = INVITE_CODE.test(code)
    ? await db.group.findUnique({
        where: { inviteCode: code },
        select: { id: true, name: true, members: { select: { userId: true } } },
      })
    : null;

  if (!group) {
    return (
      <div className="grid justify-items-start gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">This invite doesn&apos;t work</h1>
        <p className="text-muted-foreground">
          The code may have been replaced, or the squad deleted. Ask for a new link.
        </p>
        <Button asChild size="lg" variant="secondary">
          <Link href={user ? "/squads" : "/"}>{user ? "Go to your squads" : "Go to LeetSquad"}</Link>
        </Button>
      </div>
    );
  }

  if (user && group.members.some((member) => member.userId === user.id)) redirect(`/squads/${group.id}`);
  const next = encodeURIComponent(`/join/${code}`);
  if (user && !user.leetcodeUsername) redirect(`/onboarding?next=${next}`);

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <p className="text-muted-foreground">You&apos;re invited to</p>
        <h1 className="text-3xl font-semibold tracking-tight break-words">{group.name}</h1>
        <p className="text-muted-foreground">
          {plural(group.members.length, "member")} comparing daily LeetCode solves.
        </p>
      </div>
      {user ? (
        <JoinButton code={code} />
      ) : (
        <div className="grid gap-2">
          <Button asChild size="lg">
            <Link href={`/signup?next=${next}`}>Create an account to join</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href={`/login?next=${next}`}>I already have an account</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
