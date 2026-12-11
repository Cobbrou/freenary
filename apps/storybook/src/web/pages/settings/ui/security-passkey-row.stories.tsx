import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityPasskeyRow } from "@/pages/settings/ui/security-passkey-row";

import { RowList, useDateFormatter } from "../row-list";

type Passkey = ComponentProps<typeof SecurityPasskeyRow>["passkey"];

const iCloud: Passkey = {
  aaguid: "fbfc3007-154e-4ecc-8c0b-6e020557d7bd",
  backedUp: true,
  counter: 0,
  createdAt: new Date(2026, 8, 14),
  credentialID: "credential-1",
  deviceType: "multiDevice",
  id: "passkey-1",
  name: "MacBook",
  publicKey: "public-key",
  transports: "internal,hybrid",
  userId: "user-1",
};

const Row = ({
  isRemoving,
  isRenaming,
  passkey,
}: {
  isRemoving: boolean;
  isRenaming: boolean;
  passkey: Passkey;
}) => {
  const formatter = useDateFormatter();

  return (
    <RowList>
      {(registerItem) => (
        <SecurityPasskeyRow
          formatter={formatter}
          index={0}
          isRemoving={isRemoving}
          isRenaming={isRenaming}
          onRemove={fn()}
          onRename={fn()}
          passkey={passkey}
          registerItem={registerItem}
        />
      )}
    </RowList>
  );
};

const meta = preview.meta({
  args: { isRemoving: false, isRenaming: false, passkey: iCloud },
  component: Row,
  title: "App/Pages/Settings/Security passkey row",
});

export const Synced = meta.story({});

export const ThisDeviceOnly = meta.story({
  args: {
    passkey: {
      ...iCloud,
      backedUp: false,
      deviceType: "singleDevice",
      name: "YubiKey 5C",
    },
  },
});

export const Unnamed = meta.story({
  args: { passkey: { ...iCloud, name: undefined } },
});

export const Removing = meta.story({ args: { isRemoving: true } });
