import { describe, expect, it } from "vitest";
import { dedupeByUtcDay, parseAcceptedSubmissions, parseDifficulty, parseProfile } from "@/lib/leetcode/normalize";

// Payloads recorded from @jinzcdev/leetcode-mcp-server 1.5.1, trimmed.
describe("MCP payloads", () => {
  it("reads a profile", () => {
    expect(
      parseProfile({
        profile: {
          username: "neal_wu",
          realName: "Neal Wu",
          userAvatar: "https://assets.leetcode.com/users/neal_wu/avatar_1737814509.png",
          githubUrl: null,
          ranking: 669950,
          totalSubmissionNum: [
            { difficulty: "All", count: 255, submissions: 541 },
            { difficulty: "Easy", count: 60, submissions: 83 },
          ],
        },
      }),
    ).toEqual({
      username: "neal_wu",
      realName: "Neal Wu",
      avatarUrl: "https://assets.leetcode.com/users/neal_wu/avatar_1737814509.png",
      ranking: 669950,
      totalSolved: 255,
    });
  });

  it("recognises a user that doesn't exist", () => {
    expect(parseProfile({ profile: { allQuestionsCount: [], matchedUser: null, recentSubmissionList: [] } })).toBeNull();
  });

  it("reads accepted submissions", () => {
    const payload = {
      username: "votrubac",
      submissions: {
        data: {
          recentAcSubmissionList: [
            { id: "1", title: "Two Sum", titleSlug: "two-sum", timestamp: "1782355831", statusDisplay: "Accepted", lang: "cpp" },
          ],
        },
      },
    };
    expect(parseAcceptedSubmissions(payload)).toEqual([
      { slug: "two-sum", title: "Two Sum", acceptedAt: new Date(1782355831000) },
    ]);
  });

  it("rejects the tool's in-band error instead of reading it as an empty list", () => {
    expect(() => parseAcceptedSubmissions({ error: "Failed to fetch recent submissions", message: "timeout" })).toThrow();
  });

  it("reads a difficulty", () => {
    expect(parseDifficulty({ titleSlug: "two-sum", problem: { title: "Two Sum", difficulty: "Medium" } })).toBe("MEDIUM");
  });
});

describe("dedupeByUtcDay", () => {
  it("keeps first and last time per problem and day", () => {
    const at = (iso: string, slug = "two-sum") => ({ slug, title: slug, acceptedAt: new Date(iso) });
    const result = dedupeByUtcDay([
      at("2026-03-10T20:00:00Z"),
      at("2026-03-10T08:00:00Z"),
      at("2026-03-10T12:00:00Z"),
      at("2026-03-09T23:59:59Z"),
      at("2026-03-10T09:00:00Z", "3sum"),
    ]);
    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({
      solvedDate: new Date("2026-03-10T00:00:00Z"),
      solvedAt: new Date("2026-03-10T08:00:00Z"),
      lastSolvedAt: new Date("2026-03-10T20:00:00Z"),
    });
  });
});
