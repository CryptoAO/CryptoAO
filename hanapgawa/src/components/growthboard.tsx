"use client";

import { useEffect, useState } from "react";
import { fetchJson, pesos } from "@/lib/client";
import { Card, ErrorNote, Spinner } from "@/components/ui";
import { getCity } from "@/lib/psgc";
import { useT } from "@/lib/i18n";
import type { FunnelStep, Health, Metrics, Rate } from "@/lib/metrics";
import { TARGETS } from "@/lib/metrics";

const WINDOWS = [7, 30, 90] as const;

const pct = (r: Rate | number | null, digits = 0) => {
  const v = typeof r === "number" || r == null ? r : r.value;
  return v == null ? "—" : `${(v * 100).toFixed(digits)}%`;
};

const HEALTH_STYLE: Record<Health, { ring: string; pill: string }> = {
  good: { ring: "border-emerald-300", pill: "bg-emerald-100 text-emerald-800" },
  warn: { ring: "border-amber-300", pill: "bg-amber-100 text-amber-900" },
  bad: { ring: "border-red-300", pill: "bg-red-100 text-red-800" },
  na: { ring: "border-stone-200", pill: "bg-stone-100 text-stone-600" },
};

export function GrowthBoard() {
  const t = useT();
  const [days, setDays] = useState<(typeof WINDOWS)[number]>(30);
  const [m, setM] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    setM(null);
    fetchJson<{ metrics: Metrics }>(`/api/admin/metrics?days=${days}`)
      .then((d) => { if (!stale) setM(d.metrics); })
      .catch((e) => { if (!stale) setError((e as Error).message); });
    return () => { stale = true; };
  }, [days]);

  const healthLabel: Record<Health, string> = {
    good: t("Pasok sa target", "On target"),
    warn: t("Malapit na", "Close"),
    bad: t("Kulang", "Off target"),
    na: t("Kulang pa ang data", "Not enough data"),
  };

  if (error) return <ErrorNote message={error} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">
          {t(
            "Mula mismo sa database — walang third-party analytics. Basahin linggo-linggo (docs/GROWTH.md).",
            "Straight from the database — no third-party analytics. Read it weekly (docs/GROWTH.md).",
          )}
        </p>
        <div role="group" aria-label={t("Saklaw ng araw", "Window")} className="flex gap-1 rounded-xl bg-stone-100 p-1">
          {WINDOWS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${days === d ? "bg-white text-brand-800 shadow-sm" : "text-gray-500"}`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {!m ? (
        <Spinner />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <HealthCard
              title={t("Liquidity", "Liquidity")}
              hint={t("May offer sa loob ng 24 oras", "Offered within 24 hours")}
              value={pct(m.liquidity.offered24h)}
              basis={`${m.liquidity.offered24h.num}/${m.liquidity.offered24h.den} ${t("trabaho", "jobs")}`}
              target={`≥ ${pct(TARGETS.liquidity)}`}
              health={m.health.liquidity}
              label={healthLabel[m.health.liquidity]}
            />
            <HealthCard
              title={t("Natapos", "Completion")}
              hint={t("Sa mga booking na tapos na ang kinalabasan", "Of bookings that have resolved")}
              value={pct(m.completion.completed)}
              basis={`${m.completion.completed.num}/${m.completion.completed.den} · ${m.completion.inFlight} ${t("ongoing pa", "in progress")}`}
              target={`≥ ${pct(TARGETS.completion)}`}
              health={m.health.completion}
              label={healthLabel[m.health.completion]}
            />
            <HealthCard
              title={t("Disputes", "Disputes")}
              hint={t("Bawat natapos na trabaho", "Per completed job")}
              value={pct(m.disputeRate, 1)}
              basis={`${m.disputeRate.num}/${m.disputeRate.den}`}
              target={`≤ ${pct(TARGETS.disputeMax)}`}
              health={m.health.disputes}
              label={healthLabel[m.health.disputes]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label={t("Median oras bago ang unang offer", "Median hours to first offer")} value={m.liquidity.medianHoursToFirstOffer == null ? "—" : m.liquidity.medianHoursToFirstOffer.toFixed(1)} />
            <Stat label={t("Suki share ng natapos", "Suki share of completions")} value={pct(m.repeat.sukiShare)} sub={`${m.repeat.sukiShare.num}/${m.repeat.sukiShare.den}`} />
            <Stat label={t("Clients na umulit (2+)", "Repeat clients (2+)")} value={pct(m.repeat.clientsWith2Plus)} sub={`${m.repeat.clientsWith2Plus.num}/${m.repeat.clientsWith2Plus.den}`} />
            <Stat label={t("Aktibong providers", "Active providers")} value={String(m.providers.active)} />
            <Stat label={t("Trabaho / provider / linggo", "Jobs / provider / week")} value={m.providers.jobsPerActivePerWeek == null ? "—" : m.providers.jobsPerActivePerWeek.toFixed(1)} />
            <Stat label={t("Median kita ng provider", "Median provider payout")} value={m.providers.medianPayoutCents == null ? "—" : pesos(m.providers.medianPayoutCents)} />
            <Stat label="GMV" value={pesos(m.money.gmvCents)} sub={`${t("Refunds", "Refunds")} ${pesos(m.money.refundsCents)}`} />
            <Stat label={t("Kita ng platform", "Platform revenue")} value={pesos(m.money.commissionCents)} sub={`${t("take rate", "take rate")} ${pct(m.money.takeRate, 1)}`} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Funnel title={t("Funnel ng clients", "Client funnel")} steps={m.funnel.clients} />
            <Funnel title={t("Funnel ng providers", "Provider funnel")} steps={m.funnel.providers} />
          </div>

          <Card>
            <h3 className="text-sm font-bold">{t("Saan galing ang mga nag-sign up", "Where signups came from")}</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              {t("Tingnan ang 'natapos', hindi lang ang dami ng nag-sign up.", "Judge a source by completions, not signups.")}
            </p>
            {m.sources.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">{t("Wala pang nag-sign up sa panahong ito.", "No signups in this window.")}</p>
            ) : (
              <Table
                head={[t("Source", "Source"), t("Sign-ups", "Signups"), t("Verified", "Verified"), t("Nag-transact", "Transacted"), t("Natapos", "Completed")]}
                rows={m.sources.map((s) => [
                  s.source,
                  s.signups,
                  s.verified,
                  s.transacted,
                  `${s.completed} (${pct(s.signups ? s.completed / s.signups : null)})`,
                ])}
              />
            )}
          </Card>

          <Card>
            <h3 className="text-sm font-bold">{t("Supply at demand bawat lungsod", "Supply and demand by city")}</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              {t(
                "Ready = verified na number at may nakalistang serbisyo. Maraming bukas na trabaho pero kaunti ang ready? Mag-recruit muna bago mag-market.",
                "Ready = verified number and a listed service. Many open jobs but few ready providers? Recruit before marketing.",
              )}
            </p>
            {m.cities.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">—</p>
            ) : (
              <Table
                head={[t("Lungsod", "City"), t("Bukas na trabaho", "Open jobs"), t("Ready na providers", "Ready providers"), t("Natapos", "Completed")]}
                rows={m.cities.slice(0, 15).map((c) => [getCity(c.cityCode)?.name ?? c.cityCode, c.openJobs, c.readyProviders, c.completed])}
              />
            )}
          </Card>

          <Card>
            <h3 className="text-sm font-bold">{t("Linggo-linggo (huling 8)", "Week by week (last 8)")}</h3>
            <Table
              head={[t("Linggo mula", "Week of"), t("Sign-ups", "Signups"), t("Na-post", "Posted"), t("Na-book", "Booked"), t("Natapos", "Completed"), "GMV"]}
              rows={m.weekly.map((w) => [w.weekStart, w.signups, w.jobsPosted, w.bookings, w.completions, pesos(w.gmvCents)])}
            />
          </Card>
        </>
      )}
    </div>
  );
}

function HealthCard(p: { title: string; hint: string; value: string; basis: string; target: string; health: Health; label: string }) {
  const s = HEALTH_STYLE[p.health];
  return (
    <Card className={`border-2 ${s.ring}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">{p.title}</h3>
          <p className="text-xs text-gray-500">{p.hint}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${s.pill}`}>{p.label}</span>
      </div>
      <div className="mt-2 text-3xl font-bold tabular-nums text-gray-900">{p.value}</div>
      <div className="mt-1 flex justify-between text-xs tabular-nums text-gray-500">
        <span>{p.basis}</span>
        <span>target {p.target}</span>
      </div>
    </Card>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-3">
      <div className="text-lg font-bold tabular-nums text-brand-800">{value}</div>
      <div className="text-[11px] leading-tight text-gray-600">{label}</div>
      {sub && <div className="mt-0.5 text-[11px] tabular-nums text-gray-400">{sub}</div>}
    </Card>
  );
}

function Funnel({ title, steps }: { title: string; steps: FunnelStep[] }) {
  const t = useT();
  const top = steps[0]?.count ?? 0;
  return (
    <Card>
      <h3 className="text-sm font-bold">{title}</h3>
      <p className="text-xs text-gray-500">{t("Mga nag-sign up sa panahong ito", "People who signed up in this window")}</p>
      <ol className="mt-3 space-y-2">
        {steps.map((s, i) => {
          const prev = i === 0 ? null : steps[i - 1].count;
          const width = top > 0 ? Math.max(2, Math.round((s.count / top) * 100)) : 0;
          return (
            <li key={s.key}>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-gray-700">{t(s.label, s.labelEn)}</span>
                <span className="tabular-nums text-gray-500">
                  {s.count}
                  {prev != null && prev > 0 && ` · ${Math.round((s.count / prev) * 100)}%`}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-stone-100">
                <div className="h-2 rounded-full bg-brand-600" style={{ width: `${width}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-sm tabular-nums">
        <thead>
          <tr className="border-b border-stone-200 text-left text-xs text-gray-500">
            {head.map((h) => <th key={h} className="py-1.5 pr-3 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-stone-100">
              {r.map((c, j) => <td key={j} className={`py-1.5 pr-3 ${j === 0 ? "font-semibold" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
