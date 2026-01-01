import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const db = await getDatabase()

    // Get trade flows aggregated by country
    const flows = await db
      .collection("trade_data")
      .aggregate([
            {
              $match: {
                mineral_id: mineralId,
              },
            },
        {
          $group: {
            _id: "$partner_country",
            import_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "import"] }, "$value_usd", 0],
              },
            },
            export_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "export"] }, "$value_usd", 0],
              },
            },
          },
        },
        {
          $project: {
            country: "$_id",
            import_value: 1,
            export_value: 1,
            trade_balance: { $subtract: ["$export_value", "$import_value"] },
          },
        },
        {
          $sort: { import_value: -1 },
        },
      ])
      .toArray()

    // Calculate total imports for share percentage
    const totalImports = flows.reduce((sum, f) => sum + f.import_value, 0)

    const flowsWithShare = flows.map((f) => ({
      ...f,
      share_percentage: totalImports > 0 ? (f.import_value / totalImports) * 100 : 0,
    }))

    return NextResponse.json({ flows: flowsWithShare })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
