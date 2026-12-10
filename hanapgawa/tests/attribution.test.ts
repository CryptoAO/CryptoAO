import { describe, expect, it } from "vitest";
import {
  cleanRef,
  cleanTag,
  decodeAttribution,
  encodeAttribution,
  fromSearchParams,
  makeReferralCode,
  shouldOverwrite,
} from "../src/lib/attribution";

describe("campaign tags", () => {
  it("accepts short plain tokens and lower-cases them", () => {
    expect(cleanTag("FB")).toBe("fb");
    expect(cleanTag("qc-labada_wk1")).toBe("qc-labada_wk1");
  });

  it("rejects anything that is not a plain token", () => {
    expect(cleanTag("<script>")).toBeNull();
    expect(cleanTag("a b")).toBeNull();
    expect(cleanTag("x".repeat(41))).toBeNull();
    expect(cleanTag("")).toBeNull();
    expect(cleanRef("nena|7k")).toBeNull();
  });

  it("reads utm tags and referral codes from a landing URL", () => {
    expect(fromSearchParams(new URLSearchParams("utm_source=fb&utm_medium=group&utm_campaign=QC-WK1"))).toEqual({
      source: "fb",
      medium: "group",
      campaign: "qc-wk1",
      ref: null,
    });
    expect(fromSearchParams(new URLSearchParams("ref=nena7k3q"))).toEqual({
      source: "referral",
      medium: null,
      campaign: null,
      ref: "NENA7K3Q",
    });
    expect(fromSearchParams(new URLSearchParams("category=abc"))).toBeNull();
  });

  it("round-trips through the cookie and re-validates on the way back", () => {
    const a = { source: "fb", medium: "group", campaign: null, ref: "NENA7K3Q" };
    expect(decodeAttribution(encodeAttribution(a))).toEqual(a);
    expect(decodeAttribution("fb|<b>|x y|NENA7K3Q")).toEqual({ source: "fb", medium: null, campaign: null, ref: "NENA7K3Q" });
    expect(decodeAttribution("||||")).toBeNull();
    expect(decodeAttribution("a".repeat(500))).toBeNull();
  });
});

describe("first touch, except personal referrals", () => {
  const fb = { source: "fb", medium: null, campaign: null, ref: null };
  it("keeps the first campaign", () => {
    expect(shouldOverwrite(fb, { source: "tiktok", medium: null, campaign: null, ref: null })).toBe(false);
    expect(shouldOverwrite(null, fb)).toBe(true);
  });
  it("lets a personal referral override", () => {
    expect(shouldOverwrite(fb, { source: "referral", medium: null, campaign: null, ref: "NENA7K3Q" })).toBe(true);
    expect(
      shouldOverwrite({ ...fb, ref: "NENA7K3Q" }, { source: "referral", medium: null, campaign: null, ref: "NENA7K3Q" }),
    ).toBe(false);
  });
});

describe("makeReferralCode", () => {
  it("builds a speakable code from the first name", () => {
    let i = 0;
    const seq = [0, 0.5, 0.99, 0.1];
    const code = makeReferralCode("Nena", () => seq[i++]);
    expect(code).toMatch(/^NENA[2-9A-Z]{4}$/);
    expect(code).not.toMatch(/[01OIL]/);
  });

  it("strips accents and ambiguous letters, and pads very short stems", () => {
    expect(makeReferralCode("José", () => 0)).toMatch(/^JSE/);
    expect(makeReferralCode("Li", () => 0)).toMatch(/^HG/);
    expect(cleanRef(makeReferralCode("Ñino-Lito"))).not.toBeNull();
  });
});
