import { describe, expect, it } from "vitest";
import { metadata } from "./page";

describe("Landing page", () => {
  it("has the title Kestuv'Island (AC1.5)", () => {
    // Optional chaining keeps the failure an assertion while the export is missing.
    expect(metadata?.title).toBe("Kestuv'Island");
  });
});
