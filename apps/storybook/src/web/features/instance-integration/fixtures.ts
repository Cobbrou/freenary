import type {
  SetupIntegrationDescriptor,
  SetupVariantDescriptor,
} from "@/features/instance-integration/ui/provider-step";

const DISABLED: SetupVariantDescriptor = {
  fields: [],
  id: "disabled",
  legacy: false,
  recommended: false,
};

export const powens: SetupVariantDescriptor = {
  fields: [
    {
      key: "POWENS_DOMAIN",
      kind: "text",
      present: false,
      required: true,
      source: "unset",
      suggestion: null,
      value: null,
    },
    {
      key: "POWENS_CLIENT_ID",
      kind: "text",
      present: false,
      required: true,
      source: "unset",
      suggestion: null,
      value: null,
    },
    {
      key: "POWENS_CLIENT_SECRET",
      kind: "secret",
      present: false,
      required: true,
      source: "unset",
      suggestion: null,
      value: null,
    },
    {
      key: "POWENS_CONFIG_TOKEN",
      kind: "secret",
      present: false,
      required: false,
      source: "unset",
      suggestion: null,
      value: null,
    },
  ],
  id: "powens",
  legacy: false,
  recommended: true,
};

export const enableBanking: SetupVariantDescriptor = {
  fields: [
    {
      key: "ENABLE_BANKING_APP_ID",
      kind: "text",
      present: false,
      required: true,
      source: "unset",
      suggestion: null,
      value: null,
    },
    {
      key: "ENABLE_BANKING_PRIVATE_KEY",
      kind: "secret-block",
      present: false,
      required: true,
      source: "unset",
      suggestion: null,
      value: null,
    },
  ],
  id: "enable-banking",
  legacy: false,
  recommended: false,
};

export const smtp: SetupVariantDescriptor = {
  fields: [
    {
      key: "EMAIL_FROM",
      kind: "text",
      present: true,
      required: true,
      source: "instance",
      suggestion: null,
      value: "Freenary <hello@example.com>",
    },
    {
      key: "SMTP_HOST",
      kind: "text",
      present: true,
      required: true,
      source: "instance",
      suggestion: null,
      value: "smtp.example.com",
    },
    {
      key: "SMTP_PORT",
      kind: "port",
      present: true,
      required: false,
      source: "instance",
      suggestion: "587",
      value: "587",
    },
    {
      key: "SMTP_SECURE",
      kind: "toggle",
      present: true,
      required: false,
      source: "instance",
      suggestion: null,
      value: "true",
    },
    {
      key: "SMTP_USER",
      kind: "text",
      present: true,
      required: false,
      source: "instance",
      suggestion: null,
      value: "hello@example.com",
    },
    {
      key: "SMTP_PASSWORD",
      kind: "secret",
      present: true,
      required: false,
      source: "instance",
      suggestion: null,
      value: null,
    },
  ],
  id: "smtp",
  legacy: false,
  recommended: false,
};

export const banking: SetupIntegrationDescriptor = {
  configuredBy: null,
  discriminantKey: "BANKING_PROVIDER",
  discriminantSource: "unset",
  id: "banking",
  selectedVariantId: "disabled",
  shownInSetup: true,
  state: "disabled",
  variants: [DISABLED, powens, enableBanking],
};

export const email: SetupIntegrationDescriptor = {
  configuredBy: "instance",
  discriminantKey: "EMAIL_PROVIDER",
  discriminantSource: "instance",
  id: "email",
  selectedVariantId: "smtp",
  shownInSetup: true,
  state: "configured",
  variants: [DISABLED, smtp],
};

export const emailFromServer: SetupIntegrationDescriptor = {
  ...email,
  configuredBy: "environment",
  discriminantSource: "environment",
  variants: [
    DISABLED,
    {
      ...smtp,
      fields: smtp.fields.map((field) => ({ ...field, source: "environment" })),
    },
  ],
};

export const categorisation: SetupIntegrationDescriptor = {
  configuredBy: null,
  discriminantKey: "TRANSACTION_CLASSIFIER",
  discriminantSource: "unset",
  id: "categorisation",
  selectedVariantId: "disabled",
  shownInSetup: true,
  state: "disabled",
  variants: [
    DISABLED,
    {
      fields: [
        {
          key: "TRANSACTION_CLASSIFIER_API_KEY",
          kind: "secret",
          present: false,
          required: true,
          source: "unset",
          suggestion: null,
          value: null,
        },
      ],
      id: "jev",
      legacy: false,
      recommended: true,
    },
    {
      fields: [
        {
          key: "TRANSACTION_CLASSIFIER_URL",
          kind: "url",
          present: false,
          required: true,
          source: "unset",
          suggestion: "http://ollama:11434/v1",
          value: null,
        },
        {
          key: "TRANSACTION_CLASSIFIER_MODEL",
          kind: "text",
          present: false,
          required: true,
          source: "unset",
          suggestion: null,
          value: null,
        },
      ],
      id: "llm",
      legacy: false,
      recommended: false,
    },
  ],
};
