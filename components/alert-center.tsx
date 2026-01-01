"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, AlertTriangle, TrendingUp, TrendingDown, X } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"

interface Alert {
  _id: string
  type: "price_spike" | "supply_disruption" | "dependency_change" | "forecast_deviation"
  severity: "low" | "medium" | "high" | "critical"
  mineral_name: string
  message: string
  details: Record<string, any>
  timestamp: Date
  acknowledged: boolean
}

export function AlertCenter() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAlerts()
    // Poll for new alerts every 30 seconds
    const interval = setInterval(loadAlerts, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadAlerts = async () => {
    try {
      const response = await fetch("/api/alerts?limit=20")
      if (response.ok) {
        const data = await response.json()
        setAlerts(data.alerts)
      }
    } catch (error) {
      console.error("Failed to load alerts:", error)
    } finally {
      setLoading(false)
    }
  }

  const acknowledgeAlert = async (alertId: string) => {
    try {
      const response = await fetch(`/api/alerts/${alertId}/acknowledge`, {
        method: "POST",
      })
      if (response.ok) {
        setAlerts(alerts.filter((a) => a._id !== alertId))
      }
    } catch (error) {
      console.error("Failed to acknowledge alert:", error)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "destructive"
      case "high":
        return "destructive"
      case "medium":
        return "default"
      default:
        return "secondary"
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "price_spike":
        return <TrendingUp className="h-4 w-4" />
      case "supply_disruption":
        return <AlertTriangle className="h-4 w-4" />
      case "dependency_change":
        return <TrendingDown className="h-4 w-4" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Alert Center
            </CardTitle>
            <CardDescription>Real-time risk and anomaly notifications</CardDescription>
          </div>
          {unacknowledgedAlerts.length > 0 && <Badge variant="destructive">{unacknowledgedAlerts.length} new</Badge>}
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <span className="text-sm text-muted-foreground">Loading alerts...</span>
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <Bell className="mb-2 h-12 w-12 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">No active alerts</span>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div key={alert._id} className="flex items-start gap-3 rounded-lg border p-4 hover:bg-muted/50">
                  <div className="mt-0.5">{getIcon(alert.type)}</div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={getSeverityColor(alert.severity) as any}>{alert.severity}</Badge>
                      <span className="font-medium">{alert.mineral_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(alert.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm">{alert.message}</p>
                    {Object.keys(alert.details).length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {Object.entries(alert.details).map(([key, value]) => (
                          <div key={key}>
                            {key}: {String(value)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {!alert.acknowledged && (
                    <Button variant="ghost" size="icon" onClick={() => acknowledgeAlert(alert._id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
