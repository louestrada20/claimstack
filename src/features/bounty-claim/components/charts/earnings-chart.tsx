"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fromCent, toCurrencyFromCent } from "@/utils/currency";

type EarningsData = {
  month: string;
  earnings: number;
  count: number;
};

type EarningsChartProps = {
  data: EarningsData[];
  title?: string;
};

export function EarningsChart({
  data,
  title = "Earnings Over Time",
}: EarningsChartProps) {
  if (data.length === 0 || data.every((d) => d.earnings === 0)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm py-8 text-center">
            Complete bounties to see your earnings trend.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="hsl(var(--chart-2))"
                  stopOpacity={0.3}
                />
                <stop
                  offset="95%"
                  stopColor="hsl(var(--chart-2))"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={60}
              tickFormatter={(value: number) => toCurrencyFromCent(value)}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const earningsEntry = payload.find(
                    (p) => p.dataKey === "earnings"
                  );
                  const countEntry = payload.find(
                    (p) => p.dataKey === "count"
                  );

                  return (
                    <div className="rounded-lg border bg-background p-2 shadow-sm">
                      <div className="font-medium">{label}</div>
                      <div className="grid gap-1 mt-1">
                        {earningsEntry && (
                          <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-green-500" />
                            <span className="text-muted-foreground">
                              Earnings:
                            </span>
                            <span className="font-medium text-green-600">
                              {fromCent(earningsEntry.value as number)}
                            </span>
                          </div>
                        )}
                        {countEntry && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">
                              Bounties:
                            </span>
                            <span className="font-medium">
                              {countEntry.value as number}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="earnings"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              fill="url(#earningsGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
