"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { fmtClock } from "@/lib/sim/engine";
import type { AlertLevel, SimEvent } from "@/lib/sim/types";

const LEVEL: Record<AlertLevel, string> = {
  info: "text-dim",
  action: "text-cool",
  warn: "text-heat",
  danger: "text-danger",
  good: "text-leaf",
};

interface Props {
  events: SimEvent[];
  now: number;
}

/** A log, not a chat feed: timestamp, severity, message — the format every
 * SCADA/HMI alarm panel uses. */
export default function EventFeed({ events, now }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [newSince, setNewSince] = useState(0);
  const shown = events.filter((e) => e.t <= now + 1e-6);

  // Only follow new events if the operator was already at the bottom —
  // scrolling up to read history shouldn't get yanked back down the next
  // time the simulation logs something.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (atBottom.current) {
      el.scrollTop = el.scrollHeight;
      setNewSince(0);
    } else {
      setNewSince((n) => n + 1);
    }
  }, [shown.length]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const wasAtBottom = atBottom.current;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
    if (atBottom.current && !wasAtBottom) setNewSince(0);
  };

  const jumpToBottom = () => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    atBottom.current = true;
    setNewSince(0);
  };

  return (
    <Card className="relative h-full flex-col gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-[12px] font-medium text-fg">Controller log</span>
        <span className="font-mono text-[11px] text-dim">{shown.length}</span>
      </div>
      <div ref={ref} onScroll={onScroll} className="flex-1 overflow-y-auto">
        {shown.length === 0 && <p className="px-3 py-4 text-center text-[11.5px] text-dim">No events logged yet today.</p>}
        {shown.map((e, i) => (
          <div key={`${e.t}-${i}`} className="flex gap-2 border-b border-line/60 px-3 py-1.5 text-[12px] last:border-0">
            <span className="shrink-0 font-mono text-[10.5px] text-dim">{fmtClock(e.t)}</span>
            <span className={`min-w-0 flex-1 ${LEVEL[e.level]}`}>
              <span className="font-medium">{e.title}</span>
              {e.body && <span className="text-muted"> — {e.body}</span>}
            </span>
          </div>
        ))}
      </div>
      {newSince > 0 && (
        <button
          onClick={jumpToBottom}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-forest px-3 py-1 text-[11px] font-medium text-ivory shadow-sm"
        >
          {newSince} new ↓
        </button>
      )}
    </Card>
  );
}
