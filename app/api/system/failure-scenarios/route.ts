import { NextResponse } from "next/server"
import { FailureAwareMonitor } from "@/lib/services/failure-aware-monitor"

const monitor = new FailureAwareMonitor()

export async function GET() {
  try {
    const scenarios = await monitor.defineFailureScenarios()
    return NextResponse.json(scenarios)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
