// Loads the rows the KPI module needs and hands them to computeMetrics().
//
// Sized for the pilot: it reads every job, offer and booking hold since the
// earliest date any metric looks at (the weekly trend or the window,
// whichever is older), plus all completed jobs ever (suki pairs and repeat
// clients need history). At one city that is thousands of rows, not
// millions. Past roughly 100k jobs, move these to SQL aggregates or a
// nightly rollup table (docs/SCALING.md); the pure module's definitions
// stay the same either way.

import { db } from "./db";
import { DAY_MS, MetricsInput, computeMetrics } from "./metrics";

export const WINDOW_DAYS = [7, 30, 90] as const;
const TREND_WEEKS = 8;

export async function loadMetrics(days: number, now = new Date()) {
  const to = now;
  const from = new Date(to.getTime() - days * DAY_MS);
  const since = new Date(Math.min(from.getTime(), to.getTime() - TREND_WEEKS * 7 * DAY_MS));

  const [users, jobs, offers, holds, money, disputes] = await Promise.all([
    db.user.findMany({
      where: { isAdmin: false },
      select: {
        id: true,
        createdAt: true,
        phoneVerifiedAt: true,
        isProvider: true,
        status: true,
        cityCode: true,
        signupSource: true,
        _count: { select: { providerCategories: true } },
      },
    }),
    db.job.findMany({
      where: { OR: [{ createdAt: { gte: since } }, { status: { in: ["OPEN", "COMPLETED"] } }] },
      select: {
        id: true,
        clientId: true,
        createdAt: true,
        status: true,
        visibility: true,
        cityCode: true,
        assignedProviderId: true,
        agreedPriceCents: true,
        completedAt: true,
      },
    }),
    db.offer.findMany({ select: { jobId: true, providerId: true, createdAt: true } }),
    db.ledgerEntry.findMany({
      where: { type: "ESCROW_HOLD", createdAt: { gte: since }, jobId: { not: null } },
      select: { jobId: true, createdAt: true },
    }),
    db.ledgerEntry.findMany({
      where: { type: { in: ["COMMISSION", "ESCROW_RELEASE_PAYOUT", "ESCROW_REFUND"] }, createdAt: { gte: since } },
      select: { userId: true, type: true, amountCents: true, createdAt: true },
    }),
    db.dispute.findMany({ select: { jobId: true, createdAt: true } }),
  ]);

  const input: MetricsInput = {
    users: users.map(({ _count, ...u }) => ({ ...u, categoryCount: _count.providerCategories })),
    jobs,
    offers,
    holds: holds.map((h) => ({ jobId: h.jobId!, createdAt: h.createdAt })),
    money,
    disputes,
  };
  return computeMetrics(input, { from, to, weeks: TREND_WEEKS });
}
