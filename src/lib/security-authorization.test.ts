import { describe, expect, it } from "vitest";
import {
  filterRowsByIds,
  filterPublishedRows,
  hasActiveRole,
  onlyAllowedFields,
  safeJsonLd,
} from "./security-authorization";

describe("security authorization helpers", () => {
  it("allows staff roles only while the profile is active", () => {
    expect(hasActiveRole("active", ["admin"], ["admin", "super_admin"])).toBe(true);
    expect(hasActiveRole("active", ["editor"], ["editor", "admin", "super_admin"])).toBe(true);
    expect(hasActiveRole("active", ["editor"], ["admin", "super_admin"])).toBe(false);
    expect(hasActiveRole("inactive", ["admin"], ["admin", "super_admin"])).toBe(false);
    expect(hasActiveRole(null, ["editor"], ["admin", "super_admin"])).toBe(false);
  });

  it("rejects fields outside the resource allowlist", () => {
    expect(() => onlyAllowedFields(
      { title: "Public title", created_at: "forged" },
      ["title"],
    )).toThrow("Unsupported fields");
  });

  it("keeps public translations only for published parent IDs", () => {
    const rows = [
      { page_id: "published-page", title: "Live" },
      { page_id: "draft-page", title: "Draft" },
    ];
    expect(filterRowsByIds(rows, "page_id", new Set(["published-page"]))).toEqual([
      { page_id: "published-page", title: "Live" },
    ]);
  });

  it("keeps unpublished partner records out of public data", () => {
    expect(filterPublishedRows([
      { id: "published-partner", published: true },
      { id: "draft-partner", published: false },
    ])).toEqual([{ id: "published-partner", published: true }]);
  });

  it("escapes script-closing characters in structured page data", () => {
    const result = safeJsonLd({ answer: "</script><script>alert(1)</script>" });
    expect(result).not.toContain("</script>");
    expect(result).toContain("\\u003c/script>");
  });
});