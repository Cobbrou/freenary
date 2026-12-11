import { Elevated } from "@freenary/ui/lib/elevated";
import { cn } from "@freenary/ui/lib/utils";
import type * as React from "react";
import { createContext, useContext, useId } from "react";

interface SettingsHeadingProps {
  action?: React.ReactNode;
  children?: React.ReactNode;
  description?: string;
  title: string;
}

export const SETTINGS_BLEED = "-mx-3";

const SETTINGS_PROSE = "text-[length:var(--fs-body,13px)] leading-normal";

const HEADER_ROW = "flex flex-wrap items-start justify-between gap-x-6 gap-y-3";

const HEADER_TEXT = "flex max-w-prose min-w-0 flex-1 basis-64 flex-col";

const ROWS_ON_THE_HEADING_EDGE =
  "[&_[data-slot=item]:not([data-variant=muted])]:px-0 [&>div]:px-0 [&>p]:px-0";

const TOUCH_TARGETS =
  "pointer-coarse:[&_button]:min-h-11 pointer-coarse:[&_button]:min-w-11";

type HeadingLevel = 2 | 3 | 4;

const HeadingLevelContext = createContext<HeadingLevel>(2);

const InCardContext = createContext(false);

export const SettingsCard = ({ children }: { children: React.ReactNode }) => (
  <Elevated className="min-w-0 rounded-xl" offset={1}>
    <div
      className={cn(
        "flex flex-col gap-3 p-4 [&>*:empty:not([data-slot=skeleton])]:hidden",
        SETTINGS_PROSE
      )}
    >
      <InCardContext value>{children}</InCardContext>
    </div>
  </Elevated>
);

const SECTION_BODY =
  "flex flex-col gap-3 [&:not(:has(>:not(:empty),>[data-slot=skeleton]))]:hidden [&>*:empty:not([data-slot=skeleton])]:hidden";

const HEADINGS = { 2: "h2", 3: "h3", 4: "h4" } as const;

const deeper = (level: HeadingLevel): HeadingLevel => (level === 2 ? 3 : 4);

interface SettingsPageHeaderProps {
  children: React.ReactNode;
  description: string;
  title: string;
}

export const SettingsPageHeader = ({
  children,
  description,
  title,
}: SettingsPageHeaderProps) => {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-10"
    >
      <div className="flex max-w-prose min-w-0 flex-col gap-1">
        <h2
          className="font-heading text-xl font-semibold tracking-tight text-balance"
          id={headingId}
        >
          {title}
        </h2>
        <p className={cn("text-muted-foreground text-pretty", SETTINGS_PROSE)}>
          {description}
        </p>
      </div>
      <HeadingLevelContext value={3}>{children}</HeadingLevelContext>
    </section>
  );
};

export const SettingsPane = ({
  action,
  children,
  description,
  groups,
  title,
}: SettingsHeadingProps & { groups?: React.ReactNode }) => {
  const headingId = useId();
  const level = useContext(HeadingLevelContext);
  const Heading = HEADINGS[level];
  const childLevel = deeper(level);

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-3"
    >
      <div className={HEADER_ROW}>
        <div className={cn(HEADER_TEXT, "gap-1")}>
          <Heading
            className={cn(
              "font-heading font-semibold tracking-tight text-balance",
              level === 2 ? "text-lg" : "text-base"
            )}
            id={headingId}
          >
            {title}
          </Heading>
          {description ? (
            <p
              className={cn(
                "text-muted-foreground text-pretty",
                SETTINGS_PROSE
              )}
            >
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="flex shrink-0 gap-2">{action}</div> : null}
      </div>

      <HeadingLevelContext value={childLevel}>
        {children ? (
          <div className="flex flex-col gap-3">{children}</div>
        ) : null}
        {groups ? (
          <div className="mt-7 flex flex-col gap-10">{groups}</div>
        ) : null}
      </HeadingLevelContext>
    </section>
  );
};

export const SettingsSection = ({
  action,
  children,
  description,
  title,
}: SettingsHeadingProps) => {
  const headingId = useId();
  const Heading = HEADINGS[useContext(HeadingLevelContext)];
  const isInCard = useContext(InCardContext);

  const section = (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className={HEADER_ROW}>
        <div className={cn(HEADER_TEXT, "gap-0.5")}>
          <Heading className="text-sm font-semibold" id={headingId}>
            {title}
          </Heading>
          {description ? (
            <p
              className={cn(
                "text-muted-foreground text-pretty",
                SETTINGS_PROSE
              )}
            >
              {description}
            </p>
          ) : null}
        </div>
        {action ? (
          <div className="flex min-h-7 shrink-0 flex-wrap items-center gap-2">
            {action}
          </div>
        ) : null}
      </div>

      {children ? (
        <div className={cn(SECTION_BODY, SETTINGS_PROSE)}>{children}</div>
      ) : null}
    </section>
  );

  return isInCard ? section : <SettingsCard>{section}</SettingsCard>;
};

export const SettingsList = ({ children }: { children: React.ReactNode }) => (
  <div className={cn(ROWS_ON_THE_HEADING_EDGE, TOUCH_TARGETS)}>{children}</div>
);
