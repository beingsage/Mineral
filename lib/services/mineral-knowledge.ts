import { getDatabase } from "../mongodb"
import type { Mineral, HSCodeMapping } from "../types/mineral"
import { TemporalVersioningService } from "./temporal-versioning"
import { EpistemicEngine } from "./epistemic-engine"

export class MineralKnowledgeService {
  private temporalService = new TemporalVersioningService()
  private epistemicEngine = new EpistemicEngine()

  async getAllMinerals(): Promise<Mineral[]> {
    const db = await getDatabase()
    const minerals = await db.collection<Mineral>("minerals").find().toArray()
    return minerals
  }

  async getMineralById(id: string): Promise<Mineral | null> {
    const db = await getDatabase()
    const mineral = await db.collection<Mineral>("minerals").findOne({ _id: id })
    return mineral
  }

  async getMineralsByCategory(category: string): Promise<Mineral[]> {
    const db = await getDatabase()
    const minerals = await db.collection<Mineral>("minerals").find({ category }).toArray()
    return minerals
  }

  async getHSCodesForMineral(mineralId: string): Promise<HSCodeMapping[]> {
    const db = await getDatabase()
    const mineral = await db.collection<Mineral>("minerals").findOne({ _id: mineralId })
    return mineral?.hs_codes || []
  }

  async getMineralByHSCode(hsCode: string, date?: Date): Promise<Mineral | null> {
    const db = await getDatabase()
    const searchDate = date || new Date()

    // Try to get historical version first
    const historicalVersion = await this.temporalService.getVersionAtTime<Mineral>(
      "mineral",
      `hs_${hsCode}`,
      searchDate,
    )

    if (historicalVersion) {
      return historicalVersion.data
    }

    // Fallback to current mapping
    const mineral = await db.collection<Mineral>("minerals").findOne({
      hs_codes: {
        $elemMatch: {
          code: hsCode,
          valid_from: { $lte: searchDate },
          $or: [{ valid_to: { $exists: false } }, { valid_to: { $gte: searchDate } }],
        },
      },
    })

    return mineral
  }

  async addMineral(mineral: Omit<Mineral, "_id" | "created_at" | "updated_at">): Promise<string> {
    const db = await getDatabase()
    const now = new Date()

    const result = await db.collection<Mineral>("minerals").insertOne({
      ...mineral,
      created_at: now,
      updated_at: now,
    } as Mineral)

    return result.insertedId.toString()
  }

  async updateMineral(id: string, updates: Partial<Mineral>): Promise<boolean> {
    const db = await getDatabase()
    const result = await db.collection<Mineral>("minerals").updateOne(
      { _id: id },
      {
        $set: {
          ...updates,
          updated_at: new Date(),
        },
      },
    )
    return result.modifiedCount > 0
  }

  async searchMinerals(query: string): Promise<Mineral[]> {
    const db = await getDatabase()
    const minerals = await db
      .collection<Mineral>("minerals")
      .find({
        $or: [
          { name: { $regex: query, $options: "i" } },
          { symbol: { $regex: query, $options: "i" } },
          { applications: { $in: [new RegExp(query, "i")] } },
        ],
      })
      .toArray()
    return minerals
  }

  async updateHSCodeMapping(mineralId: string, hsCode: string, validFrom: Date, changeReason: string): Promise<void> {
    const db = await getDatabase()
    const mineral = await this.getMineralById(mineralId)

    if (!mineral) throw new Error("Mineral not found")

    // Save current version to history
    await this.temporalService.saveVersion("mineral", mineralId, mineral, validFrom, changeReason)

    // Update current version
    await db.collection<Mineral>("minerals").updateOne(
      { _id: mineralId },
      {
        $push: {
          hs_codes: {
            code: hsCode,
            valid_from: validFrom,
            form: "refined",
            trade_value_chain_stage: "final",
          },
        } as any,
        $set: { updated_at: new Date() },
      },
    )
  }

  async assessMappingQuality(): Promise<{
    total_minerals: number
    total_hs_codes: number
    unmapped_codes: string[]
    temporal_gaps: Array<{ mineral: string; gap_period: string }>
    quality_score: number
  }> {
    const db = await getDatabase()

    const minerals = await this.getAllMinerals()
    const totalHSCodes = minerals.reduce((sum, m) => sum + (m.hs_codes?.length || 0), 0)

    // Find unmapped HS codes in trade data
    const unmappedResult = await db
      .collection("trade_data")
      .aggregate([
        {
          $group: {
            _id: "$hs_code",
          },
        },
        {
          $lookup: {
            from: "minerals",
            let: { hs: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $in: ["$$hs", "$hs_codes.code"],
                  },
                },
              },
            ],
            as: "mapped",
          },
        },
        {
          $match: {
            mapped: { $size: 0 },
          },
        },
      ])
      .toArray()

    const unmappedCodes: string[] = unmappedResult.map((r) => r._id)

    const qualityScore = Math.max(0, 1 - unmappedCodes.length / 100)

    return {
      total_minerals: minerals.length,
      total_hs_codes: totalHSCodes,
      unmapped_codes: unmappedCodes,
      temporal_gaps: [],
      quality_score: qualityScore,
    }
  }
}
