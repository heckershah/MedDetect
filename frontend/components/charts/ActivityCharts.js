"use client";
// Live charts built from real prediction records in MongoDB.
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import ChartCard from "@/components/ChartCard";
import { colors, pieColors } from "@/components/charts/palette";

const axis = { stroke: colors.text, fontSize: 12 };

// stats = the response of GET /predictions/stats or GET /admin/stats
export default function ActivityCharts({ stats, scope = "your" }) {
  const over = stats.predictions_over_time.map((d) => ({ ...d, day: d.date.slice(5) }));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <ChartCard title="Predictions over time" badge="Live" caption={`Number of ${scope} predictions per day, last 30 days.`} className="lg:col-span-2">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={over} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="day" {...axis} interval={4} />
              <YAxis allowDecimals={false} {...axis} />
              <Tooltip />
              <Area dataKey="count" name="Predictions" stroke={colors.primary} fill={colors.light} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Model usage" badge="Live" caption="Which model made the predictions.">
        {stats.model_usage.length === 0 ? <p className="py-16 text-center text-sm text-muted">No predictions yet.</p> : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.model_usage} dataKey="count" nameKey="model_name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {stats.model_usage.map((m, i) => <Cell key={m.model} fill={pieColors[i % pieColors.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      <ChartCard title="Confidence score distribution" badge="Live" caption="How confident the model was in each prediction.">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.confidence_distribution} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="range" {...axis} fontSize={10} interval={0} angle={-30} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} {...axis} />
              <Tooltip />
              <Bar dataKey="count" name="Predictions" fill={colors.primary} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
