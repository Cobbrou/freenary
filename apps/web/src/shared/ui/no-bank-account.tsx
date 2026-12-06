import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { Link } from "@tanstack/react-router";
import { WalletIcon } from "kubai-icons-react/line";

interface NoBankAccountProps {
  actionLabel: string;
  description: string;
  title: string;
}

export const NoBankAccount = ({
  actionLabel,
  description,
  title,
}: NoBankAccountProps) => (
  <div className="flex flex-1 flex-col items-center justify-center p-4">
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <WalletIcon />
        </EmptyMedia>
        <EmptyTitle>
          <h1>{title}</h1>
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <Button asChild>
        <Link search={{ section: "bank-accounts" }} to="/settings">
          {actionLabel}
        </Link>
      </Button>
    </Empty>
  </div>
);
