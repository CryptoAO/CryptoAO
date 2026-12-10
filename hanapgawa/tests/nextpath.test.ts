import { describe, expect, it } from "vitest";
import { safeNextPath, withNext } from "../src/lib/nextpath";

describe("safeNextPath", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNextPath("/jobs/new?direct=abc123")).toBe("/jobs/new?direct=abc123");
    expect(safeNextPath("/providers/xyz")).toBe("/providers/xyz");
    expect(safeNextPath("/me?tab=provider#share")).toBe("/me?tab=provider#share");
  });

  it("refuses anything that can leave the origin", () => {
    for (const bad of [
      "//evil.ph/login",
      "/\\evil.ph",
      "\\\\evil.ph",
      "https://evil.ph",
      "javascript:alert(1)",
      "evil.ph",
      "/\t/evil.ph",
      "/\n/evil.ph",
      "",
    ]) {
      expect(safeNextPath(bad), bad).toBeNull();
    }
  });

  it("refuses API routes and the auth pages themselves", () => {
    expect(safeNextPath("/api/auth/logout")).toBeNull();
    expect(safeNextPath("/api")).toBeNull();
    expect(safeNextPath("/login?next=/x")).toBeNull();
    expect(safeNextPath("/register")).toBeNull();
  });

  it("refuses oversized input and null", () => {
    expect(safeNextPath("/" + "a".repeat(600))).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
  });

  it("normalises dot segments instead of trusting them", () => {
    expect(safeNextPath("/jobs/../me")).toBe("/me");
    expect(safeNextPath("/../../api/me")).toBeNull();
  });
});

describe("withNext", () => {
  it("encodes a safe target onto the auth link", () => {
    expect(withNext("/register", "/jobs/new?direct=a1")).toBe("/register?next=%2Fjobs%2Fnew%3Fdirect%3Da1");
  });

  it("drops an unsafe target rather than passing it on", () => {
    expect(withNext("/login", "//evil.ph")).toBe("/login");
  });
});
