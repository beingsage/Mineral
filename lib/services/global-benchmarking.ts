import { getDatabase } from "../mongodb"

// Feature 1: Global Benchmarking Module
export interface CountryBenchmark {
  country_code: string
  country_name: string
  mineral_id: string
  metrics: {
    import_dependency_ratio: number
    supplier_concentration_hhi: number
    strategic_stockpile_months: number
    domestic_production_share: number
    diversification_score: number
  }
  normalized_scores: {
    dependency_score: number
    concentration_score: number
    resilience_score: number
    overall_security_score: number
  }
  rank_global: number
  rank_regional: number
  peer_group: string
  created_at: Date
}

export interface BenchmarkComparison {
  india_metrics: CountryBenchmark
  peer_countries: CountryBenchmark[]
  gaps: Array<{
    metric: string
    india_value: number
    peer_average: number
    gap_percentage: number
    recommendation: string
  }>
  strengths: string[]
  weaknesses: string[]
  created_at: Date
}

export class GlobalBenchmarkingService {
  /**
   * Static convenience method to run a global benchmark comparison for a mineral.
   * Provides backward compatible API for callers that use the class as a static service.
   */
  static async benchmarkAgainstGlobal(mineralId: string): Promise<BenchmarkComparison> {
    const svc = new GlobalBenchmarkingService()
    // Run comparison and compute a compact summary for UI consumers
    const comparison = await svc.compareWithPeers(mineralId)

    // Safety: ensure we have peer data
    const peers = comparison.peer_countries || []
    const india = comparison.india_metrics

    // Compute global rank by overall_security_score among peers + india
    const all = [india, ...peers]
    all.sort((a, b) => (b.normalized_scores.overall_security_score || 0) - (a.normalized_scores.overall_security_score || 0))
    const rank = all.findIndex((c) => c.country_code === india.country_code) + 1

    const peerAvgDependency = peers.length
      ? peers.reduce((s, p) => s + p.metrics.import_dependency_ratio, 0) / peers.length
      : india.metrics.import_dependency_ratio || 1

    const volume_comparison = peerAvgDependency ? india.metrics.import_dependency_ratio / peerAvgDependency : 1

    // Infer a simple price position label
    let price_position = "Neutral"
    if (india.metrics.import_dependency_ratio > peerAvgDependency * 1.1) price_position = "Above Average"
    else if (india.metrics.import_dependency_ratio < peerAvgDependency * 0.9) price_position = "Below Average"

    // Return both a compact summary and the full comparison
    // NOTE: keep the return type compatible for callers expecting the richer comparison
    return Object.assign({ global_rank: rank, volume_comparison, price_position, comparison }, comparison)
  }

  /**
   * Instance wrapper to support callers that call the method on an instance.
   */
  async benchmarkAgainstGlobal(mineralId: string): Promise<BenchmarkComparison> {
    return GlobalBenchmarkingService.benchmarkAgainstGlobal(mineralId)
  }

  async benchmarkCountry(countryCode: string, countryName: string, mineralId: string): Promise<CountryBenchmark> {
    const db = await getDatabase()

    // In production, this would fetch from international trade databases
    // For now, we'll use India's actual data and simulate peer data

    const metrics = await this.calculateCountryMetrics(countryCode, mineralId)
    const normalized = this.normalizeScores(metrics)

    const benchmark: CountryBenchmark = {
      country_code: countryCode,
      country_name: countryName,
      mineral_id: mineralId,
      metrics,
      normalized_scores: normalized,
      rank_global: 0, // Will be calculated when comparing all countries
      rank_regional: 0,
      peer_group: this.determinePeerGroup(countryCode),
      created_at: new Date(),
    }

    await db.collection<CountryBenchmark>("country_benchmarks").insertOne(benchmark)

    return benchmark
  }

