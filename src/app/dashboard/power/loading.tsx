import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section aria-busy="true" aria-describedby="power-loading-label" className="space-y-3">
      <p id="power-loading-label" role="status" className="text-[12px] text-muted">Loading power and energy dashboard…</p>
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </section>
  );
}
