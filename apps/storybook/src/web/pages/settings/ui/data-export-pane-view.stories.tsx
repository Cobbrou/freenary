import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { DataExportPaneView } from "@/pages/settings/ui/data-export-pane-view";

const meta = preview.meta({
  args: { isDownloading: false, onDownload: fn() },
  component: DataExportPaneView,
  title: "App/Pages/Settings/Data export pane",
});

export const Ready = meta.story({});

export const Downloading = meta.story({ args: { isDownloading: true } });
