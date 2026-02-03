"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PeriodFilterProps {
  value: string;
  onChange: (period: string) => void;
  disabled?: boolean;
}

const periods = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
];

export function PeriodFilter({ value, onChange, disabled }: PeriodFilterProps) {
  return (
    <Tabs value={value} onValueChange={onChange}>
      <TabsList className="bg-card/50 backdrop-blur-sm border border-white/5">
        {periods.map((p) => (
          <TabsTrigger
            key={p.value}
            value={p.value}
            disabled={disabled}
            className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
          >
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
