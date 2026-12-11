import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { SettingsRowList } from "@/pages/settings/ui/settings-row-list";

export const RowList = ({
  children,
}: {
  children: (
    registerItem: (index: number, element: HTMLElement | null) => void
  ) => ReactNode;
}) => {
  const listRef = useRef<HTMLUListElement>(null);
  const hover = useFluidHover(listRef, {
    axis: "y",
    gapClick: false,
    nearest: true,
  });

  return (
    <div className="w-144 px-3">
      <SettingsRowList hover={hover} ref={listRef}>
        {children(hover.registerItem)}
      </SettingsRowList>
    </div>
  );
};

export const useDateFormatter = () =>
  useMemo(() => new Intl.DateTimeFormat("en", { dateStyle: "medium" }), []);
