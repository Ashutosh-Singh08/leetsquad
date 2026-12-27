import { readBody, requireLeetCodeHandle, userRoute } from "@/lib/api";
import { createGroup, listGroups } from "@/lib/groups";
import { createGroupSchema } from "@/lib/schemas";

export const GET = userRoute(async (_request, _params, user) => ({ groups: await listGroups(user.id) }));

export const POST = userRoute(async (request, _params, user) => {
  requireLeetCodeHandle(user);
  const { id, name, inviteCode, timezone } = await createGroup(user.id, await readBody(request, createGroupSchema));
  return { group: { id, name, inviteCode, timezone } };
});
