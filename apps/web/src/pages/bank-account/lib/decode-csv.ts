import { Option } from "effect";

const decodeUtf8 = Option.liftThrowable((bytes: ArrayBuffer) =>
  new TextDecoder("utf-8", { fatal: true }).decode(bytes)
);

export const decodeCsv = (bytes: ArrayBuffer): string =>
  Option.getOrElse(decodeUtf8(bytes), () =>
    new TextDecoder("windows-1252").decode(bytes)
  );
