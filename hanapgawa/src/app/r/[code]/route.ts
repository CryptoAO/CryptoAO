import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  cleanRef,
  decodeAttribution,
  encodeAttribution,
  shouldOverwrite,
} from "@/lib/attribution";

/**
 * Personal share links: /r/NENA7K3Q. Short enough to print on a flyer or
 * read out loud. A provider's link opens their profile, where "Book
 * directly" is the first thing on the page; anyone else's opens the home
 * page. Either way the visit is credited to whoever shared it, and that
 * credit is copied onto the account if the visitor signs up.
 *
 * An unknown or malformed code still redirects home: a dead link on a
 * printed flyer should land somewhere useful, not on an error page.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const code = cleanRef((await ctx.params).code);
  const owner = code
    ? await db.user.findFirst({
        where: { referralCode: code, status: "ACTIVE" },
        select: { id: true, isProvider: true },
      })
    : null;

  const dest = owner?.isProvider ? `/providers/${owner.id}` : "/";
  const res = NextResponse.redirect(new URL(dest, req.nextUrl), 302);
  if (!owner || !code) return res;

  const existing = decodeAttribution(req.cookies.get(ATTRIBUTION_COOKIE)?.value);
  const incoming = { source: "referral", medium: "link", campaign: null, ref: code };
  if (shouldOverwrite(existing, incoming)) {
    res.cookies.set(ATTRIBUTION_COOKIE, encodeAttribution(incoming), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ATTRIBUTION_MAX_AGE,
    });
  }
  return res;
}
