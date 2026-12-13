import { describe, expect, it } from "vitest";
import {
  can,
  canManageUser,
  parseAdminEmails,
  parseSupervisorEmails,
  resolveRole,
  type Permission,
  type Role,
} from "../lib/auth/roles";

const ALL_PERMISSIONS: Permission[] = [
  "family.register",
  "family.approve",
  "stock.add",
  "distribution.prepare",
  "distribution.direct",
  "distribution.approve",
  "report.view",
  "data.import",
  "user.manage",
  "audit.view",
];

const ROLES: Role[] = ["admin", "supervisor", "volunteer"];

describe("Permission matrix", () => {
  it("allows a volunteer only to register families and prepare distributions", () => {
    const volunteerAllowed = ALL_PERMISSIONS.filter((permission) =>
      can("volunteer", permission),
    );
    expect(volunteerAllowed.sort()).toEqual(
      ["distribution.prepare", "family.register"].sort(),
    );
  });

  it("gives a supervisor every volunteer permission plus desk review work", () => {
    const supervisorAllowed = ALL_PERMISSIONS.filter((permission) =>
      can("supervisor", permission),
    );
    expect(supervisorAllowed.sort()).toEqual(
      [
        "distribution.approve",
        "distribution.direct",
        "distribution.prepare",
        "family.approve",
        "family.register",
        "report.view",
        "stock.add",
      ].sort(),
    );
  });

  it("gives an admin every permission", () => {
    for (const permission of ALL_PERMISSIONS) {
      expect(can("admin", permission)).toBe(true);
    }
  });

  it("keeps admin a superset of supervisor and supervisor a superset of volunteer", () => {
    for (const permission of ALL_PERMISSIONS) {
      if (can("volunteer", permission)) {
        expect(can("supervisor", permission)).toBe(true);
      }
      if (can("supervisor", permission)) {
        expect(can("admin", permission)).toBe(true);
      }
    }
  });

  it("refuses unknown roles and unknown permissions", () => {
    expect(can("owner" as Role, "family.register")).toBe(false);
    expect(can("admin", "family.delete" as Permission)).toBe(false);
    expect(can("" as Role, "family.register")).toBe(false);
  });
});

describe("Admin email list", () => {
  it("cleans, lowercases and deduplicates emails", () => {
    expect(parseAdminEmails(" A@x.com , b@y.com,a@x.com ,, ")).toEqual([
      "a@x.com",
      "b@y.com",
    ]);
  });

  it("returns an empty list for missing or invalid input", () => {
    expect(parseAdminEmails(undefined)).toEqual([]);
    expect(parseAdminEmails(null)).toEqual([]);
    expect(parseAdminEmails(12 as unknown as string)).toEqual([]);
  });

  it("works the same way as the supervisor list", () => {
    const raw = " Admin@X.com , same@x.com";
    expect(parseAdminEmails(raw)).toEqual(parseSupervisorEmails(raw));
  });
});

describe("Role resolution", () => {
  const supervisors = parseSupervisorEmails("sup@x.com, boss@x.com");
  const admins = parseAdminEmails("boss@x.com");

  it("makes an admin email an admin, even when also a supervisor", () => {
    expect(resolveRole("boss@x.com", supervisors, admins)).toBe("admin");
  });

  it("makes a supervisor email a supervisor", () => {
    expect(resolveRole("SUP@x.com", supervisors, admins)).toBe("supervisor");
  });

  it("makes anyone else a volunteer", () => {
    expect(resolveRole("nobody@x.com", supervisors, admins)).toBe("volunteer");
    expect(resolveRole(undefined, supervisors, admins)).toBe("volunteer");
    expect(resolveRole("", [], [])).toBe("volunteer");
  });

  it("lets a saved role win over both environment lists", () => {
    expect(resolveRole("boss@x.com", supervisors, admins, "volunteer")).toBe(
      "volunteer",
    );
    expect(
      resolveRole("nobody@x.com", supervisors, admins, "supervisor"),
    ).toBe("supervisor");
    expect(resolveRole("boss@x.com", supervisors, admins, "admin")).toBe(
      "admin",
    );
  });

  it("ignores an invalid saved role and falls back to the environment", () => {
    expect(
      resolveRole("boss@x.com", supervisors, admins, "owner" as Role),
    ).toBe("admin");
    expect(resolveRole("boss@x.com", supervisors, admins, null)).toBe("admin");
  });

  it("ignores a saved role when the environment has no match", () => {
    expect(resolveRole("nobody@x.com", [], [], "volunteer")).toBe("volunteer");
  });
});

describe("Self protection", () => {
  it("lets an admin manage other users", () => {
    expect(canManageUser("admin", "boss@x.com", "worker@x.com")).toBe(true);
  });

  it("never lets anyone manage their own account", () => {
    expect(canManageUser("admin", "boss@x.com", "boss@x.com")).toBe(false);
    expect(canManageUser("admin", "Boss@X.com", "boss@x.com")).toBe(false);
  });

  it("refuses non-admins even for other users", () => {
    expect(canManageUser("supervisor", "sup@x.com", "worker@x.com")).toBe(
      false,
    );
    expect(canManageUser("volunteer", "vol@x.com", "worker@x.com")).toBe(
      false,
    );
  });

  it("refuses empty emails", () => {
    expect(canManageUser("admin", "", "worker@x.com")).toBe(false);
    expect(canManageUser("admin", "boss@x.com", "")).toBe(false);
  });
});
