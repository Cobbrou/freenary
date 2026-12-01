import { describe, expect, it } from "bun:test";

import {
  resolveEffort,
  resolveModelChoice,
  SERVER_MODEL,
} from "./model-choice";

const DEVICE = "Qwen3-4B-q4f16_1-MLC";

describe("resolveModelChoice", () => {
  it("keeps a device model the member picked", () => {
    expect(
      resolveModelChoice("Llama-3.2-3B-Instruct-q4f16_1-MLC", "gpt", DEVICE)
    ).toBe("Llama-3.2-3B-Instruct-q4f16_1-MLC");
  });

  it("uses the server model when the instance has one", () => {
    expect(resolveModelChoice(null, "gpt", DEVICE)).toBe(SERVER_MODEL);
    expect(resolveModelChoice(SERVER_MODEL, "gpt", DEVICE)).toBe(SERVER_MODEL);
  });

  it("falls back to the device default without a server model", () => {
    expect(resolveModelChoice(null, null, DEVICE)).toBe(DEVICE);
    expect(resolveModelChoice(SERVER_MODEL, null, DEVICE)).toBe(DEVICE);
  });

  it("has no choice without a server model or a device default", () => {
    expect(resolveModelChoice(null, null, null)).toBeNull();
  });

  it("keeps a remembered subscription model while that subscription is connected", () => {
    expect(resolveModelChoice("openai:gpt-5", "gpt", DEVICE, ["openai"])).toBe(
      "openai:gpt-5"
    );
  });

  it("waits for the connected subscriptions before using a remembered one", () => {
    expect(resolveModelChoice("openai:gpt-5", "gpt", DEVICE, null)).toBeNull();
    expect(resolveModelChoice(SERVER_MODEL, "gpt", DEVICE, null)).toBe(
      SERVER_MODEL
    );
  });

  it("falls back once the remembered subscription is gone", () => {
    expect(
      resolveModelChoice("openai:gpt-5", "gpt", DEVICE, ["anthropic"])
    ).toBe(SERVER_MODEL);

    expect(resolveModelChoice("anthropic:claude", "gpt", DEVICE, [])).toBe(
      SERVER_MODEL
    );

    expect(resolveModelChoice("anthropic:claude", null, DEVICE, [])).toBe(
      DEVICE
    );
  });
});

describe("resolveEffort", () => {
  const model = {
    defaultEffort: "medium",
    efforts: ["low", "medium", "high"],
  } as const;

  it("keeps the effort the member picked when the model offers it", () => {
    expect(resolveEffort("high", model)).toBe("high");
  });

  it("falls back to the model's default effort", () => {
    expect(resolveEffort(null, model)).toBe("medium");
    expect(resolveEffort("max", model)).toBe("medium");
  });

  it("sends no effort for a model without effort levels", () => {
    expect(
      resolveEffort("high", { defaultEffort: null, efforts: [] })
    ).toBeNull();
  });
});
