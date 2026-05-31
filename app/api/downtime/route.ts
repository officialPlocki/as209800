import { NextResponse } from "next/server";
import downtimeTracker from "@/lib/downtime-tracker";

export const dynamic = "force-dynamic";

export async function GET() {
  downtimeTracker.startDowntimeTracker();
  return NextResponse.json(await downtimeTracker.getDowntimeSnapshot());
}
