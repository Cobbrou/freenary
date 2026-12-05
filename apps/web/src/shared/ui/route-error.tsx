import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

import { m } from "@/paraglide/messages.js";

import { LoadError } from "./load-error";

export const RouteError = ({ reset }: ErrorComponentProps) => {
  const router = useRouter();
  const queryErrors = useQueryErrorResetBoundary();

  return (
    <LoadError
      isRetrying={false}
      onRetry={() => {
        queryErrors.reset();
        reset();
        void router.invalidate();
      }}
      title={m.shell_error_title()}
    />
  );
};
