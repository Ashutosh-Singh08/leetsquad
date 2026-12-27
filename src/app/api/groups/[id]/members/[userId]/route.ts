import { userRoute } from "@/lib/api";
import { removeMember, requireMembership, requireOwnership } from "@/lib/groups";

/** Members can remove themselves (leave); the owner can remove anyone. */
export const DELETE = userRoute<{ id: string; userId: string }>(async (_request, { id, userId }, user) => {
  if (userId === user.id) await requireMembership(id, user.id);
  else await requireOwnership(id, user.id);
  await removeMember(id, userId);
});
