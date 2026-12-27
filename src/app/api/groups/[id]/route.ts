import { readBody, userRoute } from "@/lib/api";
import { db } from "@/lib/db";
import { requireMembership, requireOwnership } from "@/lib/groups";
import { updateGroupSchema } from "@/lib/schemas";

type Params = { id: string };

export const GET = userRoute<Params>(async (_request, { id }, user) => {
  const group = await requireMembership(id, user.id);
  return {
    group: {
      id: group.id,
      name: group.name,
      inviteCode: group.inviteCode,
      timezone: group.timezone,
      createdAt: group.createdAt,
      myRole: group.myRole,
      members: group.members.map((member) => ({
        userId: member.userId,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
        leetcodeUsername: member.user.leetcodeUsername,
        role: member.role,
        joinedAt: member.joinedAt,
      })),
    },
  };
});

export const PATCH = userRoute<Params>(async (request, { id }, user) => {
  await requireOwnership(id, user.id);
  const data = await readBody(request, updateGroupSchema);
  const group = await db.group.update({ where: { id }, data });
  return { group: { id: group.id, name: group.name, timezone: group.timezone } };
});

export const DELETE = userRoute<Params>(async (_request, { id }, user) => {
  await requireOwnership(id, user.id);
  await db.group.delete({ where: { id } });
});
