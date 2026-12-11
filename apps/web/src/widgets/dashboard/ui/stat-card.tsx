import { Skeleton } from "@freenary/ui/components/skeleton";
import { Elevated } from "@freenary/ui/lib/elevated";
import { useId } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { UnconvertedNote } from "@/shared/ui/unconverted-note";

import type { StatValue } from "../model/stat-values";
import type { WidgetQuery } from "../model/widget-query";
import { HeadlineAmount, WidgetCaption, WidgetError } from "./widget-card";

interface StatCardProps {
  errorMessage: string;
  label: string;
  query: WidgetQuery<StatValue | null>;
}

export const StatCard = ({ errorMessage, label, query }: StatCardProps) => {
  const labelId = useId();

  let body: ReactNode = null;

  if (query.isPending) {
    body = (
      <div aria-busy="true" className="flex flex-col gap-2">
        <output className="sr-only">{m.widget_stat_loading({ label })}</output>
        <div aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-44 max-w-full" />
        </div>
      </div>
    );
  } else if (query.isError) {
    body = (
      <WidgetError
        isRetrying={query.isRetrying}
        message={errorMessage}
        onRetry={query.handleRetry}
      />
    );
  } else if (query.data === null) {
    body = <WidgetCaption>{m.widget_stat_unavailable()}</WidgetCaption>;
  } else if (query.data) {
    body = (
      <div className="flex flex-col gap-1">
        <HeadlineAmount>{query.data.value}</HeadlineAmount>
        <WidgetCaption tone={query.data.tone}>
          {query.data.caption}
        </WidgetCaption>
        {query.data.unconverted ? (
          <UnconvertedNote counts={query.data.unconverted} />
        ) : null}
      </div>
    );
  }

  return (
    <Elevated className="h-full min-w-0 rounded-xl" offset={1}>
      <section
        aria-labelledby={labelId}
        className="bg-card text-card-foreground flex h-full flex-col gap-2 rounded-xl border p-4"
      >
        <h3 className="text-muted-foreground text-sm" id={labelId}>
          {label}
        </h3>
        {body}
      </section>
    </Elevated>
  );
};
