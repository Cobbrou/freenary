import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test,
} from "bun:test";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { env } from "@freenary/env/server";
import { betterAuth } from "better-auth";
import { hashPassword } from "better-auth/crypto";
import {
  getSchema,
  parseAdditionalUserInputFromProviderProfile,
  parseUserInput,
} from "better-auth/db";
import { emailOTP, testUtils } from "better-auth/plugins";
import { Temporal } from "temporal-polyfill";

import { auth } from "./index";
import { betterAuthUserOf } from "./person-name";
import {
  OTP_ISSUING_PATH,
  REAUTH_WINDOW_SECONDS,
  SESSION_EXPIRY_SECONDS,
  USER_ADDITIONAL_FIELDS,
  USER_NAME_FIELDS,
} from "./policy";

const SIGNED_IN_AT = Temporal.Instant.from(
  "2026-10-01T08:00:00.000Z"
).epochMilliseconds;

const REAUTH_WINDOW_MS = REAUTH_WINDOW_SECONDS * 1000;
const EMAIL = "policy@example.test";
const PASSWORD = "a-policy-password-1234";

const AUTH_URL = `${auth.options.baseURL}/api/auth`;

const REAUTHENTICATED_PATHS = [
  "/api-key/create",
  "/change-email",
  "/delete-user",
  "/link-social",
  "/passkey/delete-passkey",
  "/passkey/generate-register-options",
  "/passkey/verify-registration",
  "/unlink-account",
];

const SIGN_UP_EMAIL = "sign-up@example.test";
const EARLIER_PASSWORD = "an-earlier-password-1234";

const sentCodes: { email: string; otp: string; type: string }[] = [];

const policyAuth = betterAuth({
  ...auth.options,
  emailAndPassword: {
    ...auth.options.emailAndPassword,
    requireEmailVerification: true,
  },
  plugins: [
    ...auth.options.plugins.filter(({ id }) => id !== "email-otp"),
    emailOTP({
      sendVerificationOTP: (code) => {
        sentCodes.push(code);

        return Promise.resolve();
      },
    }),
    testUtils(),
  ],
});

let userId: string;

const methodOf = (path: string): string => {
  const endpoint = Object.values(policyAuth.api).find(
    (candidate) => candidate.path === path
  );

  if (endpoint === undefined) {
    throw new TypeError(`Better Auth has no endpoint at ${path}`);
  }

  return String(endpoint.options.method);
};

const answerOf = async (
  path: string,
  body: Record<string, string> = {},
  headers = new Headers()
) => {
  const method = methodOf(path);

  headers.set("content-type", "application/json");
  headers.set("origin", env.CORS_ORIGIN);

  const response = await policyAuth.handler(
    new Request(`${AUTH_URL}${path}`, {
      body: method === "GET" ? undefined : JSON.stringify(body),
      headers,
      method,
    })
  );

  const { code } = JSON.parse((await response.text()) || "{}");

  return { code, status: response.status };
};

const createVerifiedUser = async (): Promise<string> => {
  const { test: helpers } = await policyAuth.$context;
  const user = await helpers.saveUser(
    helpers.createUser({ email: EMAIL, emailVerified: true })
  );

  return user.id;
};

const givePassword = async (): Promise<void> => {
  await prisma.account.create({
    data: {
      accountId: userId,
      id: crypto.randomUUID(),
      password: await hashPassword(PASSWORD),
      providerId: "credential",
      userId,
    },
  });
};

const sessionHeaders = async (): Promise<Headers> => {
  const { test: helpers } = await policyAuth.$context;

  return await helpers.getAuthHeaders({ userId });
};

const signUp = async (password: string): Promise<void> => {
  expect(
    await answerOf("/sign-up/email", {
      email: SIGN_UP_EMAIL,
      lastName: "Owner",
      name: "Mailbox",
      password,
    })
  ).toEqual({ code: undefined, status: 200 });
};

const signIn = (password: string) =>
  answerOf("/sign-in/email", { email: SIGN_UP_EMAIL, password });

const confirmAddress = async (password: string): Promise<void> => {
  expect(
    await answerOf("/email-otp/request-password-reset", {
      email: SIGN_UP_EMAIL,
    })
  ).toEqual({ code: undefined, status: 200 });

  expect(
    await answerOf("/email-otp/reset-password", {
      email: SIGN_UP_EMAIL,
      otp: sentCodes.at(-1)?.otp ?? "",
      password,
    })
  ).toEqual({ code: undefined, status: 200 });
};

