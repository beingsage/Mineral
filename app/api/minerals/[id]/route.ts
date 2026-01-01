import { NextResponse } from "next/server"
import { MineralKnowledgeService } from "@/lib/services/mineral-knowledge"

const mineralService = new MineralKnowledgeService()

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const mineral = await mineralService.getMineralById(id)

    if (!mineral) {
      return NextResponse.json({ error: "Mineral not found" }, { status: 404 })
    }

    return NextResponse.json({ mineral })
  } catch (error) {
    console.error("[v0] Error fetching mineral:", error)
    return NextResponse.json({ error: "Failed to fetch mineral" }, { status: 500 })
  }
}
