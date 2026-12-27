import { ApiError, userRoute } from "@/lib/api";
import { requireMembership } from "@/lib/groups";
import { claimManualSync, GROUP_COOLDOWN_MS, syncUsers } from "@/lib/sync";

export const maxDuration = 120;

export const POST = userRoute<{ id: string }>(async (_request, { id }, user) => {
  const group = await requireMembership(id, user.id);
  const now = new Date();

  if (!(await claimManualSync(id, now))) {
    const elapsed = now.getTime() - (group.lastManualSyncAt?.getTime() ?? now.getTime());
    const retryAfter = Math.max(1, Math.ceil((GROUP_COOLDOWN_MS - elapsed) / 1000));
    throw new ApiError(429, `This squad was just synced. Try again in ${retryAfter}s.`, { retryAfter });
  }

  const results = await syncUsers(group.members.map((member) => member.userId));
  const count = (status: string) => results.filter((result) => result.status === status).length;
  return {
    synced: count("synced"),
    skipped: count("skipped"),
    failed: count("failed"),
    availableAt: new Date(now.getTime() + GROUP_COOLDOWN_MS).toISOString(),
  };
});
