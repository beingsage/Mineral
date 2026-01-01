"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCategory } from "@/lib/utils"
import type { Mineral } from "@/lib/types/mineral"

interface MineralOverviewProps {
  mineral: Mineral
}

export function MineralOverview({ mineral }: MineralOverviewProps) {
  const getCriticalityColor = (score: number) => {
    if (score >= 90) return "destructive"
    if (score >= 75) return "secondary"
    return "outline"
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-2xl">{mineral.name}</CardTitle>
            <CardDescription className="text-base">{mineral.symbol}</CardDescription>
          </div>
          <Badge variant={getCriticalityColor(mineral.criticality_score)} className="text-sm">
            Criticality: {mineral.criticality_score}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="mb-2 text-sm font-medium">Category</p>
          <Badge variant="outline">{formatCategory(mineral.category)}</Badge>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Key Applications</p>
          <div className="flex flex-wrap gap-2">
            {(mineral.applications || []).map((app) => (
              <Badge key={app} variant="secondary">
                {app}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Value Chain Stages</p>
          <div className="flex flex-wrap gap-2">
            {(mineral.value_chain_stage || []).map((stage) => (
              <Badge key={stage} variant="outline">
                {stage}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">HS Codes</p>
          <div className="space-y-1">
            {(mineral.hs_codes || []).map((code) => (
              <div key={code.code} className="flex items-center justify-between text-sm">
                <span className="font-mono">{code.code}</span>
                <span className="text-muted-foreground">{code.form}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
