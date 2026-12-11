import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@freenary/ui/components/breadcrumb";
import { Separator } from "@freenary/ui/components/separator";
import { SidebarTrigger } from "@freenary/ui/components/sidebar";
import { Link } from "@tanstack/react-router";

import type { NavCrumb } from "./nav-items";

export const ShellHeader = ({ trail }: { trail: readonly NavCrumb[] }) => (
  <header className="flex h-16 shrink-0 items-center gap-2 px-4 max-md:hidden">
    <SidebarTrigger className="-ms-1 max-md:hidden" size="icon" />
    <Separator
      orientation="vertical"
      className="me-2 h-4 !self-auto max-md:hidden"
    />
    <Breadcrumb>
      <BreadcrumbList>
        {trail.map(({ label, link }, depth) => (
          <BreadcrumbItem key={`${depth}-${label}`}>
            {link === undefined ? (
              <BreadcrumbPage className="max-w-64">{label}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink render={<Link {...link} />}>
                {label}
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  </header>
);
