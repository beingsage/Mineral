"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

interface ResilienceDashboardProps {
  mineralId: string
}

export function ResilienceDashboard({ mineralId }: ResilienceDashboardProps) {
  const [loading, setLoading] = useState(true)
  const [resilience, setResilience] = useState<any>(null)

  useEffect(() => {
    loadResilience()
  }, [mineralId])

  const loadResilience = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/advanced/supply-chain-resilience/${mineralId}`)
      if (response.ok) {
        const data = await response.json()
        setResilience(data.resilience)
      }
    } catch (error) {
      console.error("Failed to load resilience:", error)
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

  if (!resilience) {
    return null
  }

  const getResilienceColor = (score: number) => {
    if (score < 25) return "bg-red-50 border-red-200"
    if (score < 50) return "bg-orange-50 border-orange-200"
    if (score < 75) return "bg-yellow-50 border-yellow-200"
    return "bg-green-50 border-green-200"
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Supply Chain Resilience Dashboard</CardTitle>
        <CardDescription>Comprehensive supply chain vulnerability assessment</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div
          className={`rounded-lg border-2 p-6 text-center ${getResilienceColor(resilience.overall_resilience_score)}`}
        >
          <p className="text-sm font-medium text-muted-foreground">Overall Resilience Score</p>
          <p className="text-5xl font-bold">{resilience.overall_resilience_score.toFixed(0)}</p>
          <p className="text-sm mt-2">
            {resilience.overall_resilience_score < 25
              ? "Critical - Immediate intervention needed"
              : resilience.overall_resilience_score < 50
                ? "Weak - Significant improvements required"
                : resilience.overall_resilience_score < 75
                  ? "Moderate - Improvements recommended"
                  : "Strong - Healthy resilience"}
          </p>
        </div>

        <div>
          <h4 className="font-semibold mb-3">Resilience Components</h4>
          <div className="space-y-2">
            {Object.entries(resilience.resilience_components).map(([key, value]: [string, any]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="capitalize">{key.replace(/_/g, " ")}</span>
                  <span className="font-semibold">{value.toFixed(0)}/100</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${value < 50 ? "bg-red-500" : value < 75 ? "bg-yellow-500" : "bg-green-500"}`}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {resilience.critical_vulnerabilities.length > 0 && (
          <div>
            <h4 className="font-semibold mb-2 text-red-600">Critical Vulnerabilities</h4>
            <div className="space-y-2">
              {resilience.critical_vulnerabilities.slice(0, 2).map((vuln: any, i: number) => (
                <div key={i} className="rounded border border-red-200 bg-red-50 p-2 text-sm">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium">{vuln.location}</p>
                    <Badge variant="destructive">{vuln.severity.toUpperCase()}</Badge>
                  </div>
                  <p className="text-xs">{vuln.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Recovery: {vuln.estimated_recovery_time_days} days
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <h4 className="font-semibold mb-2">Top Policy Recommendations</h4>
          <div className="space-y-2">
            {resilience.auto_generated_policy_recommendations.slice(0, 3).map((policy: any, i: number) => (
              <div key={i} className="rounded border p-2 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-medium line-clamp-1">{policy.recommendation}</p>
                  <Badge>Priority {policy.priority}</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1">{policy.rationale}</p>
                <div className="flex justify-between text-xs mt-1 text-muted-foreground">
                  <span>Timeline: {policy.implementation_timeline}</span>
                  <span>Cost: ${(policy.estimated_cost_usd / 1e6).toFixed(0)}M</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Stress Test Results</h4>
          <div className="space-y-1 text-sm">
            {resilience.scenario_stress_tests.slice(0, 2).map((test: any, i: number) => (
              <div key={i} className="flex justify-between rounded border p-2">
                <span>{test.scenario_name}</span>
                <Badge variant={test.system_failure_probability > 0.5 ? "destructive" : "default"}>
                  {(test.system_failure_probability * 100).toFixed(0)}% fail prob
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