  private async calculateCountryMetrics(countryCode: string, mineralId: string) {
    const db = await getDatabase()

    if (countryCode === "IND" || countryCode === "IN") {
      // Use actual India data
      const risk = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

      return {
        import_dependency_ratio: risk?.import_dependency_ratio || 75,
        supplier_concentration_hhi: risk?.supplier_concentration_hhi || 3500,
        strategic_stockpile_months: 1.5, // Estimated
        domestic_production_share: 10, // Estimated
        diversification_score: 100 - (risk?.supplier_concentration_hhi || 3500) / 100,
      }
    } else {
      // Simulate peer country data (in production, fetch from external sources)
      return this.simulatePeerMetrics(countryCode)
    }
  }

  private simulatePeerMetrics(countryCode: string) {
    // Simulated metrics for peer countries
    const peerData: Record<string, any> = {
      USA: {
        import_dependency_ratio: 45,
        supplier_concentration_hhi: 2000,
        strategic_stockpile_months: 6,
        domestic_production_share: 30,
        diversification_score: 80,
      },
      CHN: {
        import_dependency_ratio: 30,
        supplier_concentration_hhi: 1500,
        strategic_stockpile_months: 12,
        domestic_production_share: 50,
        diversification_score: 85,
      },
      JPN: {
        import_dependency_ratio: 90,
        supplier_concentration_hhi: 4000,
        strategic_stockpile_months: 3,
        domestic_production_share: 5,
        diversification_score: 60,
      },
      DEU: {
        import_dependency_ratio: 70,
        supplier_concentration_hhi: 2500,
        strategic_stockpile_months: 2,
        domestic_production_share: 15,
        diversification_score: 75,
      },
    }

    return peerData[countryCode] || peerData["USA"]
  }

  private normalizeScores(metrics: any) {
    // Normalize to 0-100 where higher is better
    return {
      dependency_score: 100 - metrics.import_dependency_ratio, // Lower dependency = better
      concentration_score: 100 - metrics.supplier_concentration_hhi / 100, // Lower concentration = better
      resilience_score:
        (metrics.strategic_stockpile_months / 12) * 40 +
        metrics.domestic_production_share * 0.4 +
        metrics.diversification_score * 0.2,
      overall_security_score: 0, // Will be calculated as weighted average
    }
  }

  async compareWithPeers(mineralId: string): Promise<BenchmarkComparison> {
    const db = await getDatabase()
    // Ensure India benchmark exists; if not, create it from current data
    let india = await db
      .collection<CountryBenchmark>("country_benchmarks")
      .findOne({ country_code: { $in: ["IND", "IN"] }, mineral_id: mineralId }, { sort: { created_at: -1 } })

    if (!india) {
      console.warn(`[v0] India benchmark not found for ${mineralId} — generating baseline`)
      india = await this.benchmarkCountry("IND", "India", mineralId)
    }

    // Get peer countries
    const peers = ["USA", "CHN", "JPN", "DEU", "KOR"]
    const peerBenchmarks: CountryBenchmark[] = []

    for (const peerCode of peers) {
      let benchmark = await db
        .collection<CountryBenchmark>("country_benchmarks")
        .findOne({ country_code: peerCode, mineral_id: mineralId }, { sort: { created_at: -1 } })

      if (!benchmark) {
        // Create benchmark for peer
        benchmark = await this.benchmarkCountry(peerCode, peerCode, mineralId)
      }

      peerBenchmarks.push(benchmark)
    }

    // Calculate gaps
    const gaps = this.calculateGaps(india, peerBenchmarks)

    // Identify strengths and weaknesses
    const { strengths, weaknesses } = this.identifyStrengthsWeaknesses(india, peerBenchmarks)

    const comparison: BenchmarkComparison = {
      india_metrics: india,
      peer_countries: peerBenchmarks,
      gaps,
      strengths,
      weaknesses,
      created_at: new Date(),
    }

    await db.collection<BenchmarkComparison>("benchmark_comparisons").insertOne(comparison)

    return comparison
  }

