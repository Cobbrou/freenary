import { Effect } from "effect";

import type { EmailMessage, EmailProvider } from "../types";

interface SmtpCredentials {
  from: string;
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
}

export interface SmtpMailOptions {
  from: string;
  subject: string;
  text: string;
  to: string;
}

export interface SmtpTransport {
  sendMail: (mail: SmtpMailOptions) => Promise<object>;
}

const openPooledTransport = async (
  credentials: SmtpCredentials
): Promise<SmtpTransport> => {
  const { createTransport } = await import("nodemailer");

  return createTransport({
    auth:
      credentials.user === undefined
        ? undefined
        : { pass: credentials.password, user: credentials.user },
    host: credentials.host,
    pool: true,
    port: credentials.port,
    requireTLS: !credentials.secure && credentials.user !== undefined,
    secure: credentials.secure,
  });
};

export const createSmtpEmailProvider = (
  credentials: SmtpCredentials,
  openTransport: (
    smtpCredentials: SmtpCredentials
  ) => Promise<SmtpTransport> = openPooledTransport
): EmailProvider => {
  let pooledTransport: Promise<SmtpTransport> | null = null;

  const transport = (): Promise<SmtpTransport> => {
    if (pooledTransport === null) {
      const attempt = Effect.runPromise(
        Effect.tryPromise({
          catch: (cause) => cause,
          try: () => openTransport(credentials),
        }).pipe(
          Effect.tapError(() =>
            Effect.sync(() => {
              if (pooledTransport === attempt) {
                pooledTransport = null;
              }
            })
          )
        )
      );

      pooledTransport = attempt;
    }

    return pooledTransport;
  };

  return {
    id: "smtp",
    send: async (message: EmailMessage) => {
      const opened = await transport();

      await opened.sendMail({
        from: credentials.from,
        subject: message.subject,
        text: message.text,
        to: message.to,
      });
    },
  };
};
