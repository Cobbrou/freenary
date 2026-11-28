import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { Effect, Result } from "effect";

import { probeEmailSettings, smtpProbeTransportOptions } from "./probe";
import type { EmailSettings } from "./registry";

const settingsOf = (overrides: Partial<EmailSettings>): EmailSettings => ({
  from: "no-reply@example.test",
  provider: "smtp",
  resendApiKey: undefined,
  smtpHost: "mail.example.test",
  smtpPassword: undefined,
  smtpPort: undefined,
  smtpSecure: false,
  smtpUser: undefined,
  ...overrides,
});

const receivedCommands: string[] = [];
let plainSmtpServer: Bun.TCPSocketListener<undefined>;
let plainSmtpPort = 0;

beforeAll(() => {
  plainSmtpServer = Bun.listen({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      data(socket, chunk) {
        const lines = Buffer.from(chunk)
          .toString("utf-8")
          .split("\r\n")
          .filter((line) => line.length > 0);

        for (const line of lines) {
          receivedCommands.push(line);

          if (line.startsWith("EHLO") || line.startsWith("HELO")) {
            socket.write("250-localhost\r\n250 AUTH PLAIN\r\n");
          } else if (line.startsWith("QUIT")) {
            socket.write("221 Bye\r\n");
            socket.end();
          } else {
            socket.write("250 OK\r\n");
          }
        }
      },
      open(socket) {
        socket.write("220 localhost ESMTP\r\n");
      },
    },
  });

  plainSmtpPort = plainSmtpServer.port;
});

afterAll(() => {
  plainSmtpServer.stop(true);
});

describe("smtpProbeTransportOptions", () => {
  test("requires TLS when smtpSecure is false and credentials are set", () => {
    const options = smtpProbeTransportOptions(
      settingsOf({
        smtpPassword: "secret",
        smtpSecure: false,
        smtpUser: "mailer",
      }),
      "mail.example.test"
    );

    expect(options.requireTLS).toBe(true);
    expect(options.secure).toBe(false);
  });

  test("leaves requireTLS false when unauthenticated", () => {
    const options = smtpProbeTransportOptions(
      settingsOf({ smtpSecure: false }),
      "mail.example.test"
    );

    expect(options.requireTLS).toBe(false);
  });

  test("leaves requireTLS false when implicit TLS is enabled", () => {
    const options = smtpProbeTransportOptions(
      settingsOf({
        smtpPassword: "secret",
        smtpSecure: true,
        smtpUser: "mailer",
      }),
      "mail.example.test"
    );

    expect(options.requireTLS).toBe(false);
    expect(options.secure).toBe(true);
  });
});

describe("probeEmailSettings (SMTP STARTTLS enforcement)", () => {
  test("refuses cleartext authentication when server does not advertise STARTTLS", async () => {
    receivedCommands.length = 0;

    const outcome = await Effect.runPromise(
      Effect.result(
        probeEmailSettings(
          settingsOf({
            smtpHost: "127.0.0.1",
            smtpPassword: "cleartext-password",
            smtpPort: plainSmtpPort,
            smtpSecure: false,
            smtpUser: "mailer",
          })
        )
      )
    );

    expect(Result.isFailure(outcome)).toBe(true);
    expect(receivedCommands.some((command) => command.startsWith("AUTH"))).toBe(
      false
    );
  });

  test("verifies an unauthenticated plaintext relay without STARTTLS", async () => {
    const outcome = await Effect.runPromise(
      Effect.result(
        probeEmailSettings(
          settingsOf({
            smtpHost: "127.0.0.1",
            smtpPort: plainSmtpPort,
            smtpSecure: false,
          })
        )
      )
    );

    expect(Result.isSuccess(outcome)).toBe(true);
  });
});
