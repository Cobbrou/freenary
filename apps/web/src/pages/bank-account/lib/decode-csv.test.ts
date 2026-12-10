import { describe, expect, it } from "bun:test";

import { decodeCsv } from "./decode-csv";

const WINDOWS_1252_CAFE = [0x43, 0x61, 0x66, 0xe9, 0x20, 0x80];

describe("decodeCsv", () => {
  it("reads a file as UTF-8, and as Windows-1252 when it is not", () => {
    expect(decodeCsv(new TextEncoder().encode("Café €").buffer)).toBe("Café €");

    expect(decodeCsv(new Uint8Array(WINDOWS_1252_CAFE).buffer)).toBe("Café €");
  });
});
