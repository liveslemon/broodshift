"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RouteErrorFallback({
  error,
  retry,
  title,
}: {
  error: unknown;
  retry: () => void;
  title: string;
}) {
  useEffect(() => {
    console.error("Operational dashboard failed to render:", error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <Card role="alert" className="border-danger/30">
      <CardHeader>
        <CardTitle>{title} is unavailable</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-[12px] text-muted">
          This dashboard could not be displayed. No service request has been sent. Try loading the route again.
        </p>
        {digest && <p className="font-mono text-[10px] text-dim">Reference: {digest}</p>}
        <Button onClick={retry}>Try again</Button>
      </CardContent>
    </Card>
  );
}
