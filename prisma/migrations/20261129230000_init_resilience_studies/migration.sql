CREATE TABLE "ResilienceStudy" (
    "id" TEXT NOT NULL,
    "scenarioId" TEXT NOT NULL,
    "durationHours" INTEGER NOT NULL,
    "typicalFirstBreachAt" DOUBLE PRECISION,
    "typicalFirstBreachKind" TEXT,
    "typicalHeatStressMinutes" INTEGER NOT NULL,
    "typicalBirdsLostByEndOfDay" DOUBLE PRECISION NOT NULL,
    "typicalDieselLitres" DOUBLE PRECISION NOT NULL,
    "typicalCoolingKWhDuringOutage" DOUBLE PRECISION NOT NULL,
    "typicalBatteryAtRestorationPct" DOUBLE PRECISION NOT NULL,
    "broodshiftFirstBreachAt" DOUBLE PRECISION,
    "broodshiftFirstBreachKind" TEXT,
    "broodshiftHeatStressMinutes" INTEGER NOT NULL,
    "broodshiftBirdsLostByEndOfDay" DOUBLE PRECISION NOT NULL,
    "broodshiftDieselLitres" DOUBLE PRECISION NOT NULL,
    "broodshiftCoolingKWhDuringOutage" DOUBLE PRECISION NOT NULL,
    "broodshiftBatteryAtRestorationPct" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResilienceStudy_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ResilienceStudy_scenarioId_durationHours_key"
ON "ResilienceStudy"("scenarioId", "durationHours");

CREATE INDEX "ResilienceStudy_updatedAt_idx"
ON "ResilienceStudy"("updatedAt");

ALTER TABLE "ResilienceStudy" ENABLE ROW LEVEL SECURITY;
