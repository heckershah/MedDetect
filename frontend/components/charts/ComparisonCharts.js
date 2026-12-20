"use client";
// Model comparison charts (Custom CNN vs EfficientNet-B0). The data comes from the API.
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "@/components/ChartCard";
import { colors } from "@/components/charts/palette";

const axis = { stroke: colors.text, fontSize: 12 };
const fmt = new Intl.NumberFormat("en-US");

// models = the "models" list of GET /metrics/model-comparison
export default function ComparisonCharts({ models }) {
  const names = models.map((m) => m.model_name);

  // Chart 2: accuracy, precision, recall and F1 for both models
  const scores = ["accuracy", "precision", "recall", "f1"].map((key) => ({
    metric: key === "f1" ? "F1-score" : key[0].toUpperCase() + key.slice(1),
    ...Object.fromEntries(models.map((m) => [m.model_name, +(m.metrics[key] * 100).toFixed(2)])),
  }));

  // Chart 3: four small charts with their own units
  const compute = [
    { title: "Parameters (millions)", key: "parameters", scale: 1e6, digits: 2 },
    { title: "GMACs per image", key: "gmacs", scale: 1, digits: 2 },
    { title: "Training time (seconds)", key: "training_time_s", scale: 1, digits: 0 },
    { title: "Training epochs", key: "epochs", scale: 1, digits: 0 },
  ].map((c) => ({ ...c, data: models.map((m) => ({ name: m.model_name, value: +(m.metrics[c.key] / c.scale).toFixed(c.digits) })) }));

  return (
    <div className="space-y-5">
      <ChartCard title="Model performance comparison" badge="Historical"
        caption="Results on the 672 test images">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scores} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="metric" {...axis} />
              <YAxis domain={[0, 100]} unit="%" {...axis} />
              <Tooltip formatter={(v) => `${v}%`} />
              <Legend />
              {names.map((n, i) => <Bar key={n} dataKey={n} fill={n.startsWith("Efficient") ? colors.dark : colors.light} radius={[6, 6, 0, 0]} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Computational comparison" badge="Historical"
        caption="EfficientNet-B0 needs far fewer operations per image and fewer epochs, with more parameters than the Custom CNN.">
        <div className="grid gap-4 sm:grid-cols-2">
          {compute.map((c) => (
            <div key={c.key}>
              <p className="mb-1 text-sm font-medium text-ink">{c.title}</p>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={c.data} margin={{ top: 16, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={colors.grid} vertical={false} />
                    <XAxis dataKey="name" {...axis} />
                    <YAxis {...axis} tickFormatter={(v) => fmt.format(v)} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} label={{ position: "top", fontSize: 11, fill: colors.text }}>
                      {c.data.map((d, i) => <Cell key={d.name} fill={d.name.startsWith("Efficient") ? colors.dark : colors.light} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
