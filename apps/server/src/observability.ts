import { ORPCError } from "@orpc/server";
import { log } from "evlog";
import type { RequestLogger } from "evlog";

const SERVER_ERROR_STATUS = 500;

const loggersByHeaders = new WeakMap<Headers, RequestLogger>();

export const bindRequestLogger = (
  headers: Headers,
  requestLogger: RequestLogger | undefined
): void => {
  if (requestLogger !== undefined) {
    loggersByHeaders.set(headers, requestLogger);
  }
};

export const isCallerRefusal = (error: ORPCError<string, unknown>): boolean =>
  error.status < SERVER_ERROR_STATUS;

export const logUnexpectedOrpcError = <T>(
  error: T,
  headers: Headers | undefined
): void => {
  if (error instanceof ORPCError && isCallerRefusal(error)) {
    return;
  }

  const normalized = error instanceof Error ? error : new Error(String(error));
  const requestLogger = headers ? loggersByHeaders.get(headers) : undefined;

  if (requestLogger) {
    requestLogger.error(normalized);

    return;
  }

  log.error({
    error: normalized.message,
    tag: "orpc",
  });
};
