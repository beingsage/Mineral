"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area } from "recharts"
import type { Forecast } from "@/lib/types/mineral"

interface ForecastChartProps {
  forecasts: Forecast[]
  title?: string
}

export function ForecastChart({ forecasts, title = "Import Forecast" }: ForecastChartProps) {
  const chartData = forecasts.map((f) => ({
    date: new Date(f.target_date).toLocaleDateString("en-US", { month: "short", year: "numeric" }),
    predicted: f.predicted_import_value / 1000000,
    lower: f.confidence_lower / 1000000,
    upper: f.confidence_upper / 1000000,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" className="text-xs" />
            <YAxis className="text-xs" label={{ value: "Value (Million USD)", angle: -90, position: "insideLeft" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
              }}
            />
            <Area dataKey="upper" stroke="none" fill="hsl(var(--primary))" fillOpacity={0.1} />
            <Area dataKey="lower" stroke="none" fill="hsl(var(--background))" fillOpacity={1} />
            <Line type="monotone" dataKey="predicted" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            <Line
              type="monotone"
              dataKey="lower"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1}
              strokeDasharray="3 3"
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="upper"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1}
              strokeDasharray="3 3"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
