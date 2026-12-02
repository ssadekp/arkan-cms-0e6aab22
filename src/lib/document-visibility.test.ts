import { describe, expect, it } from "vitest";
import { filterPublishedDocuments } from "./document-visibility";

describe("document visibility", () => {
  it("shows published documents and excludes drafts from public listings", () => {
    const documents = [
      { id: "published-document", published: true },
      { id: "draft-document", published: false },
    ];

    expect(filterPublishedDocuments(documents).map((document) => document.id)).toEqual([
      "published-document",
    ]);
  });
});