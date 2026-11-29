import { NextResponse } from "next/server";
import { analyzeOutage } from "@/lib/sim/resilience";
import type { ScenarioId } from "@/lib/sim/types";

const SCENARIO_IDS = new Set<ScenarioId>(["heatwave", "heatwave_fault", "ordinary", "rainy"]);
const MAX_BODY_BYTES = 1_024;

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 415 });
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  let bodyText = "";
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: "Request body is required." }, { status: 400 });
  const decoder = new TextDecoder();
  let bodySize = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bodySize += value.byteLength;
    if (bodySize > MAX_BODY_BYTES) {
      await reader.cancel();
      return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
    }
    bodyText += decoder.decode(value, { stream: true });
  }
  bodyText += decoder.decode();

  let input: unknown;
  try {
    input = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isResilienceRequest(input)) {
    return NextResponse.json(
      { error: "Provide a supported scenario and an integer outage duration from 1 to 8 hours." },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(analyzeOutage(input.scenarioId, input.durationHours));
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json(
        { error: "That outage duration extends beyond this scenario's 24-hour day." },
        { status: 400 },
      );
    }
    throw error;
  }
}

function isResilienceRequest(
  value: unknown,
): value is { scenarioId: ScenarioId; durationHours: number } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.scenarioId === "string" &&
    SCENARIO_IDS.has(candidate.scenarioId as ScenarioId) &&
    typeof candidate.durationHours === "number" &&
    Number.isInteger(candidate.durationHours) &&
    candidate.durationHours >= 1 &&
    candidate.durationHours <= 8
  );
}
