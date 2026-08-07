import { describe, expect, it } from "vitest";

function ext(name: string) {
  const idx = name.lastIndexOf(".");
  if (idx <= 0) return null;
  return name.slice(idx + 1).toLowerCase();
}

describe("file helpers", () => {
  it("parses extensions", () => {
    expect(ext("doc.pdf")).toBe("pdf");
  });
});

describe("types", () => {
  it("exports view mode type", () => {
    const mode: import("../types").ViewMode = "list";
    expect(mode).toBe("list");
  });
});