  private calculateGaps(india: CountryBenchmark, peers: CountryBenchmark[]) {
    const gaps: BenchmarkComparison["gaps"] = []

    // Calculate peer averages
    const avgMetrics = {
      import_dependency_ratio: peers.reduce((sum, p) => sum + p.metrics.import_dependency_ratio, 0) / peers.length,
      supplier_concentration_hhi:
        peers.reduce((sum, p) => sum + p.metrics.supplier_concentration_hhi, 0) / peers.length,
      strategic_stockpile_months:
        peers.reduce((sum, p) => sum + p.metrics.strategic_stockpile_months, 0) / peers.length,
      domestic_production_share: peers.reduce((sum, p) => sum + p.metrics.domestic_production_share, 0) / peers.length,
      diversification_score: peers.reduce((sum, p) => sum + p.metrics.diversification_score, 0) / peers.length,
    }

    // Import dependency gap
    gaps.push({
      metric: "Import Dependency",
      india_value: india.metrics.import_dependency_ratio,
      peer_average: avgMetrics.import_dependency_ratio,
      gap_percentage:
        ((india.metrics.import_dependency_ratio - avgMetrics.import_dependency_ratio) /
          avgMetrics.import_dependency_ratio) *
        100,
      recommendation:
        india.metrics.import_dependency_ratio > avgMetrics.import_dependency_ratio
          ? "Accelerate domestic production and strategic partnerships"
          : "Maintain current diversification strategy",
    })

    // Supplier concentration gap
    gaps.push({
      metric: "Supplier Concentration",
      india_value: india.metrics.supplier_concentration_hhi,
      peer_average: avgMetrics.supplier_concentration_hhi,
      gap_percentage:
        ((india.metrics.supplier_concentration_hhi - avgMetrics.supplier_concentration_hhi) /
          avgMetrics.supplier_concentration_hhi) *
        100,
      recommendation:
        india.metrics.supplier_concentration_hhi > avgMetrics.supplier_concentration_hhi
          ? "Urgently diversify supplier base to reduce concentration risk"
          : "Continue monitoring supplier concentration",
    })

    // Strategic stockpile gap
    gaps.push({
      metric: "Strategic Stockpile",
      india_value: india.metrics.strategic_stockpile_months,
      peer_average: avgMetrics.strategic_stockpile_months,
      gap_percentage:
        ((india.metrics.strategic_stockpile_months - avgMetrics.strategic_stockpile_months) /
          avgMetrics.strategic_stockpile_months) *
        100,
      recommendation:
        india.metrics.strategic_stockpile_months < avgMetrics.strategic_stockpile_months
          ? `Build stockpile to peer average of ${avgMetrics.strategic_stockpile_months.toFixed(1)} months`
          : "Stockpile levels are adequate",
    })

    return gaps
  }

  private identifyStrengthsWeaknesses(india: CountryBenchmark, peers: CountryBenchmark[]) {
    const strengths: string[] = []
    const weaknesses: string[] = []

    const avgPeerScore = peers.reduce((sum, p) => sum + p.normalized_scores.overall_security_score, 0) / peers.length

    // Compare each metric
    const peerAvgDependency = peers.reduce((sum, p) => sum + p.metrics.import_dependency_ratio, 0) / peers.length
    if (india.metrics.import_dependency_ratio < peerAvgDependency) {
      strengths.push("Lower import dependency than peer average")
    } else if (india.metrics.import_dependency_ratio > peerAvgDependency * 1.2) {
      weaknesses.push("Significantly higher import dependency than peers")
    }

    const peerAvgStockpile = peers.reduce((sum, p) => sum + p.metrics.strategic_stockpile_months, 0) / peers.length
    if (india.metrics.strategic_stockpile_months < peerAvgStockpile * 0.5) {
      weaknesses.push("Critically low strategic stockpile compared to peers")
    }

    const peerAvgDomestic = peers.reduce((sum, p) => sum + p.metrics.domestic_production_share, 0) / peers.length
    if (india.metrics.domestic_production_share > peerAvgDomestic) {
      strengths.push("Strong domestic production capability")
    }

    return { strengths, weaknesses }
  }

  private determinePeerGroup(countryCode: string): string {
    const groups: Record<string, string> = {
      IND: "Emerging_Economies",
      CHN: "Emerging_Economies",
      USA: "Developed_Economies",
      JPN: "Developed_Economies",
      DEU: "Developed_Economies",
    }
    return groups[countryCode] || "Other"
  }
}
