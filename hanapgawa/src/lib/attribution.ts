// Where did this person come from?
//
// The pilot's whole growth plan is "Facebook groups, barangay events, and
// providers bringing their own suki" (docs/GROWTH.md). Without attribution
// the founder cannot tell which group, flyer or provider actually produced
// paying users, and every week's marketing decision is a guess.
//
// Deliberately first-party and minimal: no third-party pixel, no
// fingerprinting, no cross-site tracking. One short-lived cookie holds the
// campaign tags from the link someone arrived on; registration copies them
// onto the new account and nothing else reads them. Disclosed in /privacy.
//
// Dependency-free so middleware (edge) and route handlers can share it.

export const ATTRIBUTION_COOKIE = "hg_src";
export const ATTRIBUTION_MAX_AGE = 30 * 24 * 60 * 60; // seconds

export interface Attribution {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  /** A user's referral code, from a /r/CODE link or ?ref=CODE. */
  ref: string | null;
}

const TAG = /^[a-z0-9._-]{1,40}$/;
const REF = /^[A-Z0-9]{4,16}$/;

/** Lower-case campaign tag, or null if it is not a plain short token. */
export function cleanTag(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  return TAG.test(v) ? v : null;
}

export function cleanRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().toUpperCase();
  return REF.test(v) ? v : null;
}

/** Read campaign tags from a landing URL's query string. */
export function fromSearchParams(params: URLSearchParams): Attribution | null {
  const ref = cleanRef(params.get("ref"));
  const source = cleanTag(params.get("utm_source")) ?? (ref ? "referral" : null);
  if (!source && !ref) return null;
  return {
    source,
    medium: cleanTag(params.get("utm_medium")),
    campaign: cleanTag(params.get("utm_campaign")),
    ref,
  };
}

export function encodeAttribution(a: Attribution): string {
  return [a.source, a.medium, a.campaign, a.ref].map((v) => v ?? "").join("|");
}

/** Parse the cookie back, re-validating every field: cookies are user input. */
export function decodeAttribution(raw: string | null | undefined): Attribution | null {
  if (!raw || raw.length > 200) return null;
  const [s, m, c, r] = raw.split("|");
  const a: Attribution = { source: cleanTag(s), medium: cleanTag(m), campaign: cleanTag(c), ref: cleanRef(r) };
  return a.source || a.ref ? a : null;
}

/**
 * First touch wins for campaign tags — the group that introduced someone
 * gets the credit, not whichever link they clicked last. An explicit
 * personal referral is the exception: being sent by a named person is a
 * stronger signal than having once seen a post, so it overrides.
 */
export function shouldOverwrite(existing: Attribution | null, incoming: Attribution): boolean {
  if (!existing) return true;
  return incoming.ref != null && incoming.ref !== existing.ref;
}

// Crockford-style alphabet: no 0/O or 1/I/L, so a code read aloud or copied
// off a printed flyer survives the trip.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/**
 * A short, speakable referral code: up to 6 letters of the first name plus
 * 4 random characters ("NENA7K3Q"). `random` is injectable for tests.
 */
export function makeReferralCode(firstName: string, random: () => number = Math.random): string {
  const stem = firstName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .replace(/[OIL]/g, "")
    .slice(0, 6);
  let tail = "";
  for (let i = 0; i < 4; i++) tail += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return stem.length >= 2 ? `${stem}${tail}` : `HG${stem}${tail}`;
}
