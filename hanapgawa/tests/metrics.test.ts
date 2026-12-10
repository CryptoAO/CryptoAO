import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MetricJob,
  MetricUser,
  MetricsInput,
  atLeast,
  atMost,
  computeMetrics,
  median,
  rate,
} from "../src/lib/metrics";

const TO = new Date("2026-12-01T00:00:00Z");
const FROM = new Date(TO.getTime() - 30 * DAY_MS);
const daysAgo = (d: number, h = 0) => new Date(TO.getTime() - d * DAY_MS + h * 3_600_000);

function user(id: string, over: Partial<MetricUser> = {}): MetricUser {
  return {
    id,
    createdAt: daysAgo(20),
    phoneVerifiedAt: daysAgo(20),
    isProvider: false,
    status: "ACTIVE",
    cityCode: "137404",
    categoryCount: 0,
    signupSource: null,
    ...over,
  };
}

function job(id: string, over: Partial<MetricJob> = {}): MetricJob {
  return {
    id,
    clientId: "c1",
    createdAt: daysAgo(10),
    status: "OPEN",
    visibility: "PUBLIC",
    cityCode: "137404",
    assignedProviderId: null,
    agreedPriceCents: null,
    completedAt: null,
    ...over,
  };
}

const empty: MetricsInput = { users: [], jobs: [], offers: [], holds: [], money: [], disputes: [] };

