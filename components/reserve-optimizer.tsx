"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

interface ReserveOptimizerProps {
  mineralId: string
}

export function ReserveOptimizer({ mineralId }: ReserveOptimizerProps) {
  const [loading, setLoading] = useState(true)
  const [optimization, setOptimization] = useState<any>(null)

  useEffect(() => {
    loadOptimization()
  }, [mineralId])

  const loadOptimization = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/advanced/strategic-reserves/${mineralId}`)
      if (response.ok) {
        const data = await response.json()
        setOptimization(data.optimization)
      }
    } catch (error) {
      console.error("Failed to load reserve optimization:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  if (!optimization) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Strategic Reserve Optimization</CardTitle>
        <CardDescription>Multi-scenario reserve optimization analysis</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-xs text-muted-foreground">Current Reserve</p>
            <p className="text-2xl font-bold">{optimization.current_reserve_months.toFixed(1)} mo</p>
          </div>
          <div className="rounded-lg bg-green-50 p-3">
            <p className="text-xs text-muted-foreground">Optimal Reserve</p>
            <p className="text-2xl font-bold">{optimization.optimal_reserve_months.toFixed(1)} mo</p>
          </div>
          <div className="rounded-lg bg-amber-50 p-3">
            <p className="text-xs text-muted-foreground">Utilization Rate</p>
            <p className="text-2xl font-bold">{(optimization.reserve_utilization_rate * 100).toFixed(0)}%</p>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-3">Scenario Analysis</h4>
          <div className="space-y-2">
            {optimization.scenario_analysis.map((scenario: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded border p-2 text-sm">
                <div>
                  <p className="font-medium">{scenario.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Risk: {scenario.geopolitical_risk_level}/100 | Duration: {scenario.supply_disruption_months}mo
                  </p>
                </div>
                <Badge>{scenario.required_reserve_months}mo</Badge>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Rebalancing Recommendation</h4>
          <div className="rounded bg-muted p-3 space-y-1 text-sm">
            <p>
              <span className="font-medium">Target Quantity:</span>{" "}
              {optimization.rebalancing_recommendation.target_quantity.toLocaleString()} units
            </p>
            <p>
              <span className="font-medium">Timeline:</span> {optimization.rebalancing_recommendation.timeline_months}{" "}
              months
            </p>
            <p>
              <span className="font-medium">Priority:</span>
              <Badge
                className="ml-2"
                variant={optimization.rebalancing_recommendation.priority === "critical" ? "destructive" : "default"}
              >
                {optimization.rebalancing_recommendation.priority.toUpperCase()}
              </Badge>
            </p>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Cost-Benefit Analysis</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded border p-2">
              <p className="text-xs text-muted-foreground">Annual Maintenance</p>
              <p className="font-semibold">
                ${(optimization.cost_benefit_analysis.maintenance_cost_annual_usd / 1e6).toFixed(0)}M
              </p>
            </div>
            <div className="rounded border p-2">
              <p className="text-xs text-muted-foreground">Opportunity Cost</p>
              <p className="font-semibold">
                ${(optimization.cost_benefit_analysis.opportunity_cost_usd / 1e6).toFixed(0)}M
              </p>
            </div>
            <div className="rounded border p-2">
              <p className="text-xs text-muted-foreground">Value at Risk</p>
              <p className="font-semibold">
                ${(optimization.cost_benefit_analysis.value_at_risk_usd / 1e9).toFixed(1)}B
              </p>
            </div>
            <div className="rounded border p-2">
              <p className="text-xs text-muted-foreground">Insurance Equivalent</p>
              <p className="font-semibold">
                ${(optimization.cost_benefit_analysis.insurance_equivalent_value / 1e9).toFixed(1)}B
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
