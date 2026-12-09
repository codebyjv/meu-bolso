"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { formatBRL } from "@/lib/money";
import type { CategoryTotal } from "@/types";

export function ExpensePieChart({ data }: { data: CategoryTotal[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center border-2 border-dashed border-ink/40 bg-paper-raised font-mono text-xs uppercase tracking-wider text-ink/50">
        Nenhuma despesa registrada neste mês.
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: item.categoryName,
    value: item.totalCents,
    color: item.color,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            innerRadius={60}
            outerRadius={92}
            paddingAngle={2}
            stroke="#121212"
            strokeWidth={2}
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatBRL(Number(value))}
            contentStyle={{
              borderRadius: 0,
              border: "2px solid #121212",
              background: "#fbf9f4",
              color: "#121212",
              fontSize: 12,
              boxShadow: "3px 3px 0 #121212",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
