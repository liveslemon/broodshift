"use client";

// Shared live-simulation state for every page under /dashboard, so the
// scenario, controller mode, business assumptions and the playhead stay in
// sync no matter which page you're looking at — the way a real operations
// console keeps one session across its tabs.

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { runDay } from "./engine";
import { STEP_H } from "./util";
import { DEFAULT_ASSUMPTIONS } from "./farm";
import { SCENARIOS } from "./scenarios";
import type { Assumptions, Frame, GeneratorOverride, Mode, RunResult, ScenarioId } from "./types";

const MS_PER_FRAME = 10_000 / 12; // 1 simulated hour ≈ 10 s, ambient pace
/** How often readings actually refresh on screen — like a real sensor's
 * poll rate, not a per-animation-frame tween. Keeps numbers from looking
 * like they're just jittering. */
const DISPLAY_INTERVAL_MS = 900;

export type Role = "owner" | "technician";

export interface NotificationPrefs {
  sms: boolean;
  whatsapp: boolean;
  push: boolean;
  email: boolean;
}

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  sms: true,
  whatsapp: true,
  push: true,
  email: false,
};

export type { GeneratorOverride };

interface SimState {
  scenarioId: ScenarioId;
  setScenarioId: (id: ScenarioId) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  assumptions: Assumptions;
  setAssumptions: (a: Assumptions) => void;
  role: Role;
  setRole: (r: Role) => void;
  notifications: NotificationPrefs;
  setNotifications: (n: NotificationPrefs) => void;
  override: GeneratorOverride | null;
  setOverride: (o: GeneratorOverride | null) => void;
  paused: boolean;
  togglePaused: () => void;
  acknowledged: Set<string>;
  acknowledge: (key: string) => void;
  unacknowledge: (key: string) => void;
  runs: Record<Mode, RunResult>;
  frame: Frame; // the mode currently displayed
  otherFrame: Frame; // the other controller, same instant, for comparison
  broodshiftFrame: Frame;
  typicalFrame: Frame;
  frames: Frame[];
  idx: number;
  startGuidedDemo: () => void;
}

const SimCtx = createContext<SimState | null>(null);

export function SimProvider({ children }: { children: ReactNode }) {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("heatwave");
  const [mode, setMode] = useState<Mode>("broodshift");
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  const [role, setRole] = useState<Role>("owner");
  const [notifications, setNotifications] = useState<NotificationPrefs>(DEFAULT_NOTIFICATIONS);
  const [override, setOverride] = useState<GeneratorOverride | null>(null);
  const [paused, setPaused] = useState(false);
  const togglePaused = () => setPaused((p) => !p);
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());
  const acknowledge = (key: string) => setAcknowledged((prev) => new Set(prev).add(key));
  const unacknowledge = (key: string) =>
    setAcknowledged((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  const scenario = SCENARIOS[scenarioId];

  // The override is an operator command on the controller currently being
  // watched, so it's only applied to that mode's run — the other mode is
  // the unmodified comparison, not a second console.
  const runs = useMemo(
    () => ({
      broodshift: runDay("broodshift", scenario, assumptions, mode === "broodshift" ? override : null),
      typical: runDay("typical", scenario, assumptions, mode === "typical" ? override : null),
    }),
    [scenario, assumptions, mode, override],
  );
  const run = runs[mode];
  const frames = run.frames;
  const last = frames.length - 1;
  const [pos, setPos] = useState(0);
  const [startAt, setStartAt] = useState<number | null>(null);

  // Adjust state during render (React's recommended pattern) rather than in
  // an effect: reset the playhead whenever the day or assumptions change.
  const runKey = `${scenarioId}|${JSON.stringify(assumptions)}`;
  const [prevRunKey, setPrevRunKey] = useState(runKey);
  if (runKey !== prevRunKey) {
    setPrevRunKey(runKey);
    setPos(startAt ?? 0);
    setStartAt(null);
    if (override) setOverride(null);
  }

  // Acknowledgements are about this run's issues specifically — a new day
  // or a different controller being watched means they no longer apply.
  const issueRunKey = `${runKey}|${mode}`;
  const [prevIssueRunKey, setPrevIssueRunKey] = useState(issueRunKey);
  if (issueRunKey !== prevIssueRunKey) {
    setPrevIssueRunKey(issueRunKey);
    if (acknowledged.size > 0) setAcknowledged(new Set());
  }

  const raf = useRef<number | null>(null);
  const prev = useRef<number | null>(null);
  const posRef = useRef(pos);
  const lastCommit = useRef(0);
  const pausedRef = useRef(paused);
  const startGuidedDemo = () => {
    const startIndex = Math.round(12.75 / STEP_H);
    setStartAt(scenarioId === "heatwave_fault" ? null : startIndex);
    setScenarioId("heatwave_fault");
    setMode("typical");
    setOverride(null);
    setPaused(true);
    setPos(startIndex);
  };
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    prev.current = null;
    lastCommit.current = 0;
    const tick = (ts: number) => {
      if (prev.current !== null && !pausedRef.current) {
        const dt = ts - prev.current;
        let n = posRef.current + dt / MS_PER_FRAME;
        if (n >= last) n = 0;
        posRef.current = n;
        // Advance the simulation continuously, but only push a re-render
        // on a human-readable cadence — a real sensor polls every so
        // often, it doesn't tween between readings every 16ms.
        if (ts - lastCommit.current >= DISPLAY_INTERVAL_MS) {
          lastCommit.current = ts;
          setPos(n);
        }
      }
      prev.current = ts;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [last]);

  // Discrete readings, not interpolated between steps — the displayed
  // numbers hold steady and then jump to the next real value, like an
  // actual instrument reading rather than an animated tween.
  const idx = Math.min(last, Math.floor(pos));
  const frame = frames[idx];
  const otherRun = runs[mode === "broodshift" ? "typical" : "broodshift"];
  const otherFrame = otherRun.frames[Math.min(idx, otherRun.frames.length - 1)];
  const broodshiftFrame = mode === "broodshift" ? frame : otherFrame;
  const typicalFrame = mode === "broodshift" ? otherFrame : frame;

  const value: SimState = {
    scenarioId,
    setScenarioId,
    mode,
    setMode,
    assumptions,
    setAssumptions,
    role,
    setRole,
    notifications,
    setNotifications,
    override,
    setOverride,
    paused,
    togglePaused,
    acknowledged,
    acknowledge,
    unacknowledge,
    startGuidedDemo,
    runs,
    frame,
    otherFrame,
    broodshiftFrame,
    typicalFrame,
    frames,
    idx,
  };

  return <SimCtx.Provider value={value}>{children}</SimCtx.Provider>;
}

export function useSim() {
  const ctx = useContext(SimCtx);
  if (!ctx) throw new Error("useSim must be used inside <SimProvider>");
  return ctx;
}
