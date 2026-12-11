import { Switch } from "@freenary/ui/components/switch";

import { m } from "@/paraglide/messages.js";

import type { BrowserPermission } from "../model/browser-notifications";

const PERMISSION_LABELS = {
  default: m.settings_notifications_browser_state_default,
  denied: m.settings_notifications_browser_state_denied,
  granted: m.settings_notifications_browser_state_granted,
  unsupported: m.settings_notifications_browser_unsupported,
} satisfies Record<BrowserPermission, () => string>;

export const IncomeNotificationToggle = ({
  checked,
  disabled,
  onToggle,
}: {
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) => (
  <Switch
    checked={checked}
    className="p-0 [&>span:last-child]:sr-only"
    disabled={disabled}
    label={m.settings_notifications_income_label()}
    onToggle={onToggle}
  />
);

export const BrowserNotificationToggle = ({
  isOn,
  onToggle,
  permission,
}: {
  isOn: boolean;
  onToggle: () => void;
  permission: BrowserPermission;
}) => (
  <div className="flex flex-col items-end gap-1">
    <Switch
      checked={isOn}
      className="p-0 [&>span:last-child]:sr-only"
      disabled={permission === "denied" || permission === "unsupported"}
      label={m.settings_notifications_browser_label()}
      onToggle={onToggle}
    />
    <span className="text-muted-foreground text-xs">
      {PERMISSION_LABELS[permission]()}
    </span>
  </div>
);

export const BrowserNotificationsBlockedNote = ({
  permission,
}: {
  permission: BrowserPermission;
}) =>
  permission === "denied" ? (
    <p className="text-muted-foreground text-xs">
      {m.settings_notifications_browser_blocked()}
    </p>
  ) : null;
