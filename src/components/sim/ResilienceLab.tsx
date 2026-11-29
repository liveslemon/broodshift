"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, ShieldCheck, Waves } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FARM } from "@/lib/sim/farm";
import { fmtClock } from "@/lib/sim/engine";
import { SCENARIOS } from "@/lib/sim/scenarios";
import { useSim } from "@/lib/sim/SimContext";
import type { ScenarioId } from "@/lib/sim/types";
import type { ResilienceAnalysis, ResilienceOutcome, WelfareBreach } from "@/lib/sim/resilience";

const DURATION_OPTIONS = [2, 4, 6, 8];
type SavedStudy = ResilienceAnalysis & { id: string; updatedAt: string };
const BREACH_LABEL: Record<WelfareBreach, string> = {
  "heat-stress": "Heat stress",
  ammonia: "Ammonia limit",
  co2: "CO₂ limit",
  water: "Critical water reserve",
};

export default function ResilienceLab() {
  const { scenarioId, setScenarioId } = useSim();
  const scenario = SCENARIOS[scenarioId];
  const outageStart = scenario.forecast.outageStart ?? 13;
  const maxDuration = 24 - outageStart;
  const options = DURATION_OPTIONS.filter((hours) => hours <= maxDuration);
  const [selection, setSelection] = useState<{ scenarioId: ScenarioId; hours: number }>({
    scenarioId,
    hours: options.at(-1) ?? 1,
  });
  const duration =
    selection.scenarioId === scenarioId && options.includes(selection.hours)
      ? selection.hours
      : options.at(-1) ?? 1;
  const requestKey = `${scenarioId}:${duration}`;
  const [requestState, setRequestState] = useState<{
    key: string;
    result?: ResilienceAnalysis;
    error?: string;
  }>({ key: "" });
  const [libraryState, setLibraryState] = useState<{
    status: "loading" | "ready" | "error";
    studies: SavedStudy[];
    error?: string;
  }>({ status: "loading", studies: [] });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ key: string; message: string; error: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/simulation/resilience", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scenarioId, durationHours: duration }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message =
            payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
              ? payload.error
              : "The resilience analysis could not be completed.";
          throw new Error(message);
        }
        return payload as ResilienceAnalysis;
      })
      .then((result) => setRequestState({ key: requestKey, result }))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setRequestState({
          key: requestKey,
          error: cause instanceof Error ? cause.message : "The resilience analysis could not be completed.",
        });
      });

    return () => controller.abort();
  }, [requestKey, scenarioId, duration]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/simulation/studies", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message =
            payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
              ? payload.error
              : "The shared study library could not be loaded.";
          throw new Error(message);
        }
        if (!payload || typeof payload !== "object" || !("studies" in payload) || !Array.isArray(payload.studies)) {
          throw new Error("The shared study library returned an invalid response.");
        }
        return payload.studies as SavedStudy[];
      })
      .then((studies) => setLibraryState({ status: "ready", studies }))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setLibraryState({
          status: "error",
          studies: [],
          error: cause instanceof Error ? cause.message : "The shared study library could not be loaded.",
        });
      });

    return () => controller.abort();
  }, []);

  const loading = requestState.key !== requestKey;
  const error = loading ? "" : requestState.error ?? "";
  const selectedResult = loading ? null : requestState.result ?? null;

  async function saveStudy() {
    if (!selectedResult) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const response = await fetch("/api/simulation/studies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scenarioId, durationHours: duration }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "This study could not be saved.";
        throw new Error(message);
      }
      if (!payload || typeof payload !== "object" || !("study" in payload)) {
        throw new Error("The saved study response was incomplete.");
      }
      const study = payload.study as SavedStudy;
      setLibraryState((current) => ({
        status: "ready",
        studies: [
          study,
          ...current.studies.filter(
            (item) => item.scenarioId !== study.scenarioId || item.durationHours !== study.durationHours,
          ),
        ].slice(0, 8),
      }));
      setSaveMessage({ key: requestKey, message: "Saved to the shared study library.", error: false });
    } catch (cause) {
      setSaveMessage({
        key: requestKey,
        message: cause instanceof Error ? cause.message : "This study could not be saved.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="overflow-hidden border-cool/30 bg-[linear-gradient(115deg,color-mix(in_oklab,var(--color-cool)_7%,var(--color-panel)),var(--color-panel)_55%)]" size="sm">
      <CardHeader className="gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-cool/10 text-cool">
              <Waves className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-[13px]">Blackout survival envelope</CardTitle>
              <p className="mt-0.5 text-[10.5px] text-dim">
                Server-run counterfactual · same weather, same house, different decisions
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {scenarioId !== "heatwave_fault" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-[10px]"
                onClick={() => setScenarioId("heatwave_fault")}
              >
                Worst day
              </Button>
            )}
            <Badge variant="outline" className="border-cool/30 text-cool">WOW LAB</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-[11px] text-muted">
            Grid failure starts at <span className="font-mono font-semibold text-fg">{fmtClock(outageStart)}</span>.
            Stretch the outage and see when welfare guardrails are first crossed.
          </p>
          <div className="flex flex-wrap gap-1.5" aria-label="Test outage duration">
            {options.map((hours) => (
              <Button
                key={hours}
                type="button"
                size="sm"
                variant={duration === hours ? "default" : "outline"}
                className="h-7 px-2.5 text-[10.5px]"
                aria-pressed={duration === hours}
                onClick={() => setSelection({ scenarioId, hours })}
              >
                {hours}h
              </Button>
            ))}
          </div>
        </div>

        {loading && (
          <p className="rounded-lg border border-line bg-panel/70 px-3 py-3 text-[11px] text-muted" role="status">
            Running both controller strategies against this outage…
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-3 text-[11px] text-danger" role="alert">
            {error}
          </p>
        )}
        {selectedResult && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10.5px] text-dim">Compare modelled welfare and resilience outcomes.</p>
              <Button type="button" size="sm" variant="outline" className="h-7 text-[10.5px]" disabled={saving} onClick={() => void saveStudy()}>
                {saving ? "Saving…" : "Save comparison"}
              </Button>
            </div>
            {saveMessage?.key === requestKey && (
              <p className={`text-[10.5px] ${saveMessage.error ? "text-danger" : "text-leaf"}`} role={saveMessage.error ? "alert" : "status"}>
                {saveMessage.message}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <OutcomeCard label="Broodshift" outcome={selectedResult.outcomes.broodshift} highlighted />
              <OutcomeCard label="Typical farm" outcome={selectedResult.outcomes.typical} />
            </div>
          </div>
        )}
        <section aria-label="Shared study library" className="space-y-1.5 border-t border-line/70 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[10.5px] font-semibold text-fg">Shared study library</h3>
            <span className="text-[9.5px] text-dim">Up to 8 recent comparisons</span>
          </div>
          <p className="text-[9.5px] text-dim">
            Saved comparisons are written to a database and visible to anyone with this link — unlike the Devices
            page&apos;s requests, which stay in your browser tab only.
          </p>
          {libraryState.status === "loading" && <p className="text-[10px] text-dim" role="status">Loading saved comparisons…</p>}
          {libraryState.status === "error" && (
            <p className="text-[10px] text-dim" role="status">
              Saved studies unavailable: {libraryState.error}
            </p>
          )}
          {libraryState.status === "ready" && libraryState.studies.length === 0 && (
            <p className="text-[10px] text-dim">No saved comparisons yet. Save one to make it available across sessions.</p>
          )}
          {libraryState.status === "ready" && libraryState.studies.length > 0 && (
            <ul className="grid gap-1 sm:grid-cols-2">
              {libraryState.studies.map((study) => (
                <li key={study.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 rounded-md border border-line bg-panel/70 px-2.5 py-2 text-left text-[10px] transition-colors hover:border-cool/40 hover:bg-cool/5"
                    onClick={() => {
                      setScenarioId(study.scenarioId);
                      setSelection({ scenarioId: study.scenarioId, hours: study.durationHours });
                    }}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-fg">
                        {SCENARIOS[study.scenarioId].short} · {study.durationHours}h outage
                      </span>
                      <span className="block text-dim">
                        {study.outcomes.typical.firstBreach ? "Typical: breach" : "Typical: held"} ·{" "}
                        {study.outcomes.broodshift.firstBreach ? "Broodshift: breach" : "Broodshift: held"}
                      </span>
                    </span>
                    <time className="shrink-0 text-[9px] text-dim" dateTime={study.updatedAt}>
                      {new Date(study.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="flex items-start gap-1.5 border-t border-line/70 pt-2 text-[10px] leading-relaxed text-dim">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          Model estimate, not a sensor forecast or field-proven guarantee. Heat-stress guardrail is {FARM.stressAt}°C; the result
          uses the selected scenario and current model assumptions.
        </p>
      </CardContent>
    </Card>
  );
}

function OutcomeCard({
  label,
  outcome,
  highlighted = false,
}: {
  label: string;
  outcome: ResilienceOutcome;
  highlighted?: boolean;
}) {
  const breach = outcome.firstBreach;
  const safe = breach === null;

  return (
    <section
      aria-label={`${label} outage outcome`}
      className={`rounded-lg border p-3 ${highlighted ? "border-cool/40 bg-cool/5" : "border-line bg-panel/70"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11.5px] font-semibold text-fg">{label}</h3>
        {breach === null ? (
          <Badge variant="outline" className="border-leaf/30 text-leaf">
            <ShieldCheck className="mr-1 size-3" aria-hidden="true" /> Guardrails held
          </Badge>
        ) : (
          <Badge variant="outline" className="border-heat/30 text-heat">
            <AlertTriangle className="mr-1 size-3" aria-hidden="true" /> Breach detected
          </Badge>
        )}
      </div>
      {safe ? (
        <p className="mt-2 text-[11px] text-muted">
          No welfare guardrail crossed during outage. The flock stays below the modelled heat, air-quality, and water limits.
        </p>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
          <ArrowRight className="size-3 text-heat" aria-hidden="true" />
          <span>
            <strong className="text-fg">{BREACH_LABEL[breach.kind]}</strong> first at{" "}
            <strong className="font-mono text-fg">{fmtClock(breach.at)}</strong>
          </span>
        </p>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line/70 pt-2">
        <Metric label="Heat-stress exposure" value={`${outcome.heatStressMinutes} min`} />
        <Metric label="Cooling delivered" value={`${outcome.coolingKWhDuringOutage.toFixed(1)} kWh`} />
        <Metric label="Battery at restoration" value={`${Math.round(outcome.batteryAtRestorationPct)}%`} />
        <Metric label="Diesel by day-end" value={`${outcome.dieselLitres.toFixed(1)} L`} />
        <Metric label="Birds lost by day-end" value={`${Math.round(outcome.birdsLostByEndOfDay)}`} />
      </dl>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[9.5px] text-dim">{label}</dt>
      <dd className="font-mono text-[11px] font-medium text-fg">{value}</dd>
    </div>
  );
}
