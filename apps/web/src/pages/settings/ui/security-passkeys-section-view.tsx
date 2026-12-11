import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useMemo, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

import { SecurityPasskeyNameDialog } from "./security-passkey-name-dialog";
import { SecurityPasskeyRow } from "./security-passkey-row";
import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import { SettingsRowList } from "./settings-row-list";
import { SettingsSection } from "./settings-section";

type PasskeyRowProps = ComponentProps<typeof SecurityPasskeyRow>;

interface SecurityPasskeysSectionViewProps {
  isAdding: boolean;
  isLoadError: boolean;
  isPending: boolean;
  isWebAuthnSupported: boolean | null;
  onAdd: ComponentProps<typeof SecurityPasskeyNameDialog>["onSubmit"];
  onRemove: PasskeyRowProps["onRemove"];
  onRename: PasskeyRowProps["onRename"];
  passkeys: readonly PasskeyRowProps["passkey"][] | null | undefined;
  removingId: string | null | undefined;
  renamingId: string | null | undefined;
}

export const SecurityPasskeysSectionView = ({
  isAdding,
  isLoadError,
  isPending,
  isWebAuthnSupported,
  onAdd: add,
  onRemove: remove,
  onRename: rename,
  passkeys,
  removingId,
  renamingId,
}: SecurityPasskeysSectionViewProps) => {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const { control } = useSize();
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

  const isResolving = isPending || isWebAuthnSupported === null;

  const renderRows = () => {
    if (isResolving) {
      return (
        <SecurityRowsSkeleton loadingLabel={m.settings_passkeys_loading()} />
      );
    }

    if (isLoadError) {
      return (
        <p className="text-muted-foreground">
          {m.settings_passkeys_load_error()}
        </p>
      );
    }

    return (
      <>
        {isWebAuthnSupported === false && (
          <p className="text-muted-foreground">
            {m.settings_passkeys_unavailable()}
          </p>
        )}

        {passkeys === null ||
        passkeys === undefined ||
        passkeys.length === 0 ? null : (
          <SettingsRowList hover={hover} ref={listRef}>
            {passkeys.map((passkey, index) => (
              <SecurityPasskeyRow
                formatter={formatter}
                index={index}
                isRemoving={removingId === passkey.id}
                isRenaming={renamingId === passkey.id}
                key={passkey.id}
                onRemove={remove}
                onRename={rename}
                passkey={passkey}
                registerItem={hover.registerItem}
              />
            ))}
          </SettingsRowList>
        )}
      </>
    );
  };

  const renderAction = () => {
    if (isResolving) {
      return (
        <Skeleton
          aria-hidden="true"
          className={cn("w-28 rounded-md", control)}
        />
      );
    }

    if (isWebAuthnSupported === false) {
      return null;
    }

    return (
      <Button
        loading={isAdding}
        onClick={() => setIsAddOpen(true)}
        variant="secondary"
      >
        {m.settings_passkeys_add()}
      </Button>
    );
  };

  return (
    <SettingsSection
      action={renderAction()}
      description={
        passkeys === null || passkeys === undefined || passkeys.length === 0
          ? m.settings_passkeys_none_description()
          : m.settings_passkeys_description()
      }
      title={m.settings_passkeys_title()}
    >
      {renderRows()}

      <SecurityPasskeyNameDialog
        confirmLabel={m.settings_passkeys_add_confirm()}
        defaultName={m.settings_passkeys_default_name()}
        description={m.settings_passkeys_add_description()}
        onOpenChange={setIsAddOpen}
        onSubmit={add}
        open={isAddOpen}
        title={m.settings_passkeys_add_title()}
      />
    </SettingsSection>
  );
};
