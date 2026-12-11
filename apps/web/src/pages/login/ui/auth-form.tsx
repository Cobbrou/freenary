import { useSignInFlow } from "../model/use-sign-in-flow";
import { AuthFormView } from "./auth-form-view";
import type { AuthFormProps } from "./auth-form-view";

export const AuthForm = ({
  capabilities,
  isCapabilitiesError,
  onRetryCapabilities,
}: AuthFormProps) => (
  <AuthFormView
    capabilities={capabilities}
    flow={useSignInFlow(capabilities)}
    isCapabilitiesError={isCapabilitiesError}
    onRetryCapabilities={onRetryCapabilities}
  />
);
