import { readBody, userRoute } from "@/lib/api";
import { linkHandle } from "@/lib/link-handle";
import { handleSchema } from "@/lib/schemas";

export const maxDuration = 60;

export const PUT = userRoute(async (request, _params, user) => {
  const { username } = await readBody(request, handleSchema);
  return { profile: await linkHandle(user.id, username) };
});
