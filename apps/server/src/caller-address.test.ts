import { describe, expect, test } from "bun:test";

import { getIP } from "better-auth/api";

import {
  replaceForwardedForWithCaller,
  resolveCallerAddress,
} from "./caller-address";

const requestFrom = (forwardedFor: string) =>
  new Request("http://server/api/auth/sign-in/email", {
    headers: { "x-forwarded-for": forwardedFor },
  });

describe("replaceForwardedForWithCaller", () => {
  test("gives Better Auth one address for a public peer that rotates the header", () => {
    const addresses = ["1.1.1.1", "2.2.2.2", "3.3.3.3"].map((spoofed) => {
      const request = requestFrom(spoofed);
      replaceForwardedForWithCaller(request, "203.0.113.7", []);

      return getIP(request.headers, {});
    });

    expect(new Set(addresses)).toEqual(new Set(["203.0.113.7"]));
  });

  test("drops the header when the connection has no peer address", () => {
    const request = requestFrom("1.1.1.1");
    replaceForwardedForWithCaller(request, undefined, []);

    expect(request.headers.has("x-forwarded-for")).toBe(false);
  });
});

describe("resolveCallerAddress", () => {
  test("ignores a forwarded header from a public peer, however it rotates", () => {
    const callers = ["1.1.1.1", "2.2.2.2", "3.3.3.3, 4.4.4.4"].map((spoofed) =>
      resolveCallerAddress(spoofed, "203.0.113.7", [])
    );

    expect(callers).toEqual(["203.0.113.7", "203.0.113.7", "203.0.113.7"]);
  });

  test("keeps the caller the web app reports over the compose network", () => {
    expect(resolveCallerAddress("198.51.100.4", "172.18.0.5", [])).toBe(
      "198.51.100.4"
    );
  });

  test("takes the address a private proxy appended, not the one the client sent", () => {
    expect(resolveCallerAddress("1.1.1.1, 198.51.100.4", "10.0.0.2", [])).toBe(
      "198.51.100.4"
    );
  });

  test("walks past listed proxies to the caller", () => {
    expect(
      resolveCallerAddress("1.1.1.1, 198.51.100.4, 192.0.2.10", "192.0.2.11", [
        "192.0.2.0/24",
      ])
    ).toBe("198.51.100.4");
  });

  test("falls back to the peer when an internal hop forwards nothing", () => {
    expect(resolveCallerAddress(null, "127.0.0.1", [])).toBe("127.0.0.1");
  });

  test("falls back to the peer when the chain holds a malformed address", () => {
    expect(resolveCallerAddress("not-an-ip", "172.18.0.5", [])).toBe(
      "172.18.0.5"
    );
  });

  test("treats an IPv4-mapped internal peer as internal", () => {
    expect(resolveCallerAddress("198.51.100.4", "::ffff:172.18.0.5", [])).toBe(
      "198.51.100.4"
    );
  });
});
