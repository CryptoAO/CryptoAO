import bcrypt from "bcryptjs";
import { api, ok, ApiError, parseBody, clientIp, audit } from "@/lib/api";
import { db } from "@/lib/db";
import { registerVerifySchema } from "@/lib/validation";
import { normalizePhPhone } from "@/lib/sms";
import { rateLimitAsync, LIMITS } from "@/lib/ratelimit";
import { verifyOtp } from "@/lib/otp";
import { setSessionCookie } from "@/lib/session";
import { selfUser } from "@/lib/serialize";

export const POST = api(async (req) => {
  const ip = clientIp(req);
  const body = await parseBody(req, registerVerifySchema);
  const phone = normalizePhPhone(body.phone);
  if (!phone) throw new ApiError(400, "Invalid phone number");
  if (!(await rateLimitAsync(`otpv:${phone}:${ip}`, LIMITS.otpVerify.max, LIMITS.otpVerify.windowMs))) {
    throw new ApiError(429, "Too many attempts — request a new code");
  }

  // Checked before the code is spent, so a request missing the password
  // does not burn the code the person is about to type again.
  const pending = await db.user.findUnique({ where: { phone }, select: { phoneVerifiedAt: true } });
  if (pending && pending.phoneVerifiedAt == null && !body.password) {
    throw new ApiError(400, "Ulitin ang sign-up para ma-verify ang number mo");
  }

  await verifyOtp(phone, "REGISTER", body.code);

  const user = await db.user.findUnique({ where: { phone } });
  if (!user) throw new ApiError(404, "Account not found");

  // Until this moment the account proves nothing: anyone could have
  // registered this number first and chosen its password. The SMS code is
  // the first proof of who owns the phone, so the first verification sets
  // the password from the person holding the code and revokes every
  // session issued before it. Otherwise a squatter who pre-registered your
  // number would keep a working password after you verify.
  const firstVerification = user.phoneVerifiedAt == null;
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      phoneVerifiedAt: user.phoneVerifiedAt ?? new Date(),
      kycLevel: Math.max(user.kycLevel, 1),
      ...(firstVerification && body.password
        ? { passwordHash: await bcrypt.hash(body.password, 12), tokenVersion: { increment: 1 } }
        : {}),
    },
  });

  await setSessionCookie(updated.id, updated.tokenVersion);
  await audit("user.verify_phone", { actorId: updated.id, ip });
  return ok({ user: selfUser(updated) });
});
