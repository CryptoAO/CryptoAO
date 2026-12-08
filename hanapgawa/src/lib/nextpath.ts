// Where to send someone after they log in or sign up.
//
// A visitor who taps "Book Aling Nena directly" on a shared profile, or who
// fills in the whole job form before being asked for an account, came with
// an intent. Dropping them on a generic feed after sign-up throws that intent
// away at the exact moment they were most committed — so the auth pages
// carry a `next` path through and return them to it.
//
// `next` arrives from the URL, so it is attacker-controlled. Only same-site
// absolute paths are accepted; anything that could leave the origin
// ("//evil.ph", "/\evil.ph", "https://…", encoded variants) or land on an API
// route is refused and the caller's default is used instead. An open redirect
// on a login page is a phishing kit: "log in to HanapGawa" → attacker's page.

const BASE = "https://hanapgawa.invalid";

export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 512) return null;
  // Must be a path, not a scheme or protocol-relative URL. Backslashes are
  // normalised to "/" by browsers, so "/\evil" is "//evil".
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  // Control characters (incl. tab/newline, which browsers strip) can smuggle
  // a second slash past the check above.
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;
  if (url.pathname.startsWith("/api/") || url.pathname === "/api") return null;
  // Never bounce back into the auth pages themselves.
  if (["/login", "/register", "/forgot"].includes(url.pathname)) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Append `next` to an auth page link, if the target is worth returning to. */
export function withNext(authPath: "/login" | "/register", next: string | null | undefined): string {
  const safe = safeNextPath(next);
  return safe ? `${authPath}?next=${encodeURIComponent(safe)}` : authPath;
}
