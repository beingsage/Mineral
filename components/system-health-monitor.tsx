"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, AlertCircle, XCircle } from "lucide-react"

interface HealthCheck {
  component: string
  status: "healthy" | "degraded" | "failed"
  last_check: string
  error_message?: string
  metrics?: Record<string, number>
}

export function SystemHealthMonitor() {
  const [health, setHealth] = useState<HealthCheck[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHealth()
    const interval = setInterval(fetchHealth, 60000) // Check every minute
    return () => clearInterval(interval)
  }, [])

  const fetchHealth = async () => {
    try {
      const response = await fetch("/api/system/health")
      const data = await response.json()
      setHealth(data)
    } catch (error) {
      console.error("Failed to fetch health:", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "degraded":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-500/10 text-green-500"
      case "degraded":
        return "bg-yellow-500/10 text-yellow-500"
      case "failed":
        return "bg-red-500/10 text-red-500"
    }
  }

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading system health...</div>
  }

  const overallStatus = health.some((h) => h.status === "failed")
    ? "failed"
    : health.some((h) => h.status === "degraded")
      ? "degraded"
      : "healthy"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Real-time monitoring of critical components</CardDescription>
          </div>
          <Badge className={getStatusColor(overallStatus)}>{overallStatus.toUpperCase()}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {health.map((check) => (
            <div key={check.component} className="flex items-start gap-3 rounded-lg border p-3">
              {getStatusIcon(check.status)}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium capitalize">{check.component.replace(/_/g, " ")}</h4>
                  <Badge variant="outline" className={getStatusColor(check.status)}>
                    {check.status}
                  </Badge>
                </div>
                {check.error_message && (
                  <Alert variant="destructive" className="mt-2">
                    <AlertDescription className="text-sm">{check.error_message}</AlertDescription>
                  </Alert>
                )}
                {check.metrics && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(check.metrics).map(([key, value]) => (
                      <span key={key} className="text-xs text-muted-foreground">
                        {key.replace(/_/g, " ")}: <span className="font-medium">{value.toFixed(2)}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
