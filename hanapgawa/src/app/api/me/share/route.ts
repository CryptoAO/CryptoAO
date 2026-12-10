import { Prisma } from "@prisma/client";
import { api, ok, requireVerifiedUser } from "@/lib/api";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/baseurl";
import { makeReferralCode } from "@/lib/attribution";

/**
 * The signed-in user's personal share link, created on first use. GET is
 * safe to repeat: the code is generated once and then only read back.
 * Verified users only, so a link always leads to a reachable account.
 */
export const GET = api(async () => {
  const user = await requireVerifiedUser();

  let code = user.referralCode;
  for (let attempt = 0; !code && attempt < 5; attempt++) {
    const candidate = makeReferralCode(user.firstName);
    try {
      // updateMany with referralCode: null makes a concurrent first request
      // harmless: only one writer wins, and the loser re-reads below.
      await db.user.updateMany({ where: { id: user.id, referralCode: null }, data: { referralCode: candidate } });
      code = (await db.user.findUnique({ where: { id: user.id }, select: { referralCode: true } }))?.referralCode ?? null;
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  if (!code) throw new Error("Could not allocate a referral code");

  const [signups, completed, services] = await Promise.all([
    db.user.count({ where: { referredById: user.id } }),
    db.user.count({ where: { referredById: user.id, jobsPosted: { some: { status: "COMPLETED" } } } }),
    db.providerCategory.findMany({
      where: { providerId: user.id },
      select: { category: { select: { nameTl: true } } },
      take: 3,
    }),
  ]);

  return ok({
    code,
    url: `${baseUrl()}/r/${code}`,
    isProvider: user.isProvider,
    services: services.map((s) => s.category.nameTl.toLowerCase()),
    referrals: { signups, completed },
  });
});
