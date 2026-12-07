import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import { useQuery } from "@tanstack/react-query";

import { BankConnectionPanel } from "@/features/bank-connection";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { authClient } from "@/shared/auth";

const NO_COUNTRIES: readonly string[] = [];

export const ConnectBankDialog = () => {
  const { data: session } = authClient.useSession();
  const banksQuery = useQuery(
    orpc.bankConnection.listInstitutions.queryOptions()
  );

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button className="pointer-coarse:min-h-11" variant="secondary">
            {m.settings_bank_accounts_connect()}
          </Button>
        }
      />
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{m.settings_bank_accounts_connect()}</DialogTitle>
          <DialogDescription>
            {m.settings_bank_accounts_connect_description()}
          </DialogDescription>
        </DialogHeader>
        <BankConnectionPanel
          banks={banksQuery.data?.banks ?? []}
          isBanksError={banksQuery.isError}
          isBanksPending={banksQuery.isPending}
          returnTo="settings"
          taxCountries={session?.user.taxCountries ?? NO_COUNTRIES}
        />
      </DialogContent>
    </Dialog>
  );
};
