import { afterEach, describe, expect, it, vi } from "vitest";
import { devSmsEcho } from "../src/lib/otp";
import { smsSender } from "../src/lib/sms";
import { paymentProvider } from "../src/lib/payments";

// A production deployment that forgot SMS_PROVIDER or PAYMENTS_PROVIDER
// must refuse, not fall back to the fake adapters: echoed OTPs are account
// takeover, and instant fake top-ups are free money.
describe("fake rails fail closed in production", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("never echoes OTP codes in production without a gateway", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMS_PROVIDER", "");
    expect(devSmsEcho()).toBe(false);
    vi.stubEnv("SMS_PROVIDER", "Semaphore"); // misspelled is still not configured
    expect(devSmsEcho()).toBe(false);
  });

  it("refuses to send SMS in production without a gateway", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMS_PROVIDER", "");
    await expect(smsSender().send("+639170000000", "x")).rejects.toThrow(/SMS_PROVIDER/);
  });

  it("refuses fake cash-in in production without PayMongo", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENTS_PROVIDER", "");
    expect(() => paymentProvider()).toThrow(/Cash-in is not available/);
  });

  it("keeps the fake rails for local development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SMS_PROVIDER", "");
    vi.stubEnv("PAYMENTS_PROVIDER", "");
    expect(devSmsEcho()).toBe(true);
    expect(() => paymentProvider()).not.toThrow();
  });
});
