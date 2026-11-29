import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section aria-busy="true" aria-describedby="water-loading-label" className="space-y-3">
      <p id="water-loading-label" role="status" className="text-[12px] text-muted">Loading water and feed dashboard…</p>
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-40 w-full" />
    </section>
  );
}
