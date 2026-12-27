import { GroupSwitcher } from "@/components/group-switcher";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";
import { listGroups } from "@/lib/groups";
import { HOME_PATH } from "@/lib/next-path";
import { getCurrentUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Pages do the redirecting, because only they know which path to come back to.
  if (!user?.leetcodeUsername) return children;
  const groups = await listGroups(user.id);

  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4 sm:gap-3 sm:px-6">
          <Logo href={HOME_PATH} compact={groups.length > 0} />
          <GroupSwitcher groups={groups} />
          <UserMenu name={user.name} email={user.email} avatarUrl={user.avatarUrl} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </>
  );
}