beforeAll(async () => {
  await startTestDatabase();
});

beforeEach(async () => {
  userId = await createVerifiedUser();
});

afterEach(async () => {
  const { test: helpers } = await policyAuth.$context;

  setSystemTime();
  await helpers.deleteUser(userId);
});

describe("DISABLED_PATHS", () => {
  test.each(["/sign-in/email-otp", "/email-otp/verify-email"])(
    "hides %s",
    async (path) => {
      expect(await answerOf(path, { email: EMAIL, otp: "000000" })).toEqual({
        code: "NOT_FOUND",
        status: 404,
      });
    }
  );
});

describe("one-time codes", () => {
  test.each(["sign-in", "email-verification"])(
    "are not issued for %s",
    async (type) => {
      expect(await answerOf(OTP_ISSUING_PATH, { email: EMAIL, type })).toEqual({
        code: "INVALID_OTP_TYPE",
        status: 400,
      });
    }
  );

  test("revokes existing sessions when resetting a password", async () => {
    const existingSessionHeaders = await sessionHeaders();

    expect(
      await policyAuth.api.getSession({ headers: existingSessionHeaders })
    ).not.toBeNull();

    const otp = await policyAuth.api.createVerificationOTP({
      body: { email: EMAIL, type: "forget-password" },
    });

    expect(
      await answerOf("/email-otp/reset-password", {
        email: EMAIL,
        otp,
        password: "a-brand-new-password-1234",
      })
    ).toEqual({ code: undefined, status: 200 });

    expect(
      await policyAuth.api.getSession({ headers: existingSessionHeaders })
    ).toBeNull();
  });
});

describe("confirming a sign-up", () => {
  beforeEach(() => {
    sentCodes.length = 0;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: SIGN_UP_EMAIL } });
  });

  test("keeps only the password the mailbox owner chose", async () => {
    await signUp(EARLIER_PASSWORD);
    await signUp(PASSWORD);
    await confirmAddress(PASSWORD);

    expect(await signIn(PASSWORD)).toEqual({ code: undefined, status: 200 });
    expect(await signIn(EARLIER_PASSWORD)).toEqual({
      code: "INVALID_EMAIL_OR_PASSWORD",
      status: 401,
    });
  });

  test("is asked of a sign-in to an unconfirmed address", async () => {
    await signUp(PASSWORD);

    expect(await signIn(PASSWORD)).toEqual({
      code: "EMAIL_NOT_VERIFIED",
      status: 403,
    });
  });

  test("sends one code", async () => {
    await signUp(PASSWORD);
    await signIn(PASSWORD);
    await confirmAddress(PASSWORD);

    expect(sentCodes).toEqual([
      expect.objectContaining({
        email: SIGN_UP_EMAIL,
        type: "forget-password",
      }),
    ]);
  });
});

