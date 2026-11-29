import { Info } from "lucide-react";

export default function ShadowModeBanner() {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-[11.5px] text-muted">
      <Info className="mt-0.5 size-3.5 shrink-0 text-cool" aria-hidden="true" />
      <p>
        <span className="font-medium text-fg">Shadow mode is a proposed deployment step.</span>{" "}
        This demo uses simulated readings; no farm is connected and no trial is running.
      </p>
    </div>
  );
}
