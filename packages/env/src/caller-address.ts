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

export const resolveCallerAddress = ({
  forwardedFor,
  peer,
  trustInternalHops,
  trustedProxies,
}: {
  forwardedFor: string | null;
  peer: string;
  trustInternalHops: boolean;
  trustedProxies: readonly string[];
}): string => {
  const peerIsTrusted = trustInternalHops
    ? getIPFromHeader(peer, {
        trustedProxies: [...INTERNAL_HOP_RANGES, ...trustedProxies],
      }) === null
    : trustedProxies.length > 0;

  if (!peerIsTrusted) {
    return peer;
  }

  const chain = [forwardedFor, peer].filter(Boolean).join(",");

  const chainProxies = trustInternalHops
    ? [...trustedProxies, peer]
    : [...trustedProxies];

  return getIPFromHeader(chain, { trustedProxies: chainProxies }) ?? peer;
};

export const replaceForwardedForWithCaller = (
  headers: Headers,
  {
    peer,
    trustInternalHops,
    trustedProxies,
  }: {
    peer: string | undefined;
    trustInternalHops: boolean;
    trustedProxies: readonly string[];
  }
): void => {
  if (peer === undefined) {
    headers.delete("x-forwarded-for");

    return;
  }

  headers.set(
    "x-forwarded-for",
    resolveCallerAddress({
      forwardedFor: headers.get("x-forwarded-for"),
      peer,
      trustInternalHops,
      trustedProxies,
    })
  );
};
