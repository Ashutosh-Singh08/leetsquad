import { ApiError, readBody, requireLeetCodeHandle, userRoute } from "@/lib/api";
import { joinGroup } from "@/lib/groups";
import { allowRequest } from "@/lib/rate-limit";
import { joinGroupSchema } from "@/lib/schemas";

export const POST = userRoute(async (request, _params, user) => {
  requireLeetCodeHandle(user);
  const { code } = await readBody(request, joinGroupSchema);
  // Keeps codes from being guessed by brute force.
  if (!allowRequest(`join:${user.id}`, 10, 60_000)) {
    throw new ApiError(429, "Too many attempts. Wait a minute and try again.");
  }
  const { id, name } = await joinGroup(user.id, code);
  return { group: { id, name } };
});
