import { useMemo } from "react";
import { Temporal } from "temporal-polyfill";

export const useNow = (): Temporal.ZonedDateTime =>
  useMemo(() => Temporal.Now.zonedDateTimeISO(), []);
