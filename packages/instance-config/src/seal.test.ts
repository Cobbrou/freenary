import { describe, expect, test } from "bun:test";
import { createCipheriv, hkdfSync, randomBytes } from "node:crypto";

import { Result } from "effect";

import { seal, unseal } from "./seal";

const SECRET = "a-secret-that-is-at-least-32-characters";
const OTHER_SECRET = "another-secret-of-at-least-32-characters";

const sealWith = (
  ivBytes: number,
  authTagLength: number,
  key: string,
  plaintext: string
): string => {
  const derivedKey = Buffer.from(
    hkdfSync(
      "sha256",
      SECRET,
      "freenary/instance-setting/v1",
      "freenary/instance-setting/v1",
      32
    )
  );

  const iv = randomBytes(ivBytes);
  const cipher = createCipheriv("aes-256-gcm", derivedKey, iv, {
    authTagLength,
  });

  cipher.setAAD(Buffer.from(key));

  const body = Buffer.concat([
    cipher.update(plaintext, "utf-8"),
    cipher.final(),
  ]);

  return [
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    body.toString("base64url"),
  ].join(".");
};

describe("seal", () => {
  test("opens a value it sealed", () => {
    const sealed = seal(SECRET, "SMTP_HOST", "smtp.example.com");

    expect(Result.getOrThrow(unseal(SECRET, "SMTP_HOST", sealed))).toBe(
      "smtp.example.com"
    );
  });

  test("hides the plaintext", () => {
    const sealed = seal(SECRET, "SMTP_HOST", "smtp.example.com");

    expect(sealed).not.toContain("smtp.example.com");
  });

  test("gives a different ciphertext each time", () => {
    const first = seal(SECRET, "SMTP_HOST", "smtp.example.com");
    const second = seal(SECRET, "SMTP_HOST", "smtp.example.com");

    expect(first).not.toBe(second);
  });

  test("refuses a value sealed under another secret", () => {
    const sealed = seal(OTHER_SECRET, "SMTP_HOST", "smtp.example.com");

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", sealed))).toBe(true);
  });

  test("refuses a value moved to another key", () => {
    const sealed = seal(SECRET, "SMTP_PASSWORD", "hunter2");

    expect(Result.isFailure(unseal(SECRET, "SMTP_USER", sealed))).toBe(true);
  });

  test("refuses a tampered ciphertext", () => {
    const sealed = seal(SECRET, "SMTP_HOST", "smtp.example.com");
    const tampered = `${sealed.slice(0, -2)}${sealed.endsWith("aa") ? "bb" : "aa"}`;

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", tampered))).toBe(true);
  });

  test("refuses a value with an extra segment", () => {
    const sealed = seal(SECRET, "SMTP_HOST", "smtp.example.com");

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", `${sealed}.x`))).toBe(
      true
    );
  });

  test("refuses a value that is not sealed at all", () => {
    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", "plain"))).toBe(true);
  });

  test("refuses a value with missing or empty segments", () => {
    const sealed = seal(SECRET, "SMTP_HOST", "smtp.example.com");
    const [iv, authTag, body] = sealed.split(".");

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", ""))).toBe(true);
    expect(
      Result.isFailure(unseal(SECRET, "SMTP_HOST", `${iv}.${authTag}`))
    ).toBe(true);

    expect(
      Result.isFailure(unseal(SECRET, "SMTP_HOST", `${iv}.${authTag}.`))
    ).toBe(true);

    expect(
      Result.isFailure(unseal(SECRET, "SMTP_HOST", `.${authTag}.${body}`))
    ).toBe(true);

    expect(
      Result.isFailure(unseal(SECRET, "SMTP_HOST", `${iv}..${body}`))
    ).toBe(true);
  });

  test("refuses a value with a truncated GCM auth tag", () => {
    const shortTag = sealWith(12, 4, "SMTP_HOST", "smtp.example.com");

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", shortTag))).toBe(true);
  });

  test("refuses a value with a non-12-byte IV", () => {
    const shortIv = sealWith(8, 16, "SMTP_HOST", "smtp.example.com");
    const longIv = sealWith(16, 16, "SMTP_HOST", "smtp.example.com");

    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", shortIv))).toBe(true);
    expect(Result.isFailure(unseal(SECRET, "SMTP_HOST", longIv))).toBe(true);
  });

  test("carries a multi-line PEM through unchanged", () => {
    const pem =
      "-----BEGIN PRIVATE KEY-----\nMIIEvQ==\n-----END PRIVATE KEY-----";

    const sealed = seal(SECRET, "ENABLE_BANKING_PRIVATE_KEY", pem);

    expect(
      Result.getOrThrow(unseal(SECRET, "ENABLE_BANKING_PRIVATE_KEY", sealed))
    ).toBe(pem);
  });
});
