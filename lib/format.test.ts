import { describe, expect, it } from "vitest";
import { parseAmount } from "@/lib/format";

describe("parseAmount", () => {
  it("reads whole numbers and both decimal marks", () => {
    expect(parseAmount("200")).toBe(200);
    expect(parseAmount(" 1.5 ")).toBe(1.5);
    expect(parseAmount("1,5")).toBe(1.5);
  });

  it("refuses zero, negatives and text", () => {
    for (const text of ["0", "0.0", "-2", "", "abc", "2 kg", "1.2.3"]) expect(parseAmount(text)).toBeNull();
  });
});