describe("REAUTH_PATHS", () => {
  test.each(REAUTHENTICATED_PATHS)(
    "refuses a session as old as the window on %s",
    async (path) => {
      setSystemTime(SIGNED_IN_AT);

      const headers = await sessionHeaders();

      setSystemTime(SIGNED_IN_AT + REAUTH_WINDOW_MS);

      expect(await answerOf(path, {}, headers)).toEqual({
        code: "SESSION_NOT_FRESH",
        status: 403,
      });
    }
  );

  test.each(REAUTHENTICATED_PATHS)(
    "lets a session one millisecond younger through on %s",
    async (path) => {
      setSystemTime(SIGNED_IN_AT);

      const headers = await sessionHeaders();

      setSystemTime(SIGNED_IN_AT + REAUTH_WINDOW_MS - 1);

      const { code, status } = await answerOf(path, {}, headers);

      expect(code).not.toBe("SESSION_NOT_FRESH");
      expect(status).not.toBe(401);
    }
  );

  test.each(REAUTHENTICATED_PATHS)("refuses a guest on %s", async (path) => {
    expect(await answerOf(path)).toEqual({ code: "UNAUTHORIZED", status: 401 });
  });

  test.each(REAUTHENTICATED_PATHS)(
    "lets a stale session through after its password is confirmed on %s",
    async (path) => {
      await givePassword();
      setSystemTime(SIGNED_IN_AT);

      const headers = await sessionHeaders();

      setSystemTime(SIGNED_IN_AT + REAUTH_WINDOW_MS);

      expect(
        await answerOf("/reauthenticate", { password: PASSWORD }, headers)
      ).toEqual({ code: undefined, status: 200 });

      const { code, status } = await answerOf(path, {}, headers);

      expect(code).not.toBe("SESSION_NOT_FRESH");
      expect(status).not.toBe(401);
    }
  );

  test("asks again once the confirmed password is as old as the window", async () => {
    await givePassword();
    setSystemTime(SIGNED_IN_AT);

    const headers = await sessionHeaders();
    const confirmedAt = SIGNED_IN_AT + REAUTH_WINDOW_MS;

    setSystemTime(confirmedAt);
    await answerOf("/reauthenticate", { password: PASSWORD }, headers);
    setSystemTime(confirmedAt + REAUTH_WINDOW_MS);

    expect(await answerOf("/unlink-account", {}, headers)).toEqual({
      code: "SESSION_NOT_FRESH",
      status: 403,
    });
  });

  test("keeps a stale session out after a wrong password", async () => {
    await givePassword();
    setSystemTime(SIGNED_IN_AT);

    const headers = await sessionHeaders();

    setSystemTime(SIGNED_IN_AT + REAUTH_WINDOW_MS);

    expect(
      await answerOf(
        "/reauthenticate",
        { password: "not-the-password" },
        headers
      )
    ).toEqual({ code: "INVALID_PASSWORD", status: 400 });

    expect(await answerOf("/unlink-account", {}, headers)).toEqual({
      code: "SESSION_NOT_FRESH",
      status: 403,
    });
  });

  test("refuses to confirm a password on an account without one", async () => {
    const headers = await sessionHeaders();

    expect(
      await answerOf("/reauthenticate", { password: PASSWORD }, headers)
    ).toEqual({ code: "INVALID_PASSWORD", status: 400 });
  });

  test("refuses a guest on /reauthenticate", async () => {
    expect(await answerOf("/reauthenticate", { password: PASSWORD })).toEqual({
      code: "UNAUTHORIZED",
      status: 401,
    });
  });

  test("keeps the active sessions list open for a session's whole life", async () => {
    setSystemTime(SIGNED_IN_AT);

    const headers = await sessionHeaders();

    setSystemTime(SIGNED_IN_AT + SESSION_EXPIRY_SECONDS * 1000 - 1);

    expect(await answerOf("/list-sessions", {}, headers)).toEqual({
      code: undefined,
      status: 200,
    });
  });
});

const options = {
  user: { additionalFields: USER_ADDITIONAL_FIELDS, fields: USER_NAME_FIELDS },
};

describe("USER_ADDITIONAL_FIELDS", () => {
  test.each([
    ["update", { onboardingCompletedAt: "2026-01-01T00:00:00.000Z" }],
    ["update", { taxCountries: ["ZZ"] }],
    ["create", { onboardingCompletedAt: "2026-01-01T00:00:00.000Z" }],
    ["create", { taxCountries: ["ZZ"] }],
  ] as const)("refuses a request body that sets it (%s %o)", (action, body) => {
    expect(() => parseUserInput(options, body, action)).toThrow(
      expect.objectContaining({
        body: expect.objectContaining({ code: "FIELD_NOT_ALLOWED" }),
      })
    );
  });

  test.each(["create", "update"] as const)(
    "takes the last name from a request body (%s)",
    (action) => {
      expect(
        parseUserInput(options, { lastName: "Nouchet", name: "Marius" }, action)
      ).toEqual(expect.objectContaining({ lastName: "Nouchet" }));
    }
  );

  test("takes the last name a sign-in provider gives", () => {
    const { name: _name, ...profile } = betterAuthUserOf({
      family_name: "Nouchet",
      given_name: "Marius",
    });

    expect(
      parseAdditionalUserInputFromProviderProfile(options, profile, "create")
    ).toEqual({ lastName: "Nouchet" });
  });
});

describe("USER_NAME_FIELDS", () => {
  test("stores Better Auth's name in the firstName column", () => {
    expect(Object.keys(getSchema(options).user?.fields ?? {})).toEqual(
      expect.arrayContaining(["firstName", "lastName"])
    );

    expect(getSchema(options).user?.fields).not.toHaveProperty("name");
  });
});
