"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ScenarioAssumption } from "@/lib/types/mineral"
import { Loader2, Plus, Trash2 } from "lucide-react"

interface ScenarioSimulatorProps {
  mineralId: string
  baseForecastId: string
  onScenarioCreated?: (scenarioId: string) => void
}

export function ScenarioSimulator({ mineralId, baseForecastId, onScenarioCreated }: ScenarioSimulatorProps) {
  const [scenarioName, setScenarioName] = useState("")
  const [description, setDescription] = useState("")
  const [assumptions, setAssumptions] = useState<ScenarioAssumption[]>([])
  const [loading, setLoading] = useState(false)

  const addAssumption = () => {
    setAssumptions([
      ...assumptions,
      {
        type: "supply_shock",
        parameter: "",
        value: 0,
      },
    ])
  }

  const removeAssumption = (index: number) => {
    setAssumptions(assumptions.filter((_, i) => i !== index))
  }

  const updateAssumption = (index: number, field: keyof ScenarioAssumption, value: any) => {
    const updated = [...assumptions]
    updated[index] = { ...updated[index], [field]: value }
    setAssumptions(updated)
  }

  const runScenario = async () => {
    if (!scenarioName || assumptions.length === 0) return

    setLoading(true)
    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName,
          description,
          createdBy: "Policy Analyst",
          mineralId,
          baseForecastId,
          assumptions,
        }),
      })

      const data = await response.json()
      if (data.scenario && onScenarioCreated) {
        onScenarioCreated(data.scenario._id)
      }
    } catch (error) {
      console.error("Failed to create scenario:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scenario Simulator</CardTitle>
        <CardDescription>Model future scenarios with custom assumptions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scenario-name">Scenario Name</Label>
            <Input
              id="scenario-name"
              placeholder="e.g., China Supply Disruption"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="Brief description of scenario"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Assumptions</Label>
              <Button onClick={addAssumption} size="sm" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add
              </Button>
            </div>

            <div className="space-y-3">
              {assumptions.map((assumption, index) => (
                <Card key={index}>
                  <CardContent className="pt-4">
                    <div className="grid gap-3">
                      <Select value={assumption.type} onValueChange={(value) => updateAssumption(index, "type", value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Assumption type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="supply_shock">Supply Shock</SelectItem>
                          <SelectItem value="demand_growth">Demand Growth</SelectItem>
                          <SelectItem value="policy_intervention">Policy Intervention</SelectItem>
                          <SelectItem value="price_change">Price Change</SelectItem>
                        </SelectContent>
                      </Select>

                      {assumption.type === "supply_shock" && (
                        <Input
                          placeholder="Target country"
                          value={assumption.target_country || ""}
                          onChange={(e) => updateAssumption(index, "target_country", e.target.value)}
                        />
                      )}

                      {assumption.type === "policy_intervention" && (
                        <Select
                          value={assumption.parameter}
                          onValueChange={(value) => updateAssumption(index, "parameter", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Policy type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="domestic_production">Domestic Production</SelectItem>
                            <SelectItem value="import_tariff">Import Tariff</SelectItem>
                          </SelectContent>
                        </Select>
                      )}

                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Value (%)"
                          value={assumption.value}
                          onChange={(e) => updateAssumption(index, "value", Number.parseFloat(e.target.value))}
                        />
                        <Button onClick={() => removeAssumption(index)} size="icon" variant="destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Button
            onClick={runScenario}
            disabled={loading || !scenarioName || assumptions.length === 0}
            className="w-full"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Run Scenario
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
