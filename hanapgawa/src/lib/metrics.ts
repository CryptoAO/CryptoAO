// The numbers that decide whether the pilot lives (docs/BUSINESS-MODEL.md §5).
//
// Pure on purpose: the server loader (metrics.server.ts) fetches plain rows
// and this module turns them into KPIs, so every definition below is pinned
// by a unit test instead of living inside a SQL string nobody reads.
//
// Honesty rules:
// - A rate carries its numerator and denominator. "100% liquidity" on one
//   job is not a result, so anything under MIN_SAMPLE reports "na" rather
//   than a verdict.
// - Completion is measured on RESOLVED bookings only; a job still in
//   progress is neither a success nor a failure yet.
// - Liquidity only counts jobs old enough to have had their full 24 hours.

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_SAMPLE = 5;

export const TARGETS = {
  liquidity: 0.7, // share of public jobs with an offer within 24h
  completion: 0.85, // resolved bookings that completed
  disputeMax: 0.02, // disputes per completion
} as const;

export interface MetricUser {
  id: string;
  createdAt: Date;
  phoneVerifiedAt: Date | null;
  isProvider: boolean;
  status: string;
  cityCode: string;
  categoryCount: number;
  signupSource: string | null;
}

export interface MetricJob {
  id: string;
  clientId: string;
  createdAt: Date;
  status: string;
  visibility: string;
  cityCode: string;
  assignedProviderId: string | null;
  agreedPriceCents: number | null;
  completedAt: Date | null;
}

export interface MetricOffer {
  jobId: string;
  providerId: string;
  createdAt: Date;
}

/** ESCROW_HOLD ledger rows: the moment a job became booked. */
export interface MetricHold {
  jobId: string;
  createdAt: Date;
}

export interface MetricMoney {
  userId: string | null;
  type: string; // COMMISSION | ESCROW_RELEASE_PAYOUT | ESCROW_REFUND
  amountCents: number;
  createdAt: Date;
}

export interface MetricDispute {
  jobId: string;
  createdAt: Date;
}

export interface MetricsInput {
  users: MetricUser[];
  jobs: MetricJob[];
  offers: MetricOffer[];
  holds: MetricHold[];
  money: MetricMoney[];
  disputes: MetricDispute[];
}

export interface Rate {
  num: number;
  den: number;
  value: number | null;
}

export type Health = "good" | "warn" | "bad" | "na";

export interface FunnelStep {
  key: string;
  label: string;
  labelEn: string;
  count: number;
}

export function rate(num: number, den: number): Rate {
  return { num, den, value: den > 0 ? num / den : null };
}

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Verdict against a floor (higher is better). Warn band = 10 points under. */
export function atLeast(r: Rate, target: number): Health {
  if (r.value == null || r.den < MIN_SAMPLE) return "na";
  if (r.value >= target) return "good";
  return r.value >= target - 0.1 ? "warn" : "bad";
}

/** Verdict against a ceiling (lower is better). Warn band = up to 2.5x. */
export function atMost(r: Rate, ceiling: number): Health {
  if (r.value == null || r.den < MIN_SAMPLE) return "na";
  if (r.value <= ceiling) return "good";
  return r.value <= ceiling * 2.5 ? "warn" : "bad";
}

const inWindow = (d: Date | null | undefined, from: Date, to: Date) =>
  d != null && d.getTime() >= from.getTime() && d.getTime() < to.getTime();

