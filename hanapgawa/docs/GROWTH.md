# Growth Playbook — the one-city pilot

The PRD sets the destination (§5: 500+ verified providers, >70% of jobs offered within 24h, >85% booked→completed, <2% disputes, repeat >30%, ₱1M+ monthly GMV by month 6). RESEARCH.md and BUSINESS-MODEL.md set the strategy (one city, 3–4 wedge categories, supply first, Facebook + TikTok, concierge test before any spend). This document is the part in between: **what to do each week, how to know if it worked, and what the product already does to help.**

One rule above all the others: **never buy demand into a market that cannot serve it.** Every dead PH services app (Gawin, GoLife, Kaodim's provincial launches) spent on clients before a client's first post reliably got an answer. A client whose first job gets no offer does not come back, and they tell people.

---

## 1. The weekly scoreboard

**Admin → Growth** (`/admin`, Growth tab) computes every number below straight from the database: no third-party analytics, nothing to configure. Each rate shows its sample size and says "kulang pa ang data" (not enough data) instead of grading anything under five events.

| Metric | Target | What it tells you | If it is red |
|---|---|---|---|
| **Liquidity**: public jobs with ≥1 offer within 24h | ≥ 70% | Whether a client's first post gets answered | **Stop all demand marketing.** Recruit supply in the categories/cities with unanswered jobs (see the City table) |
| Median hours to first offer | falling | Speed is the experience | Check `notifyNewJobs` opt-outs; run a provider re-activation post |
| **Completion**: resolved bookings that completed | ≥ 85% | Whether matches survive contact with reality | Read every cancelled job's chat; it is usually scheduling or price |
| **Disputes per completion** | ≤ 2% | Quality and trust | Pause the category with the most disputes; call both sides (OPERATIONS.md) |
| **Suki share**: completions by a pair that worked together before | rising | Whether people stay on-platform after meeting | If flat while completions grow, leakage: see BUSINESS-MODEL §5 item 3 |
| Repeat clients (≥2 completed jobs) | ≥ 30% by month 6 | Demand frequency, **the kill risk** (RESEARCH.md) | Interview five one-time clients this week. Why not twice? |
| Active providers, jobs per active provider per week, median payout | rising | Supply retention follows earnings, full stop | Too few jobs per provider means you over-recruited: slow supply intake, push demand |
| Take-rate realization: commission ÷ GMV | near 12% | Refunds, splits and suki discounts eroding revenue | Expected to drift toward 10% as suki share grows. That is the strategy working, not a leak |
| **Activation funnels** (clients and providers, by signup cohort) | — | Where new people stall | Fix the biggest drop first; the provider readiness checklist covers the supply side |
| **Signups by source** | — | Which group, flyer or provider brought people who *transacted* | Double down on sources with high transacted/completed ratios, not high signups |
| **City table**: open jobs vs ready providers | balanced | The pilot-city question in one glance | Open jobs ≫ ready providers: recruit. The reverse: push demand |

### The 30-minute weekly review (same day, same time, every week)

1. Read the four health chips first: liquidity, completion, disputes. Anything red decides the week's priority. Nothing else is discussed until it has an owner.
2. Read the funnel. Name the single biggest drop-off and one change to try.
3. Read sources. Which channel produced people who *completed* a job? Move next week's effort there.
4. Pick at most two experiments from §6 and write down the metric and the kill threshold **before** starting.
5. Log decisions in a dated list at the bottom of this file. A growth plan with no decision log repeats its mistakes.

---

## 2. The sequence

| Stage | When | Goal | Gate to the next stage |
|---|---|---|---|
| **0. Concierge test** | Weeks −4 to 0 | Prove masa households pay a booking fee over free Facebook (RESEARCH.md §6 step 0). Manual matching through a Facebook page in 1–2 barangays, real ₱20–50 fee | Paid conversion and 30-day repeat good enough to continue. **If not, stop here**: the cheapest possible failure |
| **1. Supply seeding** | Weeks 1–6 | 200–500 verified providers in the wedge categories (labada, linis-bahay, padala/errands, aircon cleaning) in **one** city | Every wedge category has ≥ 15 ready providers in the City table |
| **2. Demand, carefully** | Weeks 4–12 | First 500 clients, mostly through providers' own suki (loop A) and job shares (loop B) | Liquidity ≥ 70% for 3 consecutive weeks |
| **3. Turn up the volume** | Month 3+ | TikTok and Facebook pushes, barangay partnerships for demand | Completion ≥ 85%, disputes ≤ 2% |
| **4. Second city** | Month 6+ | Repeat the playbook | PRD §5 met in city 1 |

Stages overlap on purpose: demand starts as soon as a category has enough supply, not when all of them do.

---

## 3. Loops the product already runs

### Loop A — "Dalhin ang suki mo" (providers bring their own clients)

The strongest loop for this market. Aling Nena already has twelve households she washes for, arranged by text and paid in cash. Each of them is a client we never had to acquire.

**Why she does it** (every reason is already built):
- **Guaranteed payment.** Escrow is held before she starts; no more "bukas na lang ang bayad."
- **Patunay ng Kita.** Every job paid through the app goes on a verifiable income record she can show a bank, lender or landlord. Cash jobs never will.
- **The fee falls the longer they stay together.** 2 points off after 3 jobs together, 4 points off after 10 (12% → 10% → 8% at the default rate), per pair (suki economics).

**Where it lives:** `/me` → Provider tab → *Ibahagi ang profile mo*. She gets a short personal link (`/r/NENA7K3Q`), a copy button, share buttons for Messenger, Facebook, Viber and SMS, and a ready-written message. The link opens her profile with **Book directly** front and centre. A client who signs up from it lands back on her booking form, and the signup is credited to her (*X ang nag-sign up gamit ang link mo*).

**What to measure:** signups with source `referral`, and how many of them complete a job. The Sources table shows both.

### Loop B — Jobs shared into Facebook groups

A client whose job has few offers can share it into a group from the job page. The link unfurls as a real preview card (title, price, city, "protektado ng escrow"), so providers who see it land on a real job, not an app-store pitch. Share links are tagged `utm_source=share&utm_medium=job`, so the Sources table shows whether shared jobs recruit providers.

### Loop C — Safety as the story people retell

MOAT.md thesis 4. No incumbent leads with worker safety. SOS, trusted contacts, check-ins and evidence photos are the brand: *ang app na may kasamang bantay.* This loop runs on content (§4), not code.

---

## 4. Channel playbook

**Tag every link you post** (§5). An untagged post is a post you cannot learn from.

### Facebook groups

The two kinds that matter: **worker groups** (labandera/kasambahay/raket hiring groups, often thousands of members) for supply, and **barangay or subdivision community groups** for demand. Ask the admin first, follow the group's rules, post at most weekly per group. Spam gets the page banned and the brand remembered for the wrong reason.

Supply post (worker groups):

> **Labandera, tagalinis, taga-aircon — may bagong paraan para siguradong bayad ka.**
> Sa HanapGawa, naka-hold na ang bayad bago ka pa magsimula. Tapos ang trabaho, pasok agad sa wallet mo. Walang "bukas na lang."
> ✔ Libre mag-sign up ✔ Ikaw ang magse-set ng presyo mo ✔ Bawat trabaho, pumapasok sa record ng kita mo na pwede mong ipakita sa bangko
> Mag-sign up: [link tagged utm_source=fb&utm_medium=group&utm_campaign=qc-supply-wk1]

Demand post (community groups):

> **Kailangan ng labandera o tagalinis na mapagkakatiwalaan?**
> Verified ang ID ng mga provider sa HanapGawa, at hindi mo ibibigay ang bayad hangga't hindi tapos ang trabaho. May reviews, may resibo, may tutulong kung may problema.
> Mag-post ng kailangan mo, libre: [link tagged utm_source=fb&utm_medium=group&utm_campaign=qc-demand-wk1]

### Barangay and PESO onboarding days

Clearances are free for first-time jobseekers (RA 11261), which makes a "Libreng NBI day" the cheapest supply event available. Bring: a printed QR code per event (tagged `utm_source=barangay&utm_campaign=<barangay>-<date>`), two helpers to walk people through sign-up on their own phones, and the readiness checklist as the script: verify number → pick services → set rates. Expect *assisted* sign-ups (a kapatid typing for a parent); note how many, because LAUNCH.md flags an assisted-onboarding flow as a likely need.

### TikTok (organic)

Five content pillars, filmed on a phone, in Taglish, under 45 seconds:
1. **Scam stories avoided**: "Nagbayad ako sa FB, hindi sumipot." Then show escrow.
2. **Patunay ng Kita**: a provider showing her verifiable income statement, and what she used it for. Only claim a lender accepted it once one actually has.
3. **Magkano?** "Magkano ang labada per kilo sa QC?", answered from the price guidance data.
4. **A day with a provider**: the work, the check-in, the payout landing.
5. **Safety in 10 seconds**: the SOS button, trusted contacts.

### Viber and SMS

Personal sharing only: a provider sending their link to their own suki, or a client to a friend. **Never** bulk-message numbers collected elsewhere (see §7).

---

## 5. Link tagging convention

Every outbound link carries `utm_source`, and ideally `utm_medium` and `utm_campaign`. Lower-case, letters/numbers/`-`/`_`/`.` only, at most 40 characters (anything else is silently dropped). The first tagged link a person arrives on gets the credit, except a personal referral link, which always wins.

| `utm_source` | Use for | Example `utm_campaign` |
|---|---|---|
| `fb` | Facebook posts (`utm_medium=group` or `page`) | `qc-labada-wk3` |
| `tiktok` | TikTok bio link / video | `safety-sos-01` |
| `barangay` | QR flyers at onboarding days | `bgy-holyspirit-2027-01-18` |
| `flyer` | Printed material left at sari-sari stores, laundry shops | `tindahan-batch1` |
| `viber` | Community chats where you are a member | `hoa-greenmeadows` |
| `share` | Set automatically by in-app share buttons | — |
| `referral` | Set automatically by `/r/CODE` personal links | — |

Campaign naming: `<city>-<category or audience>-<week or date>`. Consistency matters more than the scheme. Pick one and keep it.

---

## 6. Experiment backlog

Write the threshold down before starting; stop when it is hit or missed. One or two at a time. The pilot is too small to read more.

| # | Hypothesis | Metric | Continue if | Kill if | Cost |
|---|---|---|---|---|---|
| E1 | Providers who share their link in week 1 bring ≥ 2 paying clients each | Referral signups → completed, per sharing provider | ≥ 2 within 30 days | < 0.5 | ₱0 |
| E2 | A "Libreng NBI day" yields more *ready* providers per hour than FB posting | Ready providers per event-hour vs per FB hour | ≥ 2× FB | ≤ FB | Venue + helpers |
| E3 | Clients who share their job get their first offer faster | Median hours to first offer, shared vs not | 30% faster | No difference | ₱0 |
| E4 | Same-day payout (once live rails exist) raises provider week-4 retention | Providers active in week 4 | +15 points | No change | Payout fees |
| E5 | Showing the price guide on the post form reduces cancellations from price disputes | Cancelled-after-booking share | −25% | No change | ₱0 (already built) |
| E6 | A ₱20 first-booking fee waiver lifts first bookings without hurting repeat | First-booking rate; 30-day repeat | +20% first, repeat flat | Repeat falls | ₱20 per first booking |
| E7 | Aircon cleaning has higher ticket and repeat than labada in the pilot city | GMV per client per month by category | Clear winner by month 2 | — | ₱0 |
| E8 | OFW-for-family bookings (MOAT thesis 2) convert at higher ticket | Bookings where payer and service city differ | ≥ 10 paid in a month | < 3 | OFW community posts |

---

## 7. Guardrails (growth that does not cost the brand)

- **No harvested numbers.** Never scrape Facebook groups for phone numbers or bulk-SMS people who did not opt in. It breaks RA 10173 and the platforms' terms, and a labandera who gets spam from us tells her whole group.
- **No fake supply or demand.** No seeded fake jobs or providers in production. The demo build is the only place for sample data.
- **Attribution stays first-party.** One cookie, disclosed in `/privacy`, read only at sign-up. No pixels without a founder decision and a privacy-notice update.
- **Promises match the product.** "Same-day payout" only once live payout rails exist (LAUNCH.md). "Insured" never. The Protection Pledge is not insurance (BUSINESS-MODEL §2).

---

## 8. Deliberately not built (founder decisions)

| Item | Why it waits |
|---|---|
| **Cash or credit referral rewards** (₱X per friend) | Costs real money, and promo credit is stored value: it lands on the same BSP e-money question as the wallet (LAUNCH.md R2). Decide with counsel. The attribution data from Loop A will show whether rewards are even needed |
| **Paid ads** (Meta, TikTok) | Only after liquidity holds ≥ 70% for 3 weeks (§2 stage 3). Before that, ads buy disappointed clients |
| **Programmatic SEO pages** ("labandera sa [every city]") | With near-zero inventory they would be thin pages Google penalises and users bounce from. Revisit when a city has real listings and price data per category |
| **Third-party analytics** (GA, Meta pixel) | The Growth tab answers the pilot's questions without sending user data to anyone. Add only with a privacy-notice update and a reason the tab cannot answer |
| **Influencer spend** | Same as paid ads: after liquidity |

---

## Decision log

| Date | Decision | Why | Owner |
|---|---|---|---|
| | | | |
