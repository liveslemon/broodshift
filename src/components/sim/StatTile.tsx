import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface Props {
  label: string;
  value: string;
  sub?: string;
  frac?: number; // 0–1, renders a thin bar under the value
  color?: string;
  flag?: boolean; // true = this reading needs attention
  /** A short explanation shown in a popover when the tile is clicked — only
   * worth adding where a reading needs context a glance can't give. */
  detail?: string;
}

function TileBody({ label, value, sub, frac, color, flag }: Omit<Props, "detail">) {
  return (
    <>
      <span className="flex items-center justify-between gap-2 text-[11.5px] text-muted">
        <span className="truncate">{label}</span>
        {flag && <span className="size-1.5 shrink-0 rounded-full bg-danger" />}
      </span>
      <span className="mt-0.5 font-mono text-[16px] font-semibold leading-tight" style={{ color: color ?? "var(--color-fg)" }}>
        {value}
      </span>
      {frac !== undefined && (
        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-panel-2">
          <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, frac * 100))}%`, background: color ?? "var(--color-olive)" }} />
        </span>
      )}
      {sub && <span className="mt-1 text-[11px] text-dim">{sub}</span>}
    </>
  );
}

/** One reading in a dense instrument grid: label, value, optional thin bar
 * toward a domain max, optional sub-line. The one visual unit every page
 * reuses, instead of each page inventing its own card shape. */
export default function StatTile({ detail, ...props }: Props) {
  if (!detail) {
    return (
      <Card size="sm">
        <CardContent>
          <TileBody {...props} />
        </CardContent>
      </Card>
    );
  }
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        data-size="sm"
        className="group/card flex w-full flex-col gap-0 overflow-hidden rounded-xl border-0 bg-card px-3 py-3 text-left text-sm text-card-foreground ring-1 ring-foreground/10 transition hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <TileBody {...props} />
      </PopoverTrigger>
      <PopoverContent className="text-[12px] leading-relaxed">{detail}</PopoverContent>
    </Popover>
  );
}
