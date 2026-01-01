"use client"

import { useState, useEffect } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn, formatCategory } from "@/lib/utils"
import type { Mineral } from "@/lib/types/mineral"

interface MineralSelectorProps {
  onSelect: (mineral: Mineral) => void
  selectedMineral?: Mineral | null
}

export function MineralSelector({ onSelect, selectedMineral }: MineralSelectorProps) {
  const [open, setOpen] = useState(false)
  const [minerals, setMinerals] = useState<Mineral[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchMinerals() {
      try {
        const response = await fetch("/api/minerals")
        const data = await response.json()
        setMinerals(data.minerals || [])
      } catch (error) {
        console.error("Failed to fetch minerals:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchMinerals()
  }, [])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between bg-transparent"
        >
          {selectedMineral ? selectedMineral.name : "Select mineral..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Search minerals..." />
          <CommandList>
            <CommandEmpty>{loading ? "Loading..." : "No mineral found."}</CommandEmpty>
            <CommandGroup>
              {minerals.map((mineral) => (
                <CommandItem
                  key={mineral._id}
                  value={mineral.name}
                  onSelect={() => {
                    onSelect(mineral)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn("mr-2 h-4 w-4", selectedMineral?._id === mineral._id ? "opacity-100" : "opacity-0")}
                  />
                  <div className="flex flex-col">
                    <span className="font-medium">{mineral.name}</span>
                    <span className="text-xs text-muted-foreground">{formatCategory(mineral.category)}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