describe("rate, median and verdicts", () => {
  it("keeps numerator and denominator and refuses to divide by zero", () => {
    expect(rate(0, 0)).toEqual({ num: 0, den: 0, value: null });
    expect(rate(3, 4).value).toBe(0.75);
  });

  it("computes medians for odd and even counts", () => {
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("will not grade a tiny sample", () => {
    expect(atLeast(rate(1, 1), 0.7)).toBe("na");
    expect(atMost(rate(0, 2), 0.02)).toBe("na");
  });

  it("grades floors and ceilings with a warn band", () => {
    expect(atLeast(rate(7, 10), 0.7)).toBe("good");
    expect(atLeast(rate(6, 10), 0.7)).toBe("warn");
    expect(atLeast(rate(5, 10), 0.7)).toBe("bad");
    expect(atMost(rate(0, 50), 0.02)).toBe("good");
    expect(atMost(rate(2, 50), 0.02)).toBe("warn");
    expect(atMost(rate(5, 50), 0.02)).toBe("bad");
  });
});

describe("computeMetrics", () => {
  it("returns empty-but-valid shapes for an empty database", () => {
    const m = computeMetrics(empty, { from: FROM, to: TO });
    expect(m.liquidity.offered24h.value).toBeNull();
    expect(m.health).toEqual({ liquidity: "na", completion: "na", disputes: "na" });
    expect(m.weekly).toHaveLength(8);
    expect(m.funnel.clients[0].count).toBe(0);
  });

  it("counts liquidity only for public jobs old enough to have had 24 hours", () => {
    const m = computeMetrics(
      {
        ...empty,
        jobs: [
          job("a", { createdAt: daysAgo(10) }), // offer after 2h -> counts
          job("b", { createdAt: daysAgo(10) }), // offer after 30h -> late
          job("c", { createdAt: daysAgo(10) }), // never offered
          job("d", { createdAt: daysAgo(0, -5) }), // 5h old: not eligible yet
          job("e", { createdAt: daysAgo(10), visibility: "DIRECT" }), // private request: excluded
        ],
        offers: [
          { jobId: "a", providerId: "p1", createdAt: daysAgo(10, 2) },
          { jobId: "a", providerId: "p2", createdAt: daysAgo(10, 5) },
          { jobId: "b", providerId: "p1", createdAt: daysAgo(10, 30) },
          { jobId: "d", providerId: "p1", createdAt: daysAgo(0, -4) },
        ],
      },
      { from: FROM, to: TO },
    );
    expect(m.liquidity.offered24h).toEqual({ num: 1, den: 3, value: 1 / 3 });
    expect(m.liquidity.medianHoursToFirstOffer).toBe(16); // median of 2h and 30h
  });

  it("measures completion on resolved bookings, with disputes taking precedence", () => {
    const m = computeMetrics(
      {
        ...empty,
        jobs: [
          job("ok1", { status: "COMPLETED", completedAt: daysAgo(3), assignedProviderId: "p1", agreedPriceCents: 50_000 }),
          job("ok2", { status: "COMPLETED", completedAt: daysAgo(2), assignedProviderId: "p1", agreedPriceCents: 30_000 }),
          job("cx", { status: "CANCELLED" }),
          job("dz", { status: "COMPLETED", completedAt: daysAgo(1), assignedProviderId: "p2", agreedPriceCents: 20_000 }),
          job("wip", { status: "IN_PROGRESS", assignedProviderId: "p2" }),
          job("old", { status: "COMPLETED", completedAt: daysAgo(60), assignedProviderId: "p1", agreedPriceCents: 10_000 }),
        ],
        holds: [
          { jobId: "ok1", createdAt: daysAgo(5) },
          { jobId: "ok2", createdAt: daysAgo(4) },
          { jobId: "cx", createdAt: daysAgo(4) },
          { jobId: "dz", createdAt: daysAgo(4) },
          { jobId: "wip", createdAt: daysAgo(1) },
          { jobId: "old", createdAt: daysAgo(62) }, // outside the window
        ],
        disputes: [{ jobId: "dz", createdAt: daysAgo(1) }],
      },
      { from: FROM, to: TO },
    );
    expect(m.completion.booked).toBe(5);
    expect(m.completion.inFlight).toBe(1);
    expect(m.completion.completed).toEqual({ num: 2, den: 4, value: 0.5 });
    expect(m.completion.cancelled.num).toBe(1);
    expect(m.completion.disputed.num).toBe(1);
    // Disputes per completion in the window: 1 dispute / 3 completions.
    expect(m.disputeRate).toEqual({ num: 1, den: 3, value: 1 / 3 });
    expect(m.money.gmvCents).toBe(100_000);
  });

  it("recognises suki pairs and repeat clients across the window boundary", () => {
    const m = computeMetrics(
      {
        ...empty,
        jobs: [
          job("j1", { clientId: "c1", status: "COMPLETED", completedAt: daysAgo(40), assignedProviderId: "p1", agreedPriceCents: 1 }),
          job("j2", { clientId: "c1", status: "COMPLETED", completedAt: daysAgo(5), assignedProviderId: "p1", agreedPriceCents: 1 }),
          job("j3", { clientId: "c2", status: "COMPLETED", completedAt: daysAgo(4), assignedProviderId: "p1", agreedPriceCents: 1 }),
        ],
      },
      { from: FROM, to: TO },
    );
    // j2 repeats a pair first completed before the window: it is a suki job.
    expect(m.repeat.sukiShare).toEqual({ num: 1, den: 2, value: 0.5 });
    expect(m.repeat.clientsWith2Plus).toEqual({ num: 1, den: 2, value: 0.5 });
    expect(m.providers.active).toBe(1);
  });

  it("realises the take rate from platform commission rows only", () => {
    const m = computeMetrics(
      {
        ...empty,
        jobs: [job("j", { status: "COMPLETED", completedAt: daysAgo(2), assignedProviderId: "p1", agreedPriceCents: 50_000 })],
        money: [
          { userId: null, type: "COMMISSION", amountCents: 6_000, createdAt: daysAgo(2) },
          { userId: "p1", type: "ESCROW_RELEASE_PAYOUT", amountCents: 44_000, createdAt: daysAgo(2) },
          { userId: "c9", type: "ESCROW_REFUND", amountCents: 20_000, createdAt: daysAgo(3) },
          { userId: null, type: "COMMISSION", amountCents: 9_999, createdAt: daysAgo(90) }, // outside window
        ],
      },
      { from: FROM, to: TO },
    );
    expect(m.money.commissionCents).toBe(6_000);
    expect(m.money.takeRate.value).toBeCloseTo(0.12);
    expect(m.money.refundsCents).toBe(20_000);
    expect(m.providers.medianPayoutCents).toBe(44_000);
  });

  it("builds both activation funnels from the signup cohort", () => {
    const m = computeMetrics(
      {
        ...empty,
        users: [
          user("c1"),
          user("c2", { phoneVerifiedAt: null }),
          user("p1", { isProvider: true, categoryCount: 2 }),
          user("p2", { isProvider: true }),
          user("old", { createdAt: daysAgo(90) }), // not in this cohort
        ],
        jobs: [job("j", { clientId: "c1", status: "COMPLETED", completedAt: daysAgo(2), assignedProviderId: "p1", agreedPriceCents: 1 })],
        holds: [{ jobId: "j", createdAt: daysAgo(3) }],
        offers: [{ jobId: "j", providerId: "p1", createdAt: daysAgo(4) }],
      },
      { from: FROM, to: TO },
    );
    expect(m.funnel.clients.map((s) => s.count)).toEqual([2, 1, 1, 1, 1]);
    expect(m.funnel.providers.map((s) => s.count)).toEqual([2, 2, 1, 1, 1]);
  });

  it("attributes signups and outcomes to their source", () => {
    const m = computeMetrics(
      {
        ...empty,
        users: [
          user("a", { signupSource: "fb" }),
          user("b", { signupSource: "fb", phoneVerifiedAt: null }),
          user("c", { signupSource: "ref" }),
          user("d"),
        ],
        jobs: [job("j", { clientId: "a" })],
      },
      { from: FROM, to: TO },
    );
    expect(m.sources[0]).toEqual({ source: "fb", signups: 2, verified: 1, transacted: 1, completed: 0 });
    expect(m.sources.map((s) => s.source).sort()).toEqual(["(direct)", "fb", "ref"]);
  });

  it("weighs supply against demand per city", () => {
    const m = computeMetrics(
      {
        ...empty,
        users: [
          user("p1", { isProvider: true, categoryCount: 1, cityCode: "072217" }),
          user("p2", { isProvider: true, categoryCount: 1, cityCode: "072217", phoneVerifiedAt: null }),
          user("p3", { isProvider: true, categoryCount: 1, cityCode: "072217", status: "SUSPENDED" }),
        ],
        jobs: [job("j1", { cityCode: "072217" }), job("j2", { cityCode: "137404" })],
      },
      { from: FROM, to: TO },
    );
    const cebu = m.cities.find((c) => c.cityCode === "072217");
    expect(cebu).toEqual({ cityCode: "072217", openJobs: 1, readyProviders: 1, completed: 0 });
  });
});
