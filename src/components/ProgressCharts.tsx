"use client";

import type { CSSProperties } from "react";
import { Line, LineChart, Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { useI18n } from "./I18nProvider";

const tooltipContentStyle: CSSProperties = {
  background: "var(--card-bg)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  boxShadow: "var(--shadow-md)",
  fontSize: "0.85rem",
};

export function WeightTrendChart({ data }: { data: Array<{ date: string; weightKg: number }> }) {
  const { dict } = useI18n();
  if (data.length === 0) return <p>{dict.progress.noWeightEntries}</p>;
  return (
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="date" fontSize={12} stroke="var(--text-muted)" />
          <YAxis fontSize={12} stroke="var(--text-muted)" domain={["auto", "auto"]} />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={{ color: "var(--text-h)" }}
            itemStyle={{ color: "var(--text)" }}
          />
          <Line
            type="monotone"
            dataKey="weightKg"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
            name={dict.profile.weightKg}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function VolumeTrendChart({
  data,
}: {
  data: Array<{ date: string; workoutMinutes: number; cardioMinutes: number }>;
}) {
  const { dict } = useI18n();
  return (
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="date" fontSize={12} stroke="var(--text-muted)" />
          <YAxis fontSize={12} stroke="var(--text-muted)" />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={{ color: "var(--text-h)" }}
            itemStyle={{ color: "var(--text)" }}
            cursor={{ fill: "var(--accent-bg)" }}
          />
          <Legend wrapperStyle={{ fontSize: "0.85rem", color: "var(--text)" }} />
          <Bar dataKey="workoutMinutes" stackId="a" fill="var(--chart-1)" radius={[0, 0, 0, 0]} name={dict.progress.workoutMin} />
          <Bar dataKey="cardioMinutes" stackId="a" fill="var(--chart-2)" radius={[4, 4, 0, 0]} name={dict.progress.cardioMin} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
