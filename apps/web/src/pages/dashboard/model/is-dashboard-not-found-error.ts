import { ORPCError } from "@orpc/client";

export const isDashboardNotFoundError = (error: Error | null): boolean =>
  error instanceof ORPCError && error.code === "NOT_FOUND";
