import { describe, expect, test } from "bun:test";

import type { SmtpMailOptions, SmtpTransport } from "./smtp";
import { createSmtpEmailProvider } from "./smtp";

const CREDENTIALS = {
  from: "no-reply@example.test",
  host: "mail.example.test",
  port: 587,
  secure: false,
};

const MESSAGE = {
  subject: "Test",
  text: "Hello",
  to: "user@example.test",
};

describe("createSmtpEmailProvider", () => {
  test("retries transport initialization after a rejected first attempt", async () => {
    let initAttempts = 0;
    const sent: SmtpMailOptions[] = [];

    const transport: SmtpTransport = {
      sendMail: (mail) => {
        sent.push(mail);

        return Promise.resolve({ messageId: "ok" });
      },
    };

    const provider = createSmtpEmailProvider(CREDENTIALS, () => {
      initAttempts += 1;

      if (initAttempts === 1) {
        return Promise.reject(new Error("smtp transport init failed"));
      }

      return Promise.resolve(transport);
    });

    await expect(provider.send(MESSAGE)).rejects.toThrow(
      "smtp transport init failed"
    );

    await provider.send(MESSAGE);
    await provider.send(MESSAGE);

    expect(initAttempts).toBe(2);
    expect(sent).toHaveLength(2);
  });
});
