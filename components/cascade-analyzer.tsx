"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

interface CascadeAnalyzerProps {
  mineralId: string
}

export function CascadeAnalyzer({ mineralId }: CascadeAnalyzerProps) {
  const [loading, setLoading] = useState(false)
  const [cascadeResult, setCascadeResult] = useState<any>(null)
  const [selectedEvent, setSelectedEvent] = useState<"sanctions" | "conflict" | "policy_change">("sanctions")
  const [selectedSeverity, setSelectedSeverity] = useState(50)

  const analyzeCascade = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/advanced/geopolitical-cascade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trigger_country: "China",
          event_type: selectedEvent,
          severity: selectedSeverity,
          affected_minerals: [mineralId],
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setCascadeResult(data.cascade)
      }
    } catch (error) {
      console.error("Failed to analyze cascade:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Geopolitical Risk Cascade Engine</CardTitle>
        <CardDescription>Analyze how geopolitical events cascade through supply chains</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Event Type</label>
            <div className="flex gap-2 mt-2">
              {(["sanctions", "conflict", "policy_change"] as const).map((type) => (
                <Badge
                  key={type}
                  variant={selectedEvent === type ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => setSelectedEvent(type)}
                >
                  {type.replace("_", " ").toUpperCase()}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Severity: {selectedSeverity}/100</label>
            <input
              type="range"
              min="0"
              max="100"
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(Number(e.target.value))}
              className="w-full mt-2"
            />
          </div>

          <Button onClick={analyzeCascade} disabled={loading} className="w-full">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Analyze Cascade Impact
          </Button>
        </div>

        {cascadeResult && (
          <div className="space-y-4 border-t pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Total Impact Score</p>
                <p className="text-2xl font-bold">{cascadeResult.total_impact_score.toFixed(1)}</p>
              </div>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Economic Loss</p>
                <p className="text-2xl font-bold">${(cascadeResult.estimated_economic_loss_usd / 1e9).toFixed(1)}B</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Cascade Nodes ({cascadeResult.cascade_nodes.length})</h4>
              <div className="space-y-2">
                {cascadeResult.cascade_nodes.slice(0, 3).map((node: any, i: number) => (
                  <div key={i} className="rounded border p-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium">{node.mineral_id}</span>
                      <Badge variant={node.level === 0 ? "default" : "secondary"}>Level {node.level}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">Impact: {node.impact_magnitude.toFixed(1)}%</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Key Recommendations</h4>
              <ul className="text-sm space-y-1">
                {cascadeResult.policy_recommendations.slice(0, 3).map((rec: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
