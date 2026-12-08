import { Badge } from "@freenary/ui/components/badge";
import { Button } from "@freenary/ui/components/button";
import { FluidHoverHighlight } from "@freenary/ui/components/fluid-hover-highlight";
import { InputField, InputGroup } from "@freenary/ui/components/input-group";
import {
  useFluidHover,
  useRegisterFluidHoverItem,
} from "@freenary/ui/hooks/use-fluid-hover";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { spring } from "@freenary/ui/lib/springs";
import { cn } from "@freenary/ui/lib/utils";
import { XIcon } from "kubai-icons-react/line";
import { useRef } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import { ValueTabs } from "../value-tabs";
import { useSettledText } from "./use-settled-text";

interface ChipPosition {
  index: number;
  registerItem: (index: number, element: HTMLElement | null) => void;
}

export const PRESS_MOTION = {
  transition: spring.fast,
  whileTap: { scale: 0.96 },
} as const;

export const ListFilterBar = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2">{children}</div>
);

export const ListSearchInput = ({
  onChange,
  placeholder,
  value,
}: {
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) => {
  const { draft, setDraft } = useSettledText(value, onChange);
  const SearchIcon = useIcon("search");

  return (
    <InputGroup className="w-auto min-w-40 flex-1">
      <InputField
        icon={SearchIcon}
        index={0}
        label={placeholder}
        labelHidden
        onChange={setDraft}
        placeholder={placeholder}
        type="search"
        value={draft}
      />
    </InputGroup>
  );
};

export const ListSortToggle = <T extends string>({
  label,
  onChange,
  onIntent,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  onIntent?: (value: T) => void;
  options: readonly { label: string; value: T }[];
  value: T;
}) => (
  <ValueTabs
    label={label}
    onChange={onChange}
    onIntent={onIntent}
    options={options}
    value={value}
  />
);

export const ListFilterChips = ({
  children,
}: {
  children: (position: (index: number) => ChipPosition) => ReactNode;
}) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const hover = useFluidHover(stripRef, { axis: "x", nearest: true });

  return (
    <div
      className="relative flex flex-wrap items-center gap-1.5"
      ref={stripRef}
      {...hover.handlers}
    >
      <FluidHoverHighlight className="rounded-lg" hover={hover} />
      {children((index) => ({ index, registerItem: hover.registerItem }))}
    </div>
  );
};

export const ListFilterChip = ({
  icon,
  label,
  onRemove,
  position,
  truncate = false,
}: {
  icon?: ReactNode;
  label: string;
  onRemove: () => void;
  position: ChipPosition;
  truncate?: boolean;
}) => {
  const badgeRef = useRef<HTMLSpanElement>(null);

  useRegisterFluidHoverItem(position.registerItem, position.index, badgeRef);

  return (
    <button
      aria-label={m.budget_filter_remove({ label })}
      className="group contents cursor-pointer select-none"
      onClick={onRemove}
      type="button"
    >
      <Badge
        className={cn(
          "group-focus-visible:ring-1 group-focus-visible:ring-[color:var(--focus-ring,#6B97FF)]",
          truncate && "max-w-48"
        )}
        ref={badgeRef}
        variant="dot"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {icon && <span className="flex shrink-0 items-center">{icon}</span>}
          {truncate ? <span className="min-w-0 truncate">{label}</span> : label}
          <XIcon className="size-3.5 shrink-0" />
        </span>
      </Badge>
    </button>
  );
};

export const ClearFiltersButton = ({ onClear }: { onClear: () => void }) => (
  <Button onClick={onClear} variant="ghost">
    {m.budget_filter_clear_all()}
  </Button>
);
