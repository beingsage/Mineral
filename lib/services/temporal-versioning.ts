import { getDatabase } from "../mongodb"

export interface TemporalEntity<T> {
  entity_id: string
  entity_type: string
  valid_from: Date
  valid_to?: Date // undefined = currently valid
  data: T
  version: number
  created_by?: string
  change_reason?: string
}

export class TemporalVersioningService {
  async saveVersion<T>(
    entityType: string,
    entityId: string,
    data: T,
    validFrom: Date,
    changeReason?: string,
  ): Promise<string> {
    const db = await getDatabase()
    const collection = db.collection<TemporalEntity<T>>(`${entityType}_history`)

    // Close current version
    await collection.updateMany(
      {
        entity_id: entityId,
        valid_to: { $exists: false },
      },
      {
        $set: { valid_to: validFrom },
      },
    )

    // Get next version number
    const versions = await collection.find({ entity_id: entityId }).sort({ version: -1 }).limit(1).toArray()

    const nextVersion = versions.length > 0 ? versions[0].version + 1 : 1

    // Insert new version
    const result = await collection.insertOne({
      entity_id: entityId,
      entity_type: entityType,
      valid_from: validFrom,
      data,
      version: nextVersion,
      change_reason: changeReason,
    } as TemporalEntity<T>)

    return result.insertedId.toString()
  }

  async getCurrentVersion<T>(entityType: string, entityId: string): Promise<TemporalEntity<T> | null> {
    const db = await getDatabase()
    return await db.collection<TemporalEntity<T>>(`${entityType}_history`).findOne({
      entity_id: entityId,
      valid_to: { $exists: false },
    })
  }

  async getVersionAtTime<T>(entityType: string, entityId: string, timestamp: Date): Promise<TemporalEntity<T> | null> {
    const db = await getDatabase()
    return await db.collection<TemporalEntity<T>>(`${entityType}_history`).findOne({
      entity_id: entityId,
      valid_from: { $lte: timestamp },
      $or: [{ valid_to: { $exists: false } }, { valid_to: { $gte: timestamp } }],
    })
  }

  async getVersionHistory<T>(entityType: string, entityId: string): Promise<TemporalEntity<T>[]> {
    const db = await getDatabase()
    return await db
      .collection<TemporalEntity<T>>(`${entityType}_history`)
      .find({ entity_id: entityId })
      .sort({ version: 1 })
      .toArray()
  }

  async compareVersions<T>(
    entityType: string,
    entityId: string,
    version1: number,
    version2: number,
  ): Promise<{
    version1_data: T | null
    version2_data: T | null
    changes: Array<{ field: string; old_value: any; new_value: any }>
  }> {
    const db = await getDatabase()
    const collection = db.collection<TemporalEntity<T>>(`${entityType}_history`)

    const v1 = await collection.findOne({ entity_id: entityId, version: version1 })
    const v2 = await collection.findOne({ entity_id: entityId, version: version2 })

    const changes: Array<{ field: string; old_value: any; new_value: any }> = []

    if (v1 && v2) {
      const keys = new Set([...Object.keys(v1.data as any), ...Object.keys(v2.data as any)])

      for (const key of keys) {
        const oldVal = (v1.data as any)[key]
        const newVal = (v2.data as any)[key]

        if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
          changes.push({
            field: key,
            old_value: oldVal,
            new_value: newVal,
          })
        }
      }
    }

    return {
      version1_data: v1?.data || null,
      version2_data: v2?.data || null,
      changes,
    }
  }
}
