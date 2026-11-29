import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section aria-busy="true" aria-describedby="devices-loading-label" className="space-y-3">
      <p id="devices-loading-label" role="status" className="text-[12px] text-muted">Loading device registry…</p>
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-72 w-full" />
    </section>
  );
}