export function computeMetrics(input: MetricsInput, opts: { from: Date; to: Date; weeks?: number }) {
  const { from, to } = opts;
  const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY_MS));
  const { users, jobs, offers, holds, money, disputes } = input;

  const firstOfferAt = new Map<string, number>();
  for (const o of offers) {
    const t = o.createdAt.getTime();
    const prev = firstOfferAt.get(o.jobId);
    if (prev == null || t < prev) firstOfferAt.set(o.jobId, t);
  }
  const holdAt = new Map<string, Date>();
  for (const h of holds) {
    const prev = holdAt.get(h.jobId);
    if (!prev || h.createdAt < prev) holdAt.set(h.jobId, h.createdAt);
  }
  const disputedJobs = new Set(disputes.map((d) => d.jobId));

  // ── Liquidity ─────────────────────────────────────────────────────────
  const liquidityCutoff = new Date(to.getTime() - DAY_MS);
  const eligible = jobs.filter(
    (j) => j.visibility === "PUBLIC" && j.createdAt >= from && j.createdAt <= liquidityCutoff,
  );
  const hoursToFirst: number[] = [];
  let offered24h = 0;
  for (const j of eligible) {
    const first = firstOfferAt.get(j.id);
    if (first == null) continue;
    const gap = first - j.createdAt.getTime();
    hoursToFirst.push(gap / 3_600_000);
    if (gap <= DAY_MS) offered24h++;
  }
  const liquidity = {
    offered24h: rate(offered24h, eligible.length),
    medianHoursToFirstOffer: median(hoursToFirst),
  };

  // ── Completion ────────────────────────────────────────────────────────
  const booked = jobs.filter((j) => inWindow(holdAt.get(j.id), from, to));
  let completed = 0;
  let cancelled = 0;
  let disputed = 0;
  let inFlight = 0;
  for (const j of booked) {
    if (disputedJobs.has(j.id)) disputed++;
    else if (j.status === "COMPLETED") completed++;
    else if (j.status === "CANCELLED") cancelled++;
    else inFlight++;
  }
  const resolved = booked.length - inFlight;
  const completion = {
    booked: booked.length,
    inFlight,
    completed: rate(completed, resolved),
    cancelled: rate(cancelled, resolved),
    disputed: rate(disputed, resolved),
  };

  // ── Disputes per completion ───────────────────────────────────────────
  const completedInWindow = jobs.filter((j) => j.status === "COMPLETED" && inWindow(j.completedAt, from, to));
  const disputesInWindow = disputes.filter((d) => inWindow(d.createdAt, from, to)).length;
  const disputeRate = rate(disputesInWindow, completedInWindow.length);

  // ── Repeat behaviour (suki) ───────────────────────────────────────────
  const completedByClient = new Map<string, number>();
  const completedAll = jobs
    .filter((j) => j.status === "COMPLETED" && j.completedAt != null && j.completedAt < to)
    .sort((a, b) => a.completedAt!.getTime() - b.completedAt!.getTime());
  const seenPairs = new Set<string>();
  let sukiJobs = 0;
  for (const j of completedAll) {
    completedByClient.set(j.clientId, (completedByClient.get(j.clientId) ?? 0) + 1);
    if (!j.assignedProviderId) continue;
    const pair = `${j.clientId}:${j.assignedProviderId}`;
    if (seenPairs.has(pair) && inWindow(j.completedAt, from, to)) sukiJobs++;
    seenPairs.add(pair);
  }
  const repeatClients = [...completedByClient.values()].filter((n) => n >= 2).length;
  const repeat = {
    clientsWith2Plus: rate(repeatClients, completedByClient.size),
    sukiShare: rate(sukiJobs, completedInWindow.length),
  };

  // ── Provider side ─────────────────────────────────────────────────────
  const activeProviders = new Set(completedInWindow.map((j) => j.assignedProviderId).filter(Boolean) as string[]);
  const payoutByProvider = new Map<string, number>();
  for (const m of money) {
    if (m.type !== "ESCROW_RELEASE_PAYOUT" || !m.userId || !inWindow(m.createdAt, from, to)) continue;
    payoutByProvider.set(m.userId, (payoutByProvider.get(m.userId) ?? 0) + m.amountCents);
  }
  const providers = {
    active: activeProviders.size,
    jobsPerActivePerWeek: activeProviders.size > 0 ? completedInWindow.length / activeProviders.size / (days / 7) : null,
    medianPayoutCents: median([...payoutByProvider.values()]),
  };

  // ── Money ─────────────────────────────────────────────────────────────
  const gmvCents = completedInWindow.reduce((s, j) => s + (j.agreedPriceCents ?? 0), 0);
  const sumType = (type: string, userIsNull?: boolean) =>
    money
      .filter((m) => m.type === type && inWindow(m.createdAt, from, to) && (userIsNull == null || (m.userId == null) === userIsNull))
      .reduce((s, m) => s + m.amountCents, 0);
  const commissionCents = sumType("COMMISSION", true);
  const moneyOut = {
    gmvCents,
    commissionCents,
    refundsCents: sumType("ESCROW_REFUND"),
    takeRate: rate(commissionCents, gmvCents),
  };

  // ── Activation funnels (cohort = signed up in the window) ─────────────
  const cohort = users.filter((u) => inWindow(u.createdAt, from, to));
  const postedBy = new Set(jobs.map((j) => j.clientId));
  const bookedClients = new Set(jobs.filter((j) => holdAt.has(j.id)).map((j) => j.clientId));
  const completedClients = new Set(completedAll.map((j) => j.clientId));
  const offeredBy = new Set(offers.map((o) => o.providerId));
  const completedProviders = new Set(completedAll.map((j) => j.assignedProviderId).filter(Boolean) as string[]);

  const clientCohort = cohort.filter((u) => !u.isProvider);
  const providerCohort = cohort.filter((u) => u.isProvider);
  const count = (xs: MetricUser[], pred: (u: MetricUser) => boolean) => xs.filter(pred).length;
  const funnel = {
    clients: [
      { key: "signup", label: "Nag-sign up", labelEn: "Signed up", count: clientCohort.length },
      { key: "verified", label: "Na-verify ang number", labelEn: "Verified number", count: count(clientCohort, (u) => u.phoneVerifiedAt != null) },
      { key: "posted", label: "Nag-post ng trabaho", labelEn: "Posted a job", count: count(clientCohort, (u) => postedBy.has(u.id)) },
      { key: "booked", label: "Nag-book (escrow)", labelEn: "Booked (escrow)", count: count(clientCohort, (u) => bookedClients.has(u.id)) },
      { key: "completed", label: "May natapos na trabaho", labelEn: "Had a job completed", count: count(clientCohort, (u) => completedClients.has(u.id)) },
    ] satisfies FunnelStep[],
    providers: [
      { key: "signup", label: "Nag-sign up", labelEn: "Signed up", count: providerCohort.length },
      { key: "verified", label: "Na-verify ang number", labelEn: "Verified number", count: count(providerCohort, (u) => u.phoneVerifiedAt != null) },
      { key: "listed", label: "May serbisyong nakalista", labelEn: "Listed a service", count: count(providerCohort, (u) => u.categoryCount > 0) },
      { key: "offered", label: "Nag-offer o tumanggap", labelEn: "Made an offer", count: count(providerCohort, (u) => offeredBy.has(u.id)) },
      { key: "completed", label: "May natapos na trabaho", labelEn: "Completed a job", count: count(providerCohort, (u) => completedProviders.has(u.id)) },
    ] satisfies FunnelStep[],
  };

  // ── Where people came from ────────────────────────────────────────────
  const bySource = new Map<string, { source: string; signups: number; verified: number; transacted: number; completed: number }>();
  for (const u of cohort) {
    const key = u.signupSource ?? "(direct)";
    const row = bySource.get(key) ?? { source: key, signups: 0, verified: 0, transacted: 0, completed: 0 };
    row.signups++;
    if (u.phoneVerifiedAt) row.verified++;
    if (postedBy.has(u.id) || offeredBy.has(u.id)) row.transacted++;
    if (completedClients.has(u.id) || completedProviders.has(u.id)) row.completed++;
    bySource.set(key, row);
  }
  const sources = [...bySource.values()].sort((a, b) => b.signups - a.signups);

  // ── Supply vs demand per city (the pilot-city question) ───────────────
  const cityRows = new Map<string, { cityCode: string; openJobs: number; readyProviders: number; completed: number }>();
  const city = (code: string) => {
    let r = cityRows.get(code);
    if (!r) cityRows.set(code, (r = { cityCode: code, openJobs: 0, readyProviders: 0, completed: 0 }));
    return r;
  };
  for (const j of jobs) {
    if (j.status === "OPEN" && j.visibility === "PUBLIC") city(j.cityCode).openJobs++;
  }
  for (const j of completedInWindow) city(j.cityCode).completed++;
  for (const u of users) {
    if (u.isProvider && u.status === "ACTIVE" && u.phoneVerifiedAt && u.categoryCount > 0) city(u.cityCode).readyProviders++;
  }
  const cities = [...cityRows.values()].sort(
    (a, b) => b.completed - a.completed || b.openJobs + b.readyProviders - (a.openJobs + a.readyProviders),
  );

  // ── Weekly trend (rolling 7-day buckets ending at `to`) ───────────────
  const weeks = opts.weeks ?? 8;
  const weekly = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const wEnd = new Date(to.getTime() - i * 7 * DAY_MS);
    const wStart = new Date(wEnd.getTime() - 7 * DAY_MS);
    const done = jobs.filter((j) => j.status === "COMPLETED" && inWindow(j.completedAt, wStart, wEnd));
    weekly.push({
      weekStart: wStart.toISOString().slice(0, 10),
      signups: users.filter((u) => inWindow(u.createdAt, wStart, wEnd)).length,
      jobsPosted: jobs.filter((j) => inWindow(j.createdAt, wStart, wEnd)).length,
      bookings: holds.filter((h) => inWindow(h.createdAt, wStart, wEnd)).length,
      completions: done.length,
      gmvCents: done.reduce((s, j) => s + (j.agreedPriceCents ?? 0), 0),
    });
  }

  const health = {
    liquidity: atLeast(liquidity.offered24h, TARGETS.liquidity),
    completion: atLeast(completion.completed, TARGETS.completion),
    disputes: atMost(disputeRate, TARGETS.disputeMax),
  };

  return {
    window: { from: from.toISOString(), to: to.toISOString(), days },
    health,
    liquidity,
    completion,
    disputeRate,
    repeat,
    providers,
    money: moneyOut,
    funnel,
    sources,
    cities,
    weekly,
  };
}

export type Metrics = ReturnType<typeof computeMetrics>;
