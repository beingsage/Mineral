"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

interface SupplierConcentrationProps {
  suppliers: Array<{ country: string; share_percentage: number }>
}

export function SupplierConcentration({ suppliers }: SupplierConcentrationProps) {
  const chartData = suppliers.map((s) => ({
    country: s.country,
    share: s.share_percentage,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Suppliers</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis type="number" className="text-xs" label={{ value: "Share (%)", position: "insideBottom" }} />
            <YAxis type="category" dataKey="country" className="text-xs" width={100} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
              }}
            />
            <Bar dataKey="share" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
