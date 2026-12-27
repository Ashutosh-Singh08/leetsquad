import { readBody, userRoute } from "@/lib/api";
import { verifyHandle } from "@/lib/link-handle";
import { handleSchema } from "@/lib/schemas";

/** Previews a LeetCode profile without saving anything. */
export const POST = userRoute(async (request, _params, user) => {
  const { username } = await readBody(request, handleSchema);
  return { profile: await verifyHandle(user.id, username) };
});
