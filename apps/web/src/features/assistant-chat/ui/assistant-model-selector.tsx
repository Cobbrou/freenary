import { Button } from "@freenary/ui/components/button";
import {
  CommandMenu,
  CommandMenuDialog,
  CommandMenuEmpty,
  CommandMenuInput,
  CommandMenuList,
} from "@freenary/ui/components/command-menu";
import type { CommandMenuItemData } from "@freenary/ui/components/command-menu";
import { Spinner } from "@freenary/ui/components/spinner";
import {
  RiCloseLine,
  RiCpuLine,
  RiExpandUpDownLine,
  RiServerLine,
  RiUserStarLine,
} from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { remixIcon } from "@/shared/lib/remix-icon";

import {
  BROWSER_MODELS_QUERY_KEY,
  browserModelCatalog,
  cancelBrowserModelLoad,
  loadBrowserModel,
} from "../model/browser/engine";
import { browserModelLabel } from "../model/browser/models";
import { isBrowserChoice, SERVER_MODEL } from "../model/model-choice";
import { useSubscriptionModels } from "../model/use-subscription-models";

interface AssistantModelSelectorProps {
  cancelled: boolean;
  disabled: boolean;
  loadingProgress?: number;
  onSelect: (modelId: string) => void;
  selected: string | null;
  serverModel: string | null;
  webGpu: boolean | null;
}

const MB_PER_GB = 1024;

const gigabytes = (mb: number): string =>
  new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: 1,
    style: "unit",
    unit: "gigabyte",
  }).format(mb / MB_PER_GB);

const percent = (fraction: number): string =>
  new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: 0,
    style: "percent",
  }).format(fraction);

