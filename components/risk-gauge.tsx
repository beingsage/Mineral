"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface RiskGaugeProps {
  title: string
  value?: number
  max?: number
  level: "low" | "medium" | "high" | "critical"
  description?: string
}

export function RiskGauge({ title, value, max = 100, level, description }: RiskGaugeProps) {
  const safeValue = typeof value === "number" ? value : undefined
  const percentage = typeof safeValue === "number" && max > 0 ? (safeValue / max) * 100 : 0

  const colors = {
    low: "bg-green-500",
    medium: "bg-yellow-500",
    high: "bg-orange-500",
    critical: "bg-red-500",
  }

  const textColors = {
    low: "text-green-500",
    medium: "text-yellow-500",
    high: "text-orange-500",
    critical: "text-red-500",
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold">{typeof safeValue === "number" ? safeValue.toFixed(1) : "N/A"}</span>
            <span className={cn("text-sm font-semibold uppercase", textColors[level])}>{level}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full transition-all", colors[level])}
              style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }}
            />
          </div>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
