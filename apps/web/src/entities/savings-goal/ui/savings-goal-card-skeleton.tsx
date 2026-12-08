import { Skeleton } from "@freenary/ui/components/skeleton";

export const SavingsGoalCardSkeleton = () => (
  <div
    aria-hidden="true"
    className="bg-card flex flex-col gap-3 rounded-xl border p-4 shadow-xs"
  >
    <div className="flex flex-col gap-1">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-3 w-40" />
    </div>
    <Skeleton className="h-1.5 w-full" />
    <Skeleton className="h-3 w-24" />
  </div>
);
