import { getDatabase } from "../mongodb"

// Feature 6: Cross-Mineral Dependency Graph
export interface MineralDependency {
  source_mineral_id: string
  target_mineral_id: string
  dependency_type: "processing" | "substitution" | "co-production" | "downstream_demand"
  strength: number // 0-1
  description: string
  created_at: Date
}

export interface DependencyGraph {
  nodes: Array<{
    mineral_id: string
    centrality_score: number
    in_degree: number
    out_degree: number
  }>
  edges: MineralDependency[]
  critical_nodes: string[]
  cascade_risk_score: number
  created_at: Date
}

export class MineralDependencyGraphService {
  async buildDependencyGraph(): Promise<DependencyGraph> {
    const db = await getDatabase()

    // Get all minerals
    const minerals = await db.collection("minerals").find({}).toArray()

    // Build dependency edges based on known relationships
    const edges: MineralDependency[] = []

    // Example dependencies (would be populated from knowledge base)
    const knownDependencies = [
      { source: "lithium", target: "cobalt", type: "processing", strength: 0.7 },
      { source: "lithium", target: "nickel", type: "processing", strength: 0.6 },
      { source: "nickel", target: "cobalt", type: "substitution", strength: 0.4 },
      { source: "graphite", target: "lithium", type: "downstream_demand", strength: 0.8 },
      { source: "rare_earths", target: "lithium", type: "downstream_demand", strength: 0.5 },
    ]

    for (const dep of knownDependencies) {
      const sourceMineral = minerals.find((m) => m.name.toLowerCase().includes(dep.source))
      const targetMineral = minerals.find((m) => m.name.toLowerCase().includes(dep.target))

      if (sourceMineral && targetMineral) {
        edges.push({
          source_mineral_id: sourceMineral._id.toString(),
          target_mineral_id: targetMineral._id.toString(),
          dependency_type: dep.type as any,
          strength: dep.strength,
          description: `${sourceMineral.name} impacts ${targetMineral.name} through ${dep.type}`,
          created_at: new Date(),
        })
      }
    }

    // Calculate node metrics
    const nodes = minerals.map((m) => {
      const inDegree = edges.filter((e) => e.target_mineral_id === m._id.toString()).length
      const outDegree = edges.filter((e) => e.source_mineral_id === m._id.toString()).length

      // Betweenness centrality (simplified)
      const centralityScore = this.calculateCentrality(m._id.toString(), edges, minerals.length)

      return {
        mineral_id: m._id.toString(),
        centrality_score: centralityScore,
        in_degree: inDegree,
        out_degree: outDegree,
      }
    })

    // Identify critical nodes (high centrality)
    const criticalNodes = nodes.filter((n) => n.centrality_score > 0.6).map((n) => n.mineral_id)

    // Calculate cascade risk
    const cascadeRisk = this.calculateCascadeRisk(edges, nodes)

    const graph: DependencyGraph = {
      nodes,
      edges,
      critical_nodes: criticalNodes,
      cascade_risk_score: cascadeRisk,
      created_at: new Date(),
    }

    await db.collection<DependencyGraph>("dependency_graphs").insertOne(graph)

    return graph
  }

  static async buildDependencyGraph(mineralId?: string, depth = 3): Promise<DependencyGraph> {
    const svc = new MineralDependencyGraphService()
    const full = await svc.buildDependencyGraph()

    if (!mineralId) return full

    // BFS to find nodes within depth
    const adjacency: Record<string, string[]> = {}
    for (const e of full.edges) {
      adjacency[e.source_mineral_id] = adjacency[e.source_mineral_id] || []
      adjacency[e.source_mineral_id].push(e.target_mineral_id)
      adjacency[e.target_mineral_id] = adjacency[e.target_mineral_id] || []
      adjacency[e.target_mineral_id].push(e.source_mineral_id)
    }

    const visited = new Set<string>()
    const queue: Array<{ id: string; depth: number }> = [{ id: mineralId, depth: 0 }]
    visited.add(mineralId)

    while (queue.length > 0) {
      const { id, depth: d } = queue.shift()!
      if (d >= depth) continue
      const neighbors = adjacency[id] || []
      for (const n of neighbors) {
        if (!visited.has(n)) {
          visited.add(n)
          queue.push({ id: n, depth: d + 1 })
        }
      }
    }

    const nodes = full.nodes.filter((n) => visited.has(n.mineral_id))
    const edges = full.edges.filter((e) => visited.has(e.source_mineral_id) && visited.has(e.target_mineral_id))

    return {
      nodes,
      edges,
      critical_nodes: nodes.filter((n) => n.centrality_score > 0.6).map((n) => n.mineral_id),
      cascade_risk_score: full.cascade_risk_score,
      created_at: new Date(),
    }
  }

  private calculateCentrality(nodeId: string, edges: MineralDependency[], totalNodes: number): number {
    // Simplified betweenness centrality
    const connectedNodes = new Set<string>()

    edges.forEach((e) => {
      if (e.source_mineral_id === nodeId) connectedNodes.add(e.target_mineral_id)
      if (e.target_mineral_id === nodeId) connectedNodes.add(e.source_mineral_id)
    })

    return connectedNodes.size / (totalNodes - 1)
  }

  private calculateCascadeRisk(edges: MineralDependency[], nodes: any[]): number {
    // Risk that disruption propagates through network
    const totalStrength = edges.reduce((sum, e) => sum + e.strength, 0)
    const avgStrength = edges.length > 0 ? totalStrength / edges.length : 0

    const criticalNodeRatio = nodes.filter((n) => n.centrality_score > 0.6).length / nodes.length

    return (avgStrength * 0.6 + criticalNodeRatio * 0.4) * 100
  }

  async simulateShockPropagation(initialMineralId: string, shockMagnitude: number): Promise<Map<string, number>> {
    const db = await getDatabase()

    const graph = await db.collection<DependencyGraph>("dependency_graphs").findOne({}, { sort: { created_at: -1 } })

    if (!graph) throw new Error("No dependency graph found")

    const impact = new Map<string, number>()
    impact.set(initialMineralId, shockMagnitude)

    const visited = new Set<string>()
    const queue = [{ mineralId: initialMineralId, magnitude: shockMagnitude }]

    while (queue.length > 0) {
      const current = queue.shift()!
      if (visited.has(current.mineralId)) continue

      visited.add(current.mineralId)

      // Find downstream dependencies
      const outgoingEdges = graph.edges.filter((e) => e.source_mineral_id === current.mineralId)

      for (const edge of outgoingEdges) {
        const propagatedImpact = current.magnitude * edge.strength

        if (propagatedImpact > 0.1) {
          // Threshold for propagation
          const existingImpact = impact.get(edge.target_mineral_id) || 0
          impact.set(edge.target_mineral_id, Math.max(existingImpact, propagatedImpact))

          queue.push({
            mineralId: edge.target_mineral_id,
            magnitude: propagatedImpact,
          })
        }
      }
    }

    return impact
  }
}
