import { Button } from "@freenary/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@freenary/ui/components/drawer";
import { useSidebar } from "@freenary/ui/components/sidebar";
import { useRouter } from "@tanstack/react-router";
import { PanelLeftOpenIcon, XIcon } from "kubai-icons-react/line";
import { useEffect, useState } from "react";
import type { ComponentProps } from "react";

import { m } from "@/paraglide/messages.js";

import { ChatList } from "./chat-list";

export const ChatHistoryMenu = (props: ComponentProps<typeof ChatList>) => {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const [open, setOpen] = useState(false);

  useEffect(
    () => router.subscribe("onBeforeNavigate", () => setOpen(false)),
    [router]
  );

  return (
    <Drawer
      onOpenChange={setOpen}
      open={isMobile && open}
      swipeDirection="left"
    >
      <DrawerTrigger
        render={
          <Button
            aria-label={m.ask_history_open()}
            className="-ms-2"
            size="icon"
            variant="ghost"
          />
        }
      >
        <PanelLeftOpenIcon />
      </DrawerTrigger>
      <DrawerContent>
        <header className="flex shrink-0 items-center justify-between gap-2 ps-4 pe-2 pt-2">
          <DrawerTitle className="text-base font-semibold">
            {m.ask_history_label()}
          </DrawerTitle>
          <DrawerClose
            render={
              <Button aria-label={m.ui_close()} size="icon" variant="ghost" />
            }
          >
            <XIcon />
          </DrawerClose>
        </header>
        <nav
          aria-label={m.ask_history_label()}
          className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-4"
        >
          <ChatList {...props} />
        </nav>
      </DrawerContent>
    </Drawer>
  );
};
