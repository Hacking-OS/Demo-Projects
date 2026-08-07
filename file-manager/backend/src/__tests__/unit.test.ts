import { describe, expect, it } from "vitest";
import { validatePassword } from "../infrastructure/auth/password.service.js";
import { ValidationError } from "../shared/errors.js";
import { getExtension } from "../api/validators/schemas.js";

describe("password policy", () => {
  it("rejects short passwords", () => {
    expect(() => validatePassword("Ab1!")).toThrow(ValidationError);
  });

  it("accepts strong passwords", () => {
    expect(() => validatePassword("Admin@12345")).not.toThrow();
  });
});

describe("getExtension", () => {
  it("extracts file extension", () => {
    expect(getExtension("report.pdf")).toBe("pdf");
    expect(getExtension("archive.tar.gz")).toBe("gz");
  });

  it("returns null for no extension", () => {
    expect(getExtension("README")).toBeNull();
  });
});
