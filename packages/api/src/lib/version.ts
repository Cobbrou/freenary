import { Option } from "effect";

const VERSION =
  /^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<prerelease>[0-9A-Za-z.-]+))?$/u;

export interface Version {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: string | undefined;
}

export const parseVersion = (value: string): Option.Option<Version> =>
  Option.map(
    Option.fromNullishOr(VERSION.exec(value)?.groups),
    ({ major, minor, patch, prerelease }) => ({
      major: Number(major),
      minor: Number(minor),
      patch: Number(patch),
      prerelease,
    })
  );

export const isNewer = (release: Version, running: Version): boolean => {
  const order =
    release.major - running.major ||
    release.minor - running.minor ||
    release.patch - running.patch;

  if (order !== 0) {
    return order > 0;
  }

  return release.prerelease === undefined && running.prerelease !== undefined;
};