export const AssistantModelSelector = ({
  cancelled,
  disabled,
  loadingProgress,
  onSelect,
  selected,
  serverModel,
  webGpu,
}: AssistantModelSelectorProps) => {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const focusMenuAfterCancel = useRef(false);
  const webGpuAvailable = webGpu === true;
  const catalog = useQuery({
    enabled: open && webGpuAvailable,
    queryFn: browserModelCatalog,
    queryKey: BROWSER_MODELS_QUERY_KEY,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const subscriptionModels = useSubscriptionModels(open, selected);
  const subscriptionChoices = subscriptionModels.choices;

  const pick = useCallback(
    (modelId: string) => {
      onSelect(modelId);
      setOpen(false);

      if (isBrowserChoice(modelId)) {
        void loadBrowserModel(modelId);
      }
    },
    [onSelect]
  );

  const items = useMemo<CommandMenuItemData[]>(() => {
    const rows: CommandMenuItemData[] = [];

    if (serverModel !== null) {
      rows.push({
        group: m.assistant_model_server_group(),
        icon: remixIcon(RiServerLine),
        label: serverModel,
        onSelect: () => pick(SERVER_MODEL),
        value: SERVER_MODEL,
      });
    }

    for (const choice of subscriptionChoices) {
      rows.push({
        ...choice,
        icon: remixIcon(RiUserStarLine),
        onSelect: () => pick(choice.value),
      });
    }

    if (webGpu === true && catalog.data) {
      for (const model of catalog.data) {
        rows.push({
          description: gigabytes(model.vramMb),
          group: m.assistant_model_device_group(),
          icon: remixIcon(RiCpuLine),
          keywords: [model.id],
          label: model.label,
          onSelect: () => pick(model.id),
          value: model.id,
        });
      }
    }

    return rows;
  }, [serverModel, subscriptionChoices, webGpu, catalog.data, pick]);

  const serverSelected = selected === SERVER_MODEL;
  let label: string = m.assistant_model_choose();

  if (serverSelected && serverModel !== null) {
    label = serverModel;
  } else if (subscriptionModels.selectedLabel !== null) {
    label = subscriptionModels.selectedLabel;
  } else if (isBrowserChoice(selected)) {
    label = browserModelLabel(selected);
  }

  const hasOptions =
    serverModel !== null ||
    webGpuAvailable ||
    subscriptionModels.hasSubscriptions;

  const stillDownloading = loadingProgress !== undefined;

  useEffect(() => {
    if (!stillDownloading && focusMenuAfterCancel.current) {
      focusMenuAfterCancel.current = false;
      menuButton.current?.focus();
    }
  }, [stillDownloading]);

  let announcement = "";

  if (stillDownloading) {
    announcement = m.assistant_browser_loading({ model: label });
  } else if (cancelled) {
    announcement = m.assistant_browser_cancelled({ model: label });
  }

  const loadAnnouncement = <output className="sr-only">{announcement}</output>;

  if (stillDownloading) {
    return (
      <>
        {loadAnnouncement}
        <Button disabled leadingIcon={Spinner} size="compact" variant="ghost">
          <span className="inline-flex max-w-56 items-center gap-1.5">
            <span className="min-w-0 truncate">
              {m.assistant_browser_loading({ model: label })}
            </span>
            <span className="shrink-0 tabular-nums">
              {percent(loadingProgress)}
            </span>
          </span>
        </Button>
        <Button
          aria-label={m.assistant_browser_cancel_label({ model: label })}
          leadingIcon={remixIcon(RiCloseLine)}
          onClick={() => {
            focusMenuAfterCancel.current = true;
            cancelBrowserModelLoad();
          }}
          size="compact"
          variant="ghost"
        >
          {m.assistant_browser_cancel()}
        </Button>
      </>
    );
  }

  let modelIcon = remixIcon(RiCpuLine);

  if (selected === SERVER_MODEL) {
    modelIcon = remixIcon(RiServerLine);
  } else if (subscriptionModels.selectedLabel !== null) {
    modelIcon = remixIcon(RiUserStarLine);
  }

  return (
    <>
      {loadAnnouncement}
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        leadingIcon={modelIcon}
        onClick={() => setOpen(true)}
        ref={menuButton}
        size="compact"
        trailingIcon={remixIcon(RiExpandUpDownLine)}
        variant="ghost"
      >
        <span className="block max-w-40 truncate">{label}</span>
      </Button>
      <CommandMenuDialog
        className="sm:max-w-lg"
        onOpenChange={setOpen}
        open={open}
        shortcut={null}
        title={m.assistant_model_label()}
      >
        <CommandMenu items={items}>
          <CommandMenuInput
            aria-label={m.assistant_model_search()}
            placeholder={m.assistant_model_search()}
          />
          <CommandMenuList>
            {hasOptions && (
              <CommandMenuEmpty>{m.assistant_model_none()}</CommandMenuEmpty>
            )}
            {subscriptionModels.pending && (
              <div className="text-muted-foreground flex items-center gap-2 px-2.5 py-1.5 text-xs">
                <Spinner className="size-3.5" />
                {m.assistant_model_subscription_loading()}
              </div>
            )}
            {subscriptionModels.failed && (
              <div
                className="text-destructive flex items-center gap-2 px-2.5 py-1.5 text-xs"
                role="alert"
              >
                <span>{m.assistant_model_subscription_failed()}</span>
                <Button
                  className="underline underline-offset-4"
                  onClick={() => subscriptionModels.onRetry()}
                  size="compact"
                  variant="ghost"
                >
                  {m.assistant_retry()}
                </Button>
              </div>
            )}
            {webGpuAvailable && catalog.isPending && (
              <div className="text-muted-foreground flex items-center gap-2 px-2.5 py-1.5 text-xs">
                <Spinner className="size-3.5" />
                {m.assistant_browser_catalog_loading()}
              </div>
            )}
            {webGpuAvailable && catalog.isError && (
              <div
                className="text-destructive flex items-center gap-2 px-2.5 py-1.5 text-xs"
                role="alert"
              >
                <span>{m.assistant_model_catalog_failed()}</span>
                <Button
                  className="underline underline-offset-4"
                  onClick={() => catalog.refetch()}
                  size="compact"
                  variant="ghost"
                >
                  {m.assistant_retry()}
                </Button>
              </div>
            )}
          </CommandMenuList>
        </CommandMenu>
      </CommandMenuDialog>
    </>
  );
};
