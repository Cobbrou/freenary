import { getIPFromHeader } from "@better-auth/core/utils/ip";

const INTERNAL_HOP_RANGES = [
  "127.0.0.0/8",
  "10.0.0.0/8",
  "172.16.0.0/12",
  "192.168.0.0/16",
  "::1",
  "fc00::/7",
  "fe80::/10",
];

const isTrustedHop = (address: string, ranges: string[]): boolean =>
  getIPFromHeader(address, { trustedProxies: ranges }) === null;

export const resolveCallerAddress = (
  forwardedFor: string | null,
  peer: string,
  trustedProxies: readonly string[]
): string => {
  if (!isTrustedHop(peer, [...INTERNAL_HOP_RANGES, ...trustedProxies])) {
    return peer;
  }

  const chain = [forwardedFor, peer].filter(Boolean).join(",");

  return (
    getIPFromHeader(chain, { trustedProxies: [...trustedProxies, peer] }) ??
    peer
  );
};

export const replaceForwardedForWithCaller = (
  request: Request,
  peer: string | undefined,
  trustedProxies: readonly string[]
): void => {
  if (peer === undefined) {
    request.headers.delete("x-forwarded-for");

    return;
  }

  request.headers.set(
    "x-forwarded-for",
    resolveCallerAddress(
      request.headers.get("x-forwarded-for"),
      peer,
      trustedProxies
    )
  );
};
