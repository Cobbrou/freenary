import { Button } from "@freenary/ui/components/button";
import { MobileDrawer } from "@freenary/ui/components/mobile-drawer";
import { useState } from "react";

import preview from "#.storybook/preview";

const MoreSheet = ({ initiallyOpen }: { initiallyOpen: boolean }) => {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <>
      <Button onClick={() => setOpen(true)} variant="tertiary">
        More
      </Button>
      <MobileDrawer onClose={() => setOpen(false)} open={open}>
        <nav className="flex flex-col gap-1 p-4 text-sm">
          <span>Goals</span>
          <span>Wealth</span>
          <span>Settings</span>
        </nav>
      </MobileDrawer>
    </>
  );
};

const meta = preview.meta({
  args: { initiallyOpen: true },
  component: MoreSheet,
  globals: { viewport: { value: "mobile1" } },
  title: "Organisms/Mobile drawer",
});

export const Open = meta.story({});

export const Closed = meta.story({ args: { initiallyOpen: false } });
