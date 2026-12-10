import {
  Banner,
  BannerAction,
  BannerActions,
  BannerTitle,
} from "@freenary/ui/components/banner";
import { ExternalLinkIcon } from "kubai-icons-react/line";
import type { RefObject } from "react";
import { useId, useLayoutEffect, useRef } from "react";

import { m } from "@/paraglide/messages.js";
import { releaseNotesUrl, updateGuideUrl } from "@/shared/config";

import {
  dismissUpdate,
  isBannerShown,
  useDismissedUpdate,
} from "./update-dismissal";
import { markVersionSeen, useUpdatedVersion } from "./update-seen";

const NewTabLink = ({
  href,
  label,
  onOpen,
  variant,
}: {
  href: string;
  label: string;
  onOpen?: () => void;
  variant: "secondary" | "ghost";
}) => (
  <BannerAction
    external
    href={href}
    onClick={onOpen}
    trailingIcon={ExternalLinkIcon}
    variant={variant}
  >
    {label}
    <span className="sr-only">{m.update_banner_new_tab()}</span>
  </BannerAction>
);

const CONTENT_HEADER_CONTROL = "main > header button, main > header a";

const focusPastTheBanner = (banner: HTMLElement | null) => {
  const next = banner?.parentElement?.querySelector<HTMLElement>(
    CONTENT_HEADER_CONTROL
  );

  next?.focus();
};

const BANNER_HEIGHT_VARIABLE = "--update-banner-height";

const usePublishedHeight = (banner: RefObject<HTMLElement | null>): void => {
  useLayoutEffect(() => {
    const element = banner.current;
    const root = document.documentElement;

    if (element === null) {
      return;
    }

    const publish = () => {
      root.style.setProperty(
        BANNER_HEIGHT_VARIABLE,
        `${element.getBoundingClientRect().height}px`
      );
    };

    publish();

    const observer = new ResizeObserver(publish);

    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.removeProperty(BANNER_HEIGHT_VARIABLE);
    };
  }, [banner]);
};

interface NoticeProps {
  version: string | null;
  onClose: (close: () => void) => void;
}

const AvailableNotice = ({ version, onClose }: NoticeProps) => {
  const headingId = useId();
  const shown = version ?? "";

  return (
    <Banner
      aria-labelledby={headingId}
      dismissLabel={m.update_banner_dismiss({ version: shown })}
      dismissible
      onDismiss={() => {
        onClose(() => {
          dismissUpdate(shown);
        });
      }}
      open={version !== null}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Banner renders its own <div>, and a named region keeps the notice from being announced as a live status on every page load.
      role="region"
      size="compact"
      variant="fixed"
    >
      <BannerTitle id={headingId}>
        {m.update_banner_title({ version: shown })}
      </BannerTitle>
      <BannerActions>
        <NewTabLink
          href={releaseNotesUrl(shown)}
          label={m.account_menu_update_release_notes()}
          variant="secondary"
        />
        <NewTabLink
          href={updateGuideUrl()}
          label={m.account_menu_update_guide()}
          variant="ghost"
        />
      </BannerActions>
    </Banner>
  );
};

const UpdatedNotice = ({ version, onClose }: NoticeProps) => {
  const headingId = useId();
  const shown = version ?? "";
  const markSeen = () => {
    onClose(() => {
      markVersionSeen(shown);
    });
  };

  return (
    <Banner
      aria-labelledby={headingId}
      dismissLabel={m.updated_banner_dismiss({ version: shown })}
      dismissible
      onDismiss={markSeen}
      open={version !== null}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Banner renders its own <div>, and a named region keeps the notice from being announced as a live status on every page load.
      role="region"
      size="compact"
      variant="fixed"
    >
      <BannerTitle id={headingId}>
        {m.updated_banner_title({ version: shown })}
      </BannerTitle>
      <BannerActions>
        <NewTabLink
          href={releaseNotesUrl(shown)}
          label={m.updated_banner_whats_new()}
          onOpen={markSeen}
          variant="secondary"
        />
      </BannerActions>
    </Banner>
  );
};

export const UpdateBanner = ({
  current,
  latest,
}: {
  current: string | null;
  latest: string | null;
}) => {
  const dismissed = useDismissedUpdate();
  const updated = useUpdatedVersion(current);
  const available =
    updated === null && isBannerShown(latest, dismissed) ? latest : null;

  const region = useRef<HTMLDivElement>(null);

  usePublishedHeight(region);

  const onClose = (close: () => void) => {
    focusPastTheBanner(region.current);
    close();
  };

  return (
    <div className="shrink-0 md:sticky md:top-0 md:z-30" ref={region}>
      <UpdatedNotice onClose={onClose} version={updated} />
      <AvailableNotice onClose={onClose} version={available} />
    </div>
  );
};
