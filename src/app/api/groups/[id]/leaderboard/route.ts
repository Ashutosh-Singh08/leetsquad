import { ApiError, userRoute } from "@/lib/api";
import { getLeaderboard } from "@/lib/dashboard";
import { requireMembership } from "@/lib/groups";
import { isPeriod } from "@/lib/time";

export const GET = userRoute<{ id: string }>(async (request, { id }, user) => {
  const period = new URL(request.url).searchParams.get("period") ?? "today";
  if (!isPeriod(period)) throw new ApiError(400, "period must be today, yesterday, week or all.");
  return getLeaderboard(await requireMembership(id, user.id), user.id, period);
});
