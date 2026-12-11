import { numberFormat } from "@freenary/api/lib/number-format";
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
  ChevronsUpDownIcon,
  CpuIcon,
  ServerIcon,
  UserStarIcon,
  XIcon,
} from "kubai-icons-react/line";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

import type { BrowserModel } from "../model/browser/models";
import { browserModelLabel } from "../model/browser/models";
import { isBrowserChoice, SERVER_MODEL } from "../model/model-choice";
import type { useSubscriptionModels } from "../model/use-subscription-models";

type SubscriptionModels = ReturnType<typeof useSubscriptionModels>;

export interface AssistantModelSelectorProps {
  cancelled: boolean;
  disabled: boolean;
  loadingProgress?: number;
  onSelect: (modelId: string) => void;
  selected: string | null;
  serverModel: string | null;
  webGpu: boolean | null;
}

export interface BrowserModelCatalog {
  data: BrowserModel[] | undefined;
  isError: boolean;
  isPending: boolean;
  onRetry: () => void;
}

interface AssistantModelSelectorViewProps extends Omit<
  AssistantModelSelectorProps,
  "onSelect"
> {
  browserModels: BrowserModelCatalog;
  onCancelLoad: () => void;
  onOpenChange: (open: boolean) => void;
  onPick: (modelId: string) => void;
  open: boolean;
  subscriptionModels: SubscriptionModels;
}

const MB_PER_GB = 1024;

const gigabytes = (mb: number): string =>
  numberFormat(getLocale(), {
    maximumFractionDigits: 1,
    style: "unit",
    unit: "gigabyte",
  }).format(mb / MB_PER_GB);

const percent = (fraction: number): string =>
  numberFormat(getLocale(), {
    maximumFractionDigits: 0,
    style: "percent",
  }).format(fraction);

export const AssistantModelSelectorView = ({
  browserModels: catalog,
  cancelled,
  disabled,
  loadingProgress,
  onCancelLoad,
  onOpenChange: setOpen,
  onPick,
  open,
  selected,
  serverModel,
  subscriptionModels,
  webGpu,
}: AssistantModelSelectorViewProps) => {
  const menuButton = useRef<HTMLButtonElement>(null);
  const focusMenuAfterCancel = useRef(false);
  const webGpuAvailable = webGpu === true;
  const subscriptionChoices = subscriptionModels.choices;

  const pick = useCallback(
    (modelId: string) => {
      onPick(modelId);
      setOpen(false);
    },
    [onPick, setOpen]
  );

  const items = useMemo<CommandMenuItemData[]>(() => {
    const rows: CommandMenuItemData[] = [];

    if (serverModel !== null) {
      rows.push({
        group: m.assistant_model_server_group(),
        icon: ServerIcon,
        label: serverModel,
        onSelect: () => pick(SERVER_MODEL),
        value: SERVER_MODEL,
      });
    }

    for (const choice of subscriptionChoices) {
      rows.push({
        ...choice,
        icon: UserStarIcon,
        onSelect: () => pick(choice.value),
      });
    }

    if (webGpu === true && catalog.data) {
      for (const model of catalog.data) {
        rows.push({
          description: gigabytes(model.vramMb),
          group: m.assistant_model_device_group(),
          icon: CpuIcon,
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
          leadingIcon={XIcon}
          onClick={() => {
            focusMenuAfterCancel.current = true;
            onCancelLoad();
          }}
          size="compact"
          variant="ghost"
        >
          {m.assistant_browser_cancel()}
        </Button>
      </>
    );
  }

  let modelIcon = CpuIcon;

  if (selected === SERVER_MODEL) {
    modelIcon = ServerIcon;
  } else if (subscriptionModels.selectedLabel !== null) {
    modelIcon = UserStarIcon;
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
        trailingIcon={ChevronsUpDownIcon}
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
                  onClick={() => catalog.onRetry()}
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
