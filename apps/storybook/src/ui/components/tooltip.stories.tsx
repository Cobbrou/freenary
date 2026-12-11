import { Button } from "@freenary/ui/components/button";
import { Tooltip, TooltipGroup } from "@freenary/ui/components/tooltip";
import { defaultIcons } from "@freenary/ui/lib/icon-context";

import preview from "#.storybook/preview";

const SyncIcon = defaultIcons["arrow-down"];
const SettingsIcon = defaultIcons.settings;
const SearchIcon = defaultIcons.search;

const meta = preview.meta({
  args: {
    children: (
      <Button aria-label="Sync accounts" size="icon" variant="ghost">
        <SyncIcon />
      </Button>
    ),
    content: "Sync accounts",
  },
  component: Tooltip,
  title: "Molecules/Tooltip",
});

export const Default = meta.story({});

export const WithShortcut = meta.story({ args: { shortcut: "⌘K" } });

export const Below = meta.story({ args: { side: "bottom" } });

export const Group = meta.story({
  render: () => (
    <TooltipGroup>
      <div className="flex gap-1">
        <Tooltip content="Search">
          <Button aria-label="Search" size="icon" variant="ghost">
            <SearchIcon />
          </Button>
        </Tooltip>
        <Tooltip content="Sync accounts">
          <Button aria-label="Sync accounts" size="icon" variant="ghost">
            <SyncIcon />
          </Button>
        </Tooltip>
        <Tooltip content="Settings">
          <Button aria-label="Settings" size="icon" variant="ghost">
            <SettingsIcon />
          </Button>
        </Tooltip>
      </div>
    </TooltipGroup>
  ),
});
