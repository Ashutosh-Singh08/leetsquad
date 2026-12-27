import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/next-path";

describe("safeNextPath", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/join/ABC234")).toBe("/join/ABC234");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "javascript:alert(1)", undefined, ["/a"]])(
    "falls back for %j",
    (value) => expect(safeNextPath(value)).toBe("/squads"),
  );
});
