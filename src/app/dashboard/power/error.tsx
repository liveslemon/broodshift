"use client";

import RouteErrorFallback from "@/components/sim/RouteErrorFallback";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <RouteErrorFallback error={error} retry={retry} title="Power and energy" />;
}
