import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@freenary/ui/components/select";
import { RiBrainLine } from "@remixicon/react";

import type { ReasoningEffort } from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";
import { remixIcon } from "@/shared/lib/remix-icon";

interface AssistantEffortSelectorProps {
  disabled: boolean;
  effort: ReasoningEffort | null;
  efforts: readonly ReasoningEffort[];
  onSelect: (effort: ReasoningEffort) => void;
}

const EFFORT_LABELS = {
  high: m.assistant_effort_high,
  low: m.assistant_effort_low,
  max: m.assistant_effort_max,
  medium: m.assistant_effort_medium,
  minimal: m.assistant_effort_minimal,
  none: m.assistant_effort_none,
  xhigh: m.assistant_effort_xhigh,
} satisfies Record<ReasoningEffort, () => string>;

export const AssistantEffortSelector = ({
  disabled,
  effort,
  efforts,
  onSelect,
}: AssistantEffortSelectorProps) => {
  if (efforts.length === 0) {
    return null;
  }

  return (
    <Select
      disabled={disabled}
      onValueChange={(value) => {
        const chosen = efforts.find((candidate) => candidate === value);

        if (chosen !== undefined) {
          onSelect(chosen);
        }
      }}
      size="compact"
      value={effort ?? ""}
    >
      <SelectTrigger
        aria-label={m.assistant_effort_label()}
        className="min-w-0"
        icon={remixIcon(RiBrainLine)}
        placeholder={m.assistant_effort_label()}
        variant="borderless"
      />
      <SelectContent>
        <SelectGroup>
          {efforts.map((option, position) => (
            <SelectItem index={position} key={option} value={option}>
              {EFFORT_LABELS[option]()}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
