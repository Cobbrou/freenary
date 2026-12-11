import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@freenary/ui/components/context-menu";
import { MenuItem } from "@freenary/ui/components/menu-item";

import preview from "#.storybook/preview";

const TransactionContextMenu = () => (
  <ContextMenu>
    <ContextMenuTrigger className="border-border text-muted-foreground flex h-32 w-72 items-center justify-center rounded-lg border border-dashed text-sm">
      Right-click this transaction
    </ContextMenuTrigger>
    <ContextMenuContent className="min-w-48">
      <MenuItem index={0} label="Change category" />
      <MenuItem index={1} label="Split" />
      <MenuItem destructive index={2} label="Exclude from budget" />
    </ContextMenuContent>
  </ContextMenu>
);

const meta = preview.meta({
  component: ContextMenu,
  title: "Molecules/Context menu",
});

export const Default = meta.story({ render: TransactionContextMenu });

export const Opened = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: "[MouseRight]",
      target: canvas.getByText("Right-click this transaction"),
    });
  },
  render: TransactionContextMenu,
});
