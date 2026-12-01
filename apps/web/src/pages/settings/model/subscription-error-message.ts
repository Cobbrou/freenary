import { m } from "@/paraglide/messages.js";

const MESSAGES: Readonly<Record<string, () => string>> = {
  access_denied: m.assistant_subscription_error_access_denied,
  account_mismatch: m.assistant_subscription_error_account_mismatch,
  expired: m.assistant_subscription_error_expired,
  invalid_code: m.assistant_subscription_error_invalid_code,
  missing_code: m.assistant_subscription_error_missing_code,
  missing_scope: m.assistant_subscription_error_missing_scope,
  provider_unavailable: m.assistant_subscription_error_provider_unavailable,
  state_mismatch: m.assistant_subscription_error_state_mismatch,
  subscriptions_disabled: m.assistant_subscription_error_disabled,
};

export const connectionErrorMessage = (error: Error): string =>
  (Object.hasOwn(MESSAGES, error.message)
    ? MESSAGES[error.message]
    : undefined)?.() ?? m.assistant_subscription_error_generic();
