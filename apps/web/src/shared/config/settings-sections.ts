export const SETTINGS_SECTIONS = [
  "account",
  "devices",
  "preferences",
  "bank-accounts",
  "budget",
  "assistant",
  "export",
  "services",
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const DEFAULT_SETTINGS_SECTION = "account" satisfies SettingsSection;

export const OPERATOR_SETTINGS_SECTIONS: ReadonlySet<SettingsSection> = new Set(
  ["services"]
);

const MERGED_SETTINGS_SECTIONS: ReadonlyMap<string, SettingsSection> = new Map([
  ["api-keys", "devices"],
  ["appearance", "preferences"],
  ["categories", "budget"],
  ["connections", "bank-accounts"],
  ["integrations", "services"],
  ["notifications", "preferences"],
  ["profile", "account"],
  ["security", "account"],
  ["sessions", "devices"],
  ["sign-in", "account"],
]);

export const isSettingsSection = (
  value: string | undefined
): value is SettingsSection =>
  SETTINGS_SECTIONS.some((section) => section === value);

export const settingsSectionOf = (
  value: string | undefined
): SettingsSection | undefined => {
  if (value === undefined || isSettingsSection(value)) {
    return value;
  }

  return MERGED_SETTINGS_SECTIONS.get(value);
};
