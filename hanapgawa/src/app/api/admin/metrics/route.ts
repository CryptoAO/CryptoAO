import { api, ok, requireAdmin } from "@/lib/api";
import { WINDOW_DAYS, loadMetrics } from "@/lib/metrics.server";

export const GET = api(async (req) => {
  await requireAdmin();
  const asked = Number(req.nextUrl.searchParams.get("days"));
  const days = (WINDOW_DAYS as readonly number[]).includes(asked) ? asked : 30;
  return ok({ metrics: await loadMetrics(days) });
});
