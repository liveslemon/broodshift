import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { analyzeOutage, type ResilienceOutcome, type WelfareBreach } from "@/lib/sim/resilience";
import type { ScenarioId } from "@/lib/sim/types";

const SCENARIO_IDS = new Set<ScenarioId>(["heatwave", "heatwave_fault", "ordinary", "rainy"]);
const MAX_BODY_BYTES = 1_024;
export async function GET() {
  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json(
      { error: "Study history is not configured. Set DATABASE_URL to enable the Supabase library." },
      { status: 503 },
    );
  }

  const rows = await prisma.resilienceStudy.findMany({
    orderBy: { updatedAt: "desc" },
    take: 8,
  });

  return NextResponse.json({ studies: rows.map(toStudyResponse) });
}

export async function POST(request: Request) {
  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json(
      { error: "Study history is not configured. Set DATABASE_URL to enable the Supabase library." },
      { status: 503 },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 415 });
  }

  const bodyText = await readBoundedBody(request);
  if (bodyText instanceof Error) {
    return NextResponse.json({ error: bodyText.message }, { status: bodyText.message.includes("large") ? 413 : 400 });
  }

  let input: unknown;
  try {
    input = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isStudyRequest(input)) {
    return NextResponse.json(
      { error: "Provide a supported scenario and an integer outage duration from 1 to 8 hours." },
      { status: 400 },
    );
  }

  let analysis;
  try {
    analysis = analyzeOutage(input.scenarioId, input.durationHours);
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json(
        { error: "That outage duration extends beyond this scenario's 24-hour day." },
        { status: 400 },
      );
    }
    throw error;
  }

  const typical = analysis.outcomes.typical;
  const broodshift = analysis.outcomes.broodshift;
  const study = await prisma.resilienceStudy.upsert({
    where: {
      scenarioId_durationHours: {
        scenarioId: analysis.scenarioId,
        durationHours: analysis.durationHours,
      },
    },
    create: {
      scenarioId: analysis.scenarioId,
      durationHours: analysis.durationHours,
      typicalFirstBreachAt: typical.firstBreach?.at ?? null,
      typicalFirstBreachKind: typical.firstBreach?.kind ?? null,
      typicalHeatStressMinutes: typical.heatStressMinutes,
      typicalBirdsLostByEndOfDay: typical.birdsLostByEndOfDay,
      typicalDieselLitres: typical.dieselLitres,
      typicalCoolingKWhDuringOutage: typical.coolingKWhDuringOutage,
      typicalBatteryAtRestorationPct: typical.batteryAtRestorationPct,
      broodshiftFirstBreachAt: broodshift.firstBreach?.at ?? null,
      broodshiftFirstBreachKind: broodshift.firstBreach?.kind ?? null,
      broodshiftHeatStressMinutes: broodshift.heatStressMinutes,
      broodshiftBirdsLostByEndOfDay: broodshift.birdsLostByEndOfDay,
      broodshiftDieselLitres: broodshift.dieselLitres,
      broodshiftCoolingKWhDuringOutage: broodshift.coolingKWhDuringOutage,
      broodshiftBatteryAtRestorationPct: broodshift.batteryAtRestorationPct,
    },
    update: {
      typicalFirstBreachAt: typical.firstBreach?.at ?? null,
      typicalFirstBreachKind: typical.firstBreach?.kind ?? null,
      typicalHeatStressMinutes: typical.heatStressMinutes,
      typicalBirdsLostByEndOfDay: typical.birdsLostByEndOfDay,
      typicalDieselLitres: typical.dieselLitres,
      typicalCoolingKWhDuringOutage: typical.coolingKWhDuringOutage,
      typicalBatteryAtRestorationPct: typical.batteryAtRestorationPct,
      broodshiftFirstBreachAt: broodshift.firstBreach?.at ?? null,
      broodshiftFirstBreachKind: broodshift.firstBreach?.kind ?? null,
      broodshiftHeatStressMinutes: broodshift.heatStressMinutes,
      broodshiftBirdsLostByEndOfDay: broodshift.birdsLostByEndOfDay,
      broodshiftDieselLitres: broodshift.dieselLitres,
      broodshiftCoolingKWhDuringOutage: broodshift.coolingKWhDuringOutage,
      broodshiftBatteryAtRestorationPct: broodshift.batteryAtRestorationPct,
    },
  });

  return NextResponse.json({ study: toStudyResponse(study) }, { status: 200 });
}

