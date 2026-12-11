import { Button } from "@freenary/ui/components/button";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useMemo, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

import { SecurityApiKeyCreateDialog } from "./security-api-key-create-dialog";
import { SecurityApiKeyRow } from "./security-api-key-row";
import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import { SettingsRowList } from "./settings-row-list";
import {
  SettingsCard,
  SettingsPane,
  SettingsSection,
} from "./settings-section";

type CreateDialogProps = ComponentProps<typeof SecurityApiKeyCreateDialog>;

type ApiKey = ComponentProps<typeof SecurityApiKeyRow>["apiKey"];

interface SecurityApiKeysSectionViewProps {
  apiKeys: readonly ApiKey[] | undefined;
  isCreating: boolean;
  isLoadError: boolean;
  isPending: boolean;
  onCreate: CreateDialogProps["onCreate"];
  onRevoke: ComponentProps<typeof SecurityApiKeyRow>["onRevoke"];
  revokingId: string | null | undefined;
}

export const SecurityApiKeysSectionView = ({
  apiKeys,
  isCreating,
  isLoadError,
  isPending,
  onCreate,
  onRevoke,
  revokingId,
}: SecurityApiKeysSectionViewProps) => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const hover = useFluidHover(listRef, {
    axis: "y",
    gapClick: false,
    nearest: true,
  });

  const locale = getLocale();
  const formatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }),
    [locale]
  );

  const renderRows = () => {
    if (isPending) {
      return (
        <SettingsCard>
          <SecurityRowsSkeleton loadingLabel={m.settings_api_keys_loading()} />
        </SettingsCard>
      );
    }

    if (isLoadError || apiKeys === undefined) {
      return (
        <SettingsCard>
          <p className="text-muted-foreground">
            {m.settings_api_keys_load_error()}
          </p>
        </SettingsCard>
      );
    }

    if (apiKeys.length === 0) {
      return (
        <SettingsSection
          action={
            <Button onClick={() => setIsCreateOpen(true)} variant="secondary">
              {m.settings_api_keys_create()}
            </Button>
          }
          description={m.settings_api_keys_empty_row()}
          title={m.settings_api_keys_empty_title()}
        />
      );
    }

    return (
      <SettingsCard>
        <SettingsRowList hover={hover} ref={listRef}>
          {apiKeys.map((apiKey, index) => (
            <SecurityApiKeyRow
              apiKey={apiKey}
              formatter={formatter}
              index={index}
              isRevoking={revokingId === apiKey.id}
              key={apiKey.id}
              onRevoke={onRevoke}
              registerItem={hover.registerItem}
            />
          ))}
        </SettingsRowList>
      </SettingsCard>
    );
  };

  return (
    <SettingsPane
      action={
        isPending ||
        isLoadError ||
        apiKeys === undefined ||
        apiKeys.length === 0 ? null : (
          <Button onClick={() => setIsCreateOpen(true)} variant="tertiary">
            {m.settings_api_keys_create()}
          </Button>
        )
      }
      description={m.settings_api_keys_description()}
      title={m.settings_tab_api_keys()}
    >
      {renderRows()}

      <SecurityApiKeyCreateDialog
        isCreating={isCreating}
        onCreate={onCreate}
        onOpenChange={setIsCreateOpen}
        open={isCreateOpen}
      />
    </SettingsPane>
  );
};
