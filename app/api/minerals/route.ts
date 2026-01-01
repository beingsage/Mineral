import { NextResponse } from "next/server"
import { MineralKnowledgeService } from "@/lib/services/mineral-knowledge"

const mineralService = new MineralKnowledgeService()

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const search = searchParams.get("search")

    let minerals
    if (search) {
      minerals = await mineralService.searchMinerals(search)
    } else if (category) {
      minerals = await mineralService.getMineralsByCategory(category)
    } else {
      minerals = await mineralService.getAllMinerals()
    }

    return NextResponse.json({ minerals })
  } catch (error) {
    console.error("[v0] Error fetching minerals:", error)
    return NextResponse.json({ error: "Failed to fetch minerals" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const id = await mineralService.addMineral(body)
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating mineral:", error)
    return NextResponse.json({ error: "Failed to create mineral" }, { status: 500 })
  }
}
