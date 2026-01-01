import { getDatabase } from "../mongodb"

// Feature 5: Geopolitical Risk Signal Ingestion
export interface GeopoliticalEvent {
  event_id: string
  event_type: "policy_change" | "conflict" | "trade_dispute" | "sanctions" | "alliance_shift" | "resource_nationalism"
  country: string
  description: string
  event_date: Date
  severity: "low" | "medium" | "high" | "critical"
  affected_minerals: string[]
  impact_assessment: {
    supply_disruption_probability: number
    price_impact_percentage: number
    duration_months: number
  }
  source: string
  created_at: Date
}

export interface GeopoliticalRiskIndex {
  country: string
  date: Date
  overall_risk_score: number // 0-100
  components: {
    political_stability: number
    trade_policy_risk: number
    conflict_risk: number
    resource_nationalism: number
    regulatory_risk: number
  }
  trend: "improving" | "stable" | "deteriorating"
  recent_events: string[]
  created_at: Date
}

export class GeopoliticalSignalService {
  async ingestGeopoliticalEvent(
    eventType: GeopoliticalEvent["event_type"],
    country: string,
    description: string,
    eventDate: Date,
    severity: GeopoliticalEvent["severity"],
    affectedMinerals: string[],
    source: string,
  ): Promise<GeopoliticalEvent> {
    const db = await getDatabase()

    // Assess impact
    const impactAssessment = this.assessEventImpact(eventType, severity, country)

    const event: GeopoliticalEvent = {
      event_id: `GEO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      event_type: eventType,
      country,
      description,
      event_date: eventDate,
      severity,
      affected_minerals: affectedMinerals,
      impact_assessment: impactAssessment,
      source,
      created_at: new Date(),
    }

    await db.collection<GeopoliticalEvent>("geopolitical_events").insertOne(event)

    // Update risk indices for affected country
    await this.updateRiskIndex(country)

    // Trigger alerts if critical
    if (severity === "critical" || severity === "high") {
      await this.triggerGeopoliticalAlert(event)
    }

    return event
  }

  private assessEventImpact(
    eventType: GeopoliticalEvent["event_type"],
    severity: GeopoliticalEvent["severity"],
    country: string,
  ): GeopoliticalEvent["impact_assessment"] {
    // Base impact by event type
    const baseImpacts: Record<string, { disruption: number; price: number; duration: number }> = {
      policy_change: { disruption: 0.2, price: 5, duration: 6 },
      conflict: { disruption: 0.7, price: 30, duration: 12 },
      trade_dispute: { disruption: 0.4, price: 15, duration: 8 },
      sanctions: { disruption: 0.8, price: 40, duration: 18 },
      alliance_shift: { disruption: 0.3, price: 10, duration: 12 },
      resource_nationalism: { disruption: 0.6, price: 25, duration: 24 },
    }

    const base = baseImpacts[eventType] || { disruption: 0.3, price: 10, duration: 6 }

    // Severity multiplier
    const severityMultipliers = {
      low: 0.5,
      medium: 1.0,
      high: 1.5,
      critical: 2.0,
    }

    const multiplier = severityMultipliers[severity]

    // Country importance factor (based on global supply share)
    const countryFactors: Record<string, number> = {
      China: 1.5,
      Russia: 1.3,
      Chile: 1.2,
      Australia: 1.2,
      Congo: 1.4,
      "South Africa": 1.1,
    }

    const countryFactor = countryFactors[country] || 1.0

    return {
      supply_disruption_probability: Math.min(0.95, base.disruption * multiplier * countryFactor),
      price_impact_percentage: base.price * multiplier * countryFactor,
      duration_months: Math.ceil(base.duration * multiplier),
    }
  }

  private async updateRiskIndex(country: string): Promise<void> {
    const db = await getDatabase()

    // Get recent events for this country
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)

    const recentEvents = await db
      .collection<GeopoliticalEvent>("geopolitical_events")
      .find({
        country,
        event_date: { $gte: threeMonthsAgo },
      })
      .toArray()

    // Calculate component scores
    const components = this.calculateRiskComponents(recentEvents)

    // Overall score
    const overallScore =
      components.political_stability * 0.25 +
      components.trade_policy_risk * 0.2 +
      components.conflict_risk * 0.25 +
      components.resource_nationalism * 0.2 +
      components.regulatory_risk * 0.1

    // Determine trend
    const previousIndex = await db
      .collection<GeopoliticalRiskIndex>("geopolitical_risk_indices")
      .findOne({ country }, { sort: { date: -1 } })

    let trend: GeopoliticalRiskIndex["trend"] = "stable"
    if (previousIndex) {
      const change = overallScore - previousIndex.overall_risk_score
      if (change > 5) trend = "deteriorating"
      else if (change < -5) trend = "improving"
    }

    const riskIndex: GeopoliticalRiskIndex = {
      country,
      date: new Date(),
      overall_risk_score: overallScore,
      components,
      trend,
      recent_events: recentEvents.map((e) => e.description).slice(0, 5),
      created_at: new Date(),
    }

    await db.collection<GeopoliticalRiskIndex>("geopolitical_risk_indices").insertOne(riskIndex)
  }

  async fetchGeopoliticalSignals(mineralId: string) {
    const db = await getDatabase()

    // Try to find events that mention this mineral in affected_minerals
    const events = await db
      .collection<GeopoliticalEvent>("geopolitical_events")
      .find({ affected_minerals: mineralId })
      .sort({ event_date: -1 })
      .limit(10)
      .toArray()

    // Fallback: return recent events if none specifically mention the mineral
    const recent = events.length > 0 ? events : await db.collection<GeopoliticalEvent>("geopolitical_events").find({}).sort({ event_date: -1 }).limit(5).toArray()

    // Return a compact summary
    return {
      events: recent.map((e) => ({ id: e.event_id, type: e.event_type, country: e.country, severity: e.severity, date: e.event_date })),
    }
  }

  private calculateRiskComponents(events: GeopoliticalEvent[]) {
    const scores = {
      political_stability: 50,
      trade_policy_risk: 50,
      conflict_risk: 50,
      resource_nationalism: 50,
      regulatory_risk: 50,
    }

    // Events increase risk scores
    for (const event of events) {
      const severityImpact = {
        low: 5,
        medium: 10,
        high: 20,
        critical: 30,
      }[event.severity]

      switch (event.event_type) {
        case "conflict":
          scores.political_stability = Math.min(100, scores.political_stability + severityImpact * 1.5)
          scores.conflict_risk = Math.min(100, scores.conflict_risk + severityImpact * 2)
          break
        case "trade_dispute":
        case "sanctions":
          scores.trade_policy_risk = Math.min(100, scores.trade_policy_risk + severityImpact * 1.5)
          break
        case "resource_nationalism":
          scores.resource_nationalism = Math.min(100, scores.resource_nationalism + severityImpact * 2)
          break
        case "policy_change":
          scores.regulatory_risk = Math.min(100, scores.regulatory_risk + severityImpact)
          break
      }
    }

    return scores
  }

  private async triggerGeopoliticalAlert(event: GeopoliticalEvent): Promise<void> {
    const db = await getDatabase()

    // Create alert in alert system
    const alert = {
      alert_type: "geopolitical_risk",
      severity: event.severity,
      title: `Geopolitical Event: ${event.country}`,
      description: event.description,
      affected_minerals: event.affected_minerals,
      recommended_actions: [
        "Review supply contracts with affected country",
        "Assess inventory levels and consider stockpiling",
        "Activate supplier diversification plans",
        "Monitor situation for escalation",
      ],
      metadata: {
        event_id: event.event_id,
        supply_disruption_probability: event.impact_assessment.supply_disruption_probability,
        price_impact: event.impact_assessment.price_impact_percentage,
      },
      created_at: new Date(),
      acknowledged: false,
    }

    await db.collection("alerts").insertOne(alert)
  }

  async calculateSupplierPortfolioRisk(mineralId: string): Promise<{
    weighted_risk_score: number
    high_risk_exposure_percentage: number
    diversification_recommendation: string
    risk_by_supplier: Array<{
      country: string
      supply_share: number
      risk_score: number
      contribution_to_portfolio_risk: number
    }>
  }> {
    const db = await getDatabase()

    // Get supplier distribution
    const suppliers = await db
      .collection("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "import",
          },
        },
        {
          $group: {
            _id: "$partner_country",
            total_value: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    const totalValue = suppliers.reduce((sum, s) => sum + s.total_value, 0)

    const riskBySupplier = []
    let weightedRiskScore = 0
    let highRiskExposure = 0

    for (const supplier of suppliers) {
      const share = supplier.total_value / totalValue

      // Get risk index for country
      const riskIndex = await db
        .collection<GeopoliticalRiskIndex>("geopolitical_risk_indices")
        .findOne({ country: supplier._id }, { sort: { date: -1 } })

      const riskScore = riskIndex?.overall_risk_score || 50
      const contribution = share * riskScore

      weightedRiskScore += contribution

      if (riskScore > 70) {
        highRiskExposure += share * 100
      }

      riskBySupplier.push({
        country: supplier._id,
        supply_share: share * 100,
        risk_score: riskScore,
        contribution_to_portfolio_risk: contribution,
      })
    }

    // Generate recommendation
    let recommendation = ""
    if (weightedRiskScore > 60) {
      recommendation =
        "HIGH PRIORITY: Supplier portfolio has elevated geopolitical risk. Urgently diversify to lower-risk countries."
    } else if (weightedRiskScore > 45) {
      recommendation = "MODERATE: Consider gradually shifting sourcing to lower-risk suppliers."
    } else {
      recommendation = "LOW: Supplier portfolio risk is manageable. Continue monitoring."
    }

    if (highRiskExposure > 50) {
      recommendation += ` Critical: ${highRiskExposure.toFixed(1)}% of supply comes from high-risk countries.`
    }

    return {
      weighted_risk_score: weightedRiskScore,
      high_risk_exposure_percentage: highRiskExposure,
      diversification_recommendation: recommendation,
      risk_by_supplier: riskBySupplier.sort(
        (a, b) => b.contribution_to_portfolio_risk - a.contribution_to_portfolio_risk,
      ),
    }
  }
}
