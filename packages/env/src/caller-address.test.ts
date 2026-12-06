import { describe, expect, test } from "bun:test";

import { getIPFromHeader } from "@better-auth/core/utils/ip";

import {
  replaceForwardedForWithCaller,
  resolveCallerAddress,
} from "./caller-address";

const resolveServer = (
  forwardedFor: string | null,
  peer: string,
  trustedProxies: readonly string[]
): string =>
  resolveCallerAddress({
    forwardedFor,
    peer,
    trustInternalHops: true,
    trustedProxies,
  });

const resolveWeb = (
  forwardedFor: string | null,
  peer: string,
  trustedProxies: readonly string[]
): string =>
  resolveCallerAddress({
    forwardedFor,
    peer,
    trustInternalHops: false,
    trustedProxies,
  });

describe("replaceForwardedForWithCaller", () => {
  test("gives the IP reader one address for a public peer that rotates the header", () => {
    const addresses = ["1.1.1.1", "2.2.2.2", "3.3.3.3"].map((spoofed) => {
      const headers = new Headers({ "x-forwarded-for": spoofed });
      replaceForwardedForWithCaller(headers, {
        peer: "203.0.113.7",
        trustInternalHops: true,
        trustedProxies: [],
      });

      return getIPFromHeader(headers.get("x-forwarded-for") ?? "", {});
    });

    expect(new Set(addresses)).toEqual(new Set(["203.0.113.7"]));
  });

  test("drops the header when the connection has no peer address", () => {
    const headers = new Headers({ "x-forwarded-for": "1.1.1.1" });
    replaceForwardedForWithCaller(headers, {
      peer: undefined,
      trustInternalHops: true,
      trustedProxies: [],
    });

    expect(headers.has("x-forwarded-for")).toBe(false);
  });
});

describe("resolveCallerAddress trusting internal hops", () => {
  test("ignores a forwarded header from a public peer, however it rotates", () => {
    const callers = ["1.1.1.1", "2.2.2.2", "3.3.3.3, 4.4.4.4"].map((spoofed) =>
      resolveServer(spoofed, "203.0.113.7", [])
    );

    expect(callers).toEqual(["203.0.113.7", "203.0.113.7", "203.0.113.7"]);
  });

  test("keeps the caller the web app reports over the compose network", () => {
    expect(resolveServer("198.51.100.4", "172.18.0.5", [])).toBe(
      "198.51.100.4"
    );
  });

  test("takes the address a private proxy appended, not the one the client sent", () => {
    expect(resolveServer("1.1.1.1, 198.51.100.4", "10.0.0.2", [])).toBe(
      "198.51.100.4"
    );
  });

  test("walks past listed proxies to the caller", () => {
    expect(
      resolveServer("1.1.1.1, 198.51.100.4, 192.0.2.10", "192.0.2.11", [
        "192.0.2.0/24",
      ])
    ).toBe("198.51.100.4");
  });

  test("falls back to the peer when an internal hop forwards nothing", () => {
    expect(resolveServer(null, "127.0.0.1", [])).toBe("127.0.0.1");
  });

  test("falls back to the peer when the chain holds a malformed address", () => {
    expect(resolveServer("not-an-ip", "172.18.0.5", [])).toBe("172.18.0.5");
  });

  test("treats an IPv4-mapped internal peer as internal", () => {
    expect(resolveServer("198.51.100.4", "::ffff:172.18.0.5", [])).toBe(
      "198.51.100.4"
    );
  });
});

describe("resolveCallerAddress not trusting internal hops", () => {
  test("returns the peer when no proxy is trusted, however the header rotates", () => {
    const callers = ["1.1.1.1", "2.2.2.2", "3.3.3.3, 4.4.4.4"].map((spoofed) =>
      resolveWeb(spoofed, "198.51.100.9", [])
    );

    expect(callers).toEqual(["198.51.100.9", "198.51.100.9", "198.51.100.9"]);
  });

  test("returns the peer when it is not itself a trusted proxy", () => {
    expect(resolveWeb("203.0.113.7", "198.51.100.9", ["10.0.0.0/8"])).toBe(
      "198.51.100.9"
    );
  });

  test("takes the caller a trusted proxy appended, not the forged one", () => {
    expect(
      resolveWeb("203.0.113.7, 198.51.100.9", "172.18.0.1", ["172.16.0.0/12"])
    ).toBe("198.51.100.9");
  });

  test("falls back to the peer when the proxy appended a trusted caller", () => {
    expect(resolveWeb("172.18.0.20", "172.18.0.1", ["172.16.0.0/12"])).toBe(
      "172.18.0.1"
    );
  });

  test("falls back to the peer when a trusted caller forged a trusted address", () => {
    expect(
      resolveWeb("172.18.0.99, 172.18.0.20", "172.18.0.1", ["172.16.0.0/12"])
    ).toBe("172.18.0.1");
  });

  test("falls back to the peer when the chain is unreadable", () => {
    expect(resolveWeb("not-an-address", "172.18.0.1", ["172.16.0.0/12"])).toBe(
      "172.18.0.1"
    );
  });
});