async function readBoundedBody(request: Request): Promise<string | Error> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return new Error("Request body is too large.");
  }

  const reader = request.body?.getReader();
  if (!reader) return new Error("Request body is required.");

  const decoder = new TextDecoder();
  let body = "";
  let byteLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    byteLength += value.byteLength;
    if (byteLength > MAX_BODY_BYTES) {
      await reader.cancel();
      return new Error("Request body is too large.");
    }
    body += decoder.decode(value, { stream: true });
  }
  return body + decoder.decode();
}

function isStudyRequest(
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

function toStudyResponse(row: {
  id: string;
  scenarioId: string;
  durationHours: number;
  updatedAt: Date;
  typicalFirstBreachAt: number | null;
  typicalFirstBreachKind: string | null;
  typicalHeatStressMinutes: number;
  typicalBirdsLostByEndOfDay: number;
  typicalDieselLitres: number;
  typicalCoolingKWhDuringOutage: number;
  typicalBatteryAtRestorationPct: number;
  broodshiftFirstBreachAt: number | null;
  broodshiftFirstBreachKind: string | null;
  broodshiftHeatStressMinutes: number;
  broodshiftBirdsLostByEndOfDay: number;
  broodshiftDieselLitres: number;
  broodshiftCoolingKWhDuringOutage: number;
  broodshiftBatteryAtRestorationPct: number;
}) {
  if (!SCENARIO_IDS.has(row.scenarioId as ScenarioId)) {
    throw new Error("Saved outage study contains an unsupported scenario.");
  }

  return {
    id: row.id,
    scenarioId: row.scenarioId as ScenarioId,
    durationHours: row.durationHours,
    updatedAt: row.updatedAt.toISOString(),
    outcomes: {
      typical: {
        mode: "typical",
        firstBreach: fromDatabaseBreach(row.typicalFirstBreachAt, row.typicalFirstBreachKind),
        heatStressMinutes: row.typicalHeatStressMinutes,
        birdsLostByEndOfDay: row.typicalBirdsLostByEndOfDay,
        dieselLitres: row.typicalDieselLitres,
        coolingKWhDuringOutage: row.typicalCoolingKWhDuringOutage,
        batteryAtRestorationPct: row.typicalBatteryAtRestorationPct,
      },
      broodshift: {
        mode: "broodshift",
        firstBreach: fromDatabaseBreach(row.broodshiftFirstBreachAt, row.broodshiftFirstBreachKind),
        heatStressMinutes: row.broodshiftHeatStressMinutes,
        birdsLostByEndOfDay: row.broodshiftBirdsLostByEndOfDay,
        dieselLitres: row.broodshiftDieselLitres,
        coolingKWhDuringOutage: row.broodshiftCoolingKWhDuringOutage,
        batteryAtRestorationPct: row.broodshiftBatteryAtRestorationPct,
      },
    },
  };
}

function fromDatabaseBreach(at: number | null, kind: string | null): ResilienceOutcome["firstBreach"] {
  if (at === null && kind === null) return null;
  if (at === null || kind === null || !isWelfareBreach(kind)) {
    throw new Error("Saved outage study contains an invalid welfare breach.");
  }
  return { at, kind };
}

function isWelfareBreach(value: string): value is WelfareBreach {
  return value === "heat-stress" || value === "ammonia" || value === "co2" || value === "water";
}
