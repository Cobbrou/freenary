import { Toaster } from "@freenary/ui/components/sonner";
import { UiLabelsProvider } from "@freenary/ui/lib/labels";
import { SizeProvider } from "@freenary/ui/lib/size-context";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import { createContext, use } from "react";
import type { ReactNode } from "react";

import { uiLabels } from "@/app/ui-labels";
import { isLocale, setLocale } from "@/paraglide/runtime.js";

const StoryContent = createContext<ReactNode>(null);

const StoryOutlet = () => use(StoryContent);

export const loadStoryRouter = async ({ path }: { path?: unknown }) => {
  const router = createRouter({
    history: createMemoryHistory({
      initialEntries: [path === undefined ? "/" : String(path)],
    }),
    routeTree: createRootRoute({ component: StoryOutlet }),
  });

  await router.load();

  return router;
};

export type StoryRouter = Awaited<ReturnType<typeof loadStoryRouter>>;

export const StoryProviders = ({
  children,
  locale,
  router,
  theme,
}: {
  children: ReactNode;
  locale: unknown;
  router: StoryRouter;
  theme: unknown;
}) => {
  const language = isLocale(locale) ? locale : "en";
  setLocale(language, { reload: false });

  return (
    <ThemeProvider
      attribute="class"
      forcedTheme={theme === "dark" ? "dark" : "light"}
      key={language}
    >
      <SizeProvider defaultSize="compact">
        <UiLabelsProvider labels={uiLabels()}>
          <StoryContent value={children}>
            <RouterProvider router={router} />
          </StoryContent>
          <Toaster richColors />
        </UiLabelsProvider>
      </SizeProvider>
    </ThemeProvider>
  );
};
