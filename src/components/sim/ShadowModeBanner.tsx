import { Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ShadowModeBanner() {
  return (
    <Alert>
      <Info className="text-cool" aria-hidden="true" />
      <AlertDescription className="text-[11.5px] text-muted">
        <span className="font-medium text-fg">Shadow mode is a proposed deployment step.</span>{" "}
        This demo uses simulated readings; no farm is connected and no trial is running.
      </AlertDescription>
    </Alert>
  );
}
