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
import { createContext, use, useMemo } from "react";
import type { ReactNode } from "react";

import { uiLabels } from "@/app/ui-labels";
import { isLocale, setLocale } from "@/paraglide/runtime.js";

const StoryContent = createContext<ReactNode>(null);

const StoryOutlet = () => use(StoryContent);

const StoryRouter = ({
  children,
  path,
}: {
  children: ReactNode;
  path: string;
}) => {
  const router = useMemo(
    () =>
      createRouter({
        history: createMemoryHistory({ initialEntries: [path] }),
        routeTree: createRootRoute({ component: StoryOutlet }),
      }),
    [path]
  );

  return (
    <StoryContent value={children}>
      <RouterProvider router={router} />
    </StoryContent>
  );
};

export const StoryProviders = ({
  children,
  locale,
  path,
  theme,
}: {
  children: ReactNode;
  locale: unknown;
  path: unknown;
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
          <StoryRouter path={path === undefined ? "/" : String(path)}>
            {children}
          </StoryRouter>
          <Toaster richColors />
        </UiLabelsProvider>
      </SizeProvider>
    </ThemeProvider>
  );
};
