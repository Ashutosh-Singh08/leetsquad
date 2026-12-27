import { userRoute } from "@/lib/api";
import { regenerateInviteCode, requireOwnership } from "@/lib/groups";

/** Replaces the invite code. The old code and link stop working. */
export const POST = userRoute<{ id: string }>(async (_request, { id }, user) => {
  await requireOwnership(id, user.id);
  const { inviteCode } = await regenerateInviteCode(id);
  return { inviteCode };
});
