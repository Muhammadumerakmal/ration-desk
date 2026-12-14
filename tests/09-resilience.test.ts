import { describe, expect, it } from "vitest";
import { toDeskSession, type SessionOutcome } from "../lib/auth/session";

/**
 * The desk must survive a Neon outage. `toDeskSession` folds a session read
 * (or the fact that it threw) into a value a page can render, so an
 * unreachable data service becomes a clear message instead of an unhandled
 * error. `null` stands for "reading the session threw".
 */
describe("toDeskSession folds outages into a renderable value", () => {
  it("reports unavailable when the session read threw", () => {
    expect(toDeskSession(null)).toEqual({ kind: "unavailable" });
  });

  it("reports signed-out for a 401", () => {
    const outcome: SessionOutcome = {
      ok: false,
      status: 401,
      error: "Sign in is required.",
    };
    expect(toDeskSession(outcome)).toEqual({ kind: "signed-out" });
  });

  it("keeps the message for a deactivated account (403)", () => {
    const outcome: SessionOutcome = {
      ok: false,
      status: 403,
      error: "This account has been deactivated.",
    };
    expect(toDeskSession(outcome)).toEqual({
      kind: "deactivated",
      error: "This account has been deactivated.",
    });
  });

  it("passes a signed-in user through untouched", () => {
    const outcome: SessionOutcome = {
      ok: true,
      user: {
        email: "volunteer.test@example.com",
        name: "Made Up Volunteer",
        role: "volunteer",
        status: "active",
      },
    };
    expect(toDeskSession(outcome)).toEqual({
      kind: "ok",
      user: outcome.user,
    });
  });
});
