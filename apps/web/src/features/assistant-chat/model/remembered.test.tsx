import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import type * as TestingLibrary from "@testing-library/react/pure";
import { JSDOM } from "jsdom";

import type * as RememberedModule from "./remembered";

const opaqueOrigin = new JSDOM("<!doctype html><html><body></body></html>", {
  pretendToBeVisual: true,
});

const BROWSER_GLOBALS = {
  Element: opaqueOrigin.window.Element,
  HTMLElement: opaqueOrigin.window.HTMLElement,
  MutationObserver: opaqueOrigin.window.MutationObserver,
  Node: opaqueOrigin.window.Node,
  cancelAnimationFrame: opaqueOrigin.window.cancelAnimationFrame.bind(
    opaqueOrigin.window
  ),
  document: opaqueOrigin.window.document,
  getComputedStyle: opaqueOrigin.window.getComputedStyle.bind(
    opaqueOrigin.window
  ),
  navigator: opaqueOrigin.window.navigator,
  requestAnimationFrame: opaqueOrigin.window.requestAnimationFrame.bind(
    opaqueOrigin.window
  ),
  window: opaqueOrigin.window,
};

const originals = new Map(
  Object.keys(BROWSER_GLOBALS).map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ])
);

let testingLibrary: typeof TestingLibrary;
let remembered: typeof RememberedModule;

beforeAll(async () => {
  for (const [name, value] of Object.entries(BROWSER_GLOBALS)) {
    Object.defineProperty(globalThis, name, { configurable: true, value });
  }

  testingLibrary = await import("@testing-library/react/pure");
  remembered = await import("./remembered");
});

afterAll(() => {
  for (const [name, original] of originals) {
    if (original === undefined) {
      Reflect.deleteProperty(globalThis, name);
    } else {
      Object.defineProperty(globalThis, name, original);
    }
  }
});

describe("remembered on a page without storage", () => {
  it("reads null and ignores writes when the browser blocks storage", () => {
    const { renderHook } = testingLibrary;
    const { remember, useRemembered } = remembered;

    expect(typeof localStorage).toBe("undefined");

    const view = renderHook(() => useRemembered("freenary.assistant.model"));

    expect(view.result.current).toBeNull();
    expect(() => remember("freenary.assistant.model", "gpt-5")).not.toThrow();

    view.unmount();
  });
});
