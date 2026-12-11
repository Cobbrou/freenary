import { Button } from "@freenary/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@freenary/ui/components/drawer";

import preview from "#.storybook/preview";

const ToCheckDrawer = ({
  defaultOpen,
  showSwipeHandle,
}: {
  defaultOpen?: boolean;
  showSwipeHandle?: boolean;
}) => (
  <Drawer defaultOpen={defaultOpen} showSwipeHandle={showSwipeHandle}>
    <DrawerTrigger render={<Button variant="tertiary" />}>
      3 to check
    </DrawerTrigger>
    <DrawerContent className="w-full sm:max-w-150">
      <DrawerHeader>
        <DrawerTitle>Transactions to check</DrawerTitle>
        <DrawerDescription>
          Freenary wasn’t sure how to file these.
        </DrawerDescription>
      </DrawerHeader>
      <ul className="flex flex-col gap-2 px-5 text-sm">
        <li>SNCF Connect · €64.00</li>
        <li>Amazon Marketplace · €23.99</li>
        <li>Transfer from M. Dupont · €150.00</li>
      </ul>
      <DrawerFooter>
        <DrawerClose render={<Button variant="secondary" />}>Done</DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
);

const meta = preview.meta({
  component: ToCheckDrawer,
  title: "Organisms/Drawer",
});

export const Closed = meta.story({});

export const Open = meta.story({ args: { defaultOpen: true } });

export const WithSwipeHandle = meta.story({
  args: { defaultOpen: true, showSwipeHandle: true },
});
