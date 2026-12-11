import preview from "#.storybook/preview";
import { UpdateBanner } from "@/app/shell/update-banner";
import { safeLocalStorage } from "@/shared/lib/browser";

const SEEN_KEY = "freenary.update.seen";
const DISMISSED_KEY = "freenary.update.dismissed";

const rememberVersions = (seen: string | null) => () => {
  safeLocalStorage.removeItem(DISMISSED_KEY);

  if (seen === null) {
    safeLocalStorage.removeItem(SEEN_KEY);
  } else {
    safeLocalStorage.setItem(SEEN_KEY, seen);
  }

  return () => {
    safeLocalStorage.removeItem(SEEN_KEY);
    safeLocalStorage.removeItem(DISMISSED_KEY);
  };
};

const meta = preview.meta({
  args: { current: "1.4.0", latest: "1.5.0" },
  component: UpdateBanner,
  parameters: { layout: "fullscreen" },
  title: "App/Shell/Update banner",
});

export const UpdateAvailable = meta.story({
  beforeEach: rememberVersions("1.4.0"),
});

export const JustUpdated = meta.story({
  args: { latest: "1.4.0" },
  beforeEach: rememberVersions("1.3.0"),
});

export const UpToDate = meta.story({
  args: { latest: "1.4.0" },
  beforeEach: rememberVersions("1.4.0"),
});
