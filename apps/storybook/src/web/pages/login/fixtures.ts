import type { AuthCapabilities } from "@/pages/login/model/auth-capabilities";

export const capabilities: AuthCapabilities = {
  emailDelivery: true,
  maxPasswordLength: 128,
  minPasswordLength: 12,
  oauth: [
    { id: "google", name: null },
    { id: "apple", name: null },
    { id: "oidc", name: "Authentik" },
  ],
  otpLength: 6,
  passkey: true,
  sessionCookieShared: true,
  trustedDeviceDays: 30,
};

export const passwordOnly: AuthCapabilities = {
  ...capabilities,
  emailDelivery: false,
  oauth: [],
  passkey: false,
};
