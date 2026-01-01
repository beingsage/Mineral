"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { History, Brain, FileText } from "lucide-react"

interface Decision {
  decision_id: string
  decision_type: string
  timestamp: string
  confidence_metrics: {
    overall_confidence: number
  }
  models_used: Array<{ model_name: string }>
}

export function InstitutionalMemory() {
  const [decisionType, setDecisionType] = useState("forecast")
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [loading, setLoading] = useState(false)

  const fetchMemory = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/epistemic/memory?type=${decisionType}`)
      const data = await response.json()
      setDecisions(data)
    } catch (error) {
      console.error("Failed to fetch memory:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          Institutional Memory
        </CardTitle>
        <CardDescription>Historical decisions and policy analysis</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Select value={decisionType} onValueChange={setDecisionType}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="forecast">Forecasts</SelectItem>
              <SelectItem value="scenario">Scenarios</SelectItem>
              <SelectItem value="risk_assessment">Risk Assessments</SelectItem>
              <SelectItem value="policy_simulation">Policy Simulations</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={fetchMemory} disabled={loading}>
            <History className="mr-2 h-4 w-4" />
            Query History
          </Button>
        </div>

        {decisions.length > 0 && (
          <div className="space-y-2">
            {decisions.slice(0, 10).map((decision) => (
              <div key={decision.decision_id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{decision.decision_id}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {new Date(decision.timestamp).toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Model: {decision.models_used[0]?.model_name || "N/A"}
                  </div>
                </div>
                <Badge variant="outline">
                  Confidence: {(decision.confidence_metrics.overall_confidence * 100).toFixed(0)}%
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
