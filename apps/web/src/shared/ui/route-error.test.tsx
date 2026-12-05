import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import type * as ReactQuery from "@tanstack/react-query";
import type * as ReactRouter from "@tanstack/react-router";
import type * as TestingLibrary from "@testing-library/react/pure";
import { JSDOM } from "jsdom";

import type * as RouteErrorModule from "./route-error";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/",
});

const BROWSER_GLOBALS = {
  Element: dom.window.Element,
  HTMLElement: dom.window.HTMLElement,
  MutationObserver: dom.window.MutationObserver,
  Node: dom.window.Node,
  document: dom.window.document,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  navigator: dom.window.navigator,
  window: dom.window,
};

let reactQuery: typeof ReactQuery;
let reactRouter: typeof ReactRouter;
let testingLibrary: typeof TestingLibrary;
let routeErrorModule: typeof RouteErrorModule;

beforeAll(async () => {
  for (const [name, value] of Object.entries(BROWSER_GLOBALS)) {
    Object.defineProperty(globalThis, name, { configurable: true, value });
  }

  reactQuery = await import("@tanstack/react-query");
  reactRouter = await import("@tanstack/react-router");
  testingLibrary = await import("@testing-library/react/pure");
  routeErrorModule = await import("./route-error");
});

afterAll(() => {
  for (const name of Object.keys(BROWSER_GLOBALS)) {
    Reflect.deleteProperty(globalThis, name);
  }
});

const renderBrokenRoute = () => {
  const { QueryClient, QueryClientProvider } = reactQuery;
  const { createMemoryHistory, createRootRoute, createRouter, RouterProvider } =
    reactRouter;

  const page = { isBroken: true };

  const BrokenPage = () => {
    if (page.isBroken) {
      throw new Error("the page broke");
    }

    return <p>Page content</p>;
  };

  const router = createRouter({
    defaultErrorComponent: routeErrorModule.RouteError,
    history: createMemoryHistory(),
    routeTree: createRootRoute({ component: BrokenPage }),
  });

  const view = testingLibrary.render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );

  return { page, view };
};

describe("RouteError", () => {
  it("shows the localized title and renders the page again on retry", async () => {
    const { page, view } = renderBrokenRoute();
    const { fireEvent } = testingLibrary;

    expect(await view.findByText("This page could not load")).not.toBeNull();

    page.isBroken = false;
    fireEvent.click(view.getByRole("button", { name: "Retry" }));

    expect(await view.findByText("Page content")).not.toBeNull();

    view.unmount();
  });
});
