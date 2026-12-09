"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCompactBRL } from "@/lib/format";
import { formatBRL } from "@/lib/money";

export interface TrendPoint {
  month: string;
  label: string;
  incomeCents: number;
  expenseCents: number;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="2 4"
            vertical={false}
            stroke="rgba(18, 18, 18, 0.22)"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "#121212", strokeWidth: 2 }}
            fontSize={11}
            tick={{ fontFamily: "JetBrains Mono, monospace" }}
            stroke="#121212"
          />
          <YAxis
            tickFormatter={(value) => formatCompactBRL(Number(value))}
            tickLine={false}
            axisLine={{ stroke: "#121212", strokeWidth: 2 }}
            width={80}
            fontSize={11}
            tick={{ fontFamily: "JetBrains Mono, monospace" }}
            stroke="#121212"
          />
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
          <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
          <Bar
            dataKey="incomeCents"
            name="Receitas"
            fill="#1f6b4f"
            radius={[0, 0, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expenseCents"
            name="Despesas"
            fill="#b3261e"
            radius={[0, 0, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
