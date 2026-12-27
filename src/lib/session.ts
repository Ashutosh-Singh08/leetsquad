import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

/** Reads the user from the database, so deleted accounts and new handles take effect at once. */
export const getCurrentUser = cache(async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, avatarUrl: true, leetcodeUsername: true },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** For pages: sends visitors to sign in, and new users to onboarding, then back here. */
export async function requireOnboardedUser(currentPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  const next = encodeURIComponent(currentPath);
  if (!user) redirect(`/login?next=${next}`);
  if (!user.leetcodeUsername) redirect(`/onboarding?next=${next}`);
  return user;
}
