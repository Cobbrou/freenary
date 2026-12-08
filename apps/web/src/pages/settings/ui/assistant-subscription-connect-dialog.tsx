import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { ExternalLinkIcon } from "kubai-icons-react/line";
import { useId, useState } from "react";

import { SUBSCRIPTION_PROVIDER_NAMES } from "@/entities/assistant-subscription";
import type { SubscriptionProviderId } from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";
import { useValueWhileOpen } from "@/shared/lib/use-value-while-open";

import { connectionErrorMessage } from "../model/subscription-error-message";
import { useSubscriptionConnection } from "../model/use-subscription-connection";

interface SubscriptionConnectDialogProps {
  authorizationUrl: string | null;
  onOpenChange: (open: boolean) => void;
  provider: SubscriptionProviderId;
}

interface ConnectStepsProps {
  authorizationUrl: string;
  onClose: () => void;
  provider: SubscriptionProviderId;
}

const PASTE_INSTRUCTIONS = {
  anthropic: {
    label: m.assistant_subscription_paste_label_anthropic,
    steps: m.assistant_subscription_steps_anthropic,
  },
  openai: {
    label: m.assistant_subscription_paste_label_openai,
    steps: m.assistant_subscription_steps_openai,
  },
} satisfies Record<
  SubscriptionProviderId,
  { label: () => string; steps: () => string }
>;

const MAX_PASTED_CHARS = 8192;

const ConnectSteps = ({
  authorizationUrl,
  onClose,
  provider,
}: ConnectStepsProps) => {
  const pastedId = useId();
  const company = SUBSCRIPTION_PROVIDER_NAMES[provider].company();
  const product = SUBSCRIPTION_PROVIDER_NAMES[provider].product();
  const instructions = PASTE_INSTRUCTIONS[provider];
  const { complete } = useSubscriptionConnection(provider);
  const [pasted, setPasted] = useState("");

  const finish = () => {
    complete.mutate(
      { pasted: pasted.trim(), provider },
      { onSuccess: onClose }
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {m.assistant_subscription_dialog_title({ product })}
        </DialogTitle>
        <DialogDescription>{instructions.steps()}</DialogDescription>
      </DialogHeader>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          finish();
        }}
      >
        <FieldGroup>
          <a
            className="text-foreground inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"
            href={authorizationUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            {m.assistant_subscription_open_page({ company })}
            <ExternalLinkIcon
              aria-hidden="true"
              className="size-3.5 shrink-0"
            />
            <span className="sr-only">{m.update_banner_new_tab()}</span>
          </a>

          <Field data-invalid={complete.isError}>
            <FieldLabel htmlFor={pastedId}>{instructions.label()}</FieldLabel>
            <Input
              aria-invalid={complete.isError}
              autoComplete="off"
              id={pastedId}
              maxLength={MAX_PASTED_CHARS}
              onChange={(event) => setPasted(event.target.value)}
              spellCheck={false}
              value={pasted}
            />
            {complete.error ? (
              <FieldError>{connectionErrorMessage(complete.error)}</FieldError>
            ) : null}
          </Field>

          <DialogFooter>
            <Button onClick={onClose} type="button" variant="ghost">
              {m.settings_cancel()}
            </Button>
            <Button
              disabled={pasted.trim().length === 0}
              loading={complete.isPending}
              type="submit"
            >
              {m.assistant_subscription_finish()}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  );
};

export const SubscriptionConnectDialog = ({
  authorizationUrl,
  onOpenChange,
  provider,
}: SubscriptionConnectDialogProps) => {
  const open = authorizationUrl !== null;
  const shownUrl = useValueWhileOpen(authorizationUrl, open);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent size="sm">
        {shownUrl === null ? null : (
          <ConnectSteps
            authorizationUrl={shownUrl}
            onClose={() => onOpenChange(false)}
            provider={provider}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
