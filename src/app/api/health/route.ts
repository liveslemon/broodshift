import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "broodshift-api",
    storage: "stateless",
    timestamp: new Date().toISOString(),
  });
}
