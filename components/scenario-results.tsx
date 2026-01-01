"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Scenario } from "@/lib/types/mineral"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"

interface ScenarioResultsProps {
  scenario: Scenario
}

export function ScenarioResults({ scenario }: ScenarioResultsProps) {
  const results = scenario.results || {
    adjusted_import_volume: 0,
    adjusted_import_value: 0,
    risk_delta: 0,
    dependency_delta: 0,
    policy_recommendations: [],
  }

  const getRiskBadge = (delta: number) => {
    if (delta > 10)
      return (
        <Badge variant="destructive">
          <ArrowUp className="mr-1 h-3 w-3" /> High Risk
        </Badge>
      )
    if (delta > 5)
      return (
        <Badge variant="secondary">
          <ArrowUp className="mr-1 h-3 w-3" /> Elevated
        </Badge>
      )
    if (delta < -5)
      return (
        <Badge variant="default">
          <ArrowDown className="mr-1 h-3 w-3" /> Reduced
        </Badge>
      )
    return (
      <Badge variant="outline">
        <Minus className="mr-1 h-3 w-3" /> Stable
      </Badge>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{scenario.name}</CardTitle>
        <CardDescription>{scenario.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Adjusted Import Volume</p>
            <p className="text-2xl font-bold">{((results.adjusted_import_volume || 0) / 1000).toFixed(1)}K MT</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Adjusted Import Value</p>
            <p className="text-2xl font-bold">${((results.adjusted_import_value || 0) / 1000000).toFixed(1)}M</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Risk Impact</p>
            {getRiskBadge(results.risk_delta || 0)}
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Dependency Change</p>
            <p className="text-sm font-medium">
              {results.dependency_delta > 0 ? "+" : ""}
              {(results.dependency_delta || 0).toFixed(1)}%
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Policy Recommendations</p>
          <ul className="space-y-1">
            {(results.policy_recommendations || []).map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm">
                <span className="text-primary">•</span>
                <span className="text-muted-foreground">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Scenario Assumptions</p>
          <div className="flex flex-wrap gap-2">
            {(scenario.assumptions || []).map((assumption, idx) => (
              <Badge key={idx} variant="secondary">
                {(assumption.type || "").replace("_", " ")}: {assumption.value}%
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
