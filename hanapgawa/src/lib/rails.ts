// Fake rails — the dev SMS adapter that prints codes, and the dev payments
// adapter that credits wallets without money moving — exist so a laptop or
// the demo build can run every flow. In a real production deployment they
// are an account-takeover and free-money machine: a missing or misspelled
// SMS_PROVIDER would echo every OTP (reset codes included) in API
// responses, and a missing PAYMENTS_PROVIDER would let anyone top up a
// wallet for free and pay providers real money with it.
//
// So they are allowed only outside production or in the demo build, and a
// production deployment without real rails fails closed instead of open.

import { DEMO_MODE } from "./demo";

export function fakeRailsAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || DEMO_MODE;
}
