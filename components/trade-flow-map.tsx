"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface TradeFlow {
  country: string
  import_value: number
  export_value: number
  trade_balance: number
  share_percentage: number
}

interface TradeFlowMapProps {
  mineralName: string
  flows: TradeFlow[]
}

export function TradeFlowMap({ mineralName, flows }: TradeFlowMapProps) {
  const sortedFlows = [...flows].sort((a, b) => b.import_value - a.import_value)
  const maxValue = Math.max(...flows.map((f) => f.import_value))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Global Trade Flows: {mineralName}</CardTitle>
        <CardDescription>Import/Export relationships and trade balance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedFlows.slice(0, 10).map((flow) => {
            const widthPercentage = (flow.import_value / maxValue) * 100
            const isDeficit = flow.trade_balance < 0

            return (
              <div key={flow.country} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{flow.country}</span>
                    <Badge variant={isDeficit ? "destructive" : "default"}>{isDeficit ? "Deficit" : "Surplus"}</Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">{flow.share_percentage.toFixed(1)}% of imports</span>
                </div>

                <div className="relative h-8 w-full rounded-md bg-muted">
                  <div
                    className="absolute left-0 top-0 h-full rounded-md bg-gradient-to-r from-blue-500 to-blue-600"
                    style={{ width: `${widthPercentage}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-3">
                    <span className="text-xs font-medium text-white">
                      Import: ${(flow.import_value / 1000000).toFixed(1)}M
                    </span>
                    {flow.export_value > 0 && (
                      <span className="text-xs font-medium">Export: ${(flow.export_value / 1000000).toFixed(1)}M</span>
                    )}
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Balance: ${(Math.abs(flow.trade_balance) / 1000000).toFixed(1)}M {isDeficit ? "deficit" : "surplus"}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
