"use client";
// ROC curve (micro average over all 112 classes), drawn with Recharts from the API data.
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { colors } from "@/components/charts/palette";

export default function RocChart({ roc, auc }) {
  const data = roc.fpr.map((fpr, i) => ({ fpr, tpr: roc.tpr[i] }));
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 16 }}>
          <CartesianGrid stroke={colors.grid} />
          <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke={colors.text} fontSize={12}
            label={{ value: "False positive rate", position: "insideBottom", offset: -8, fontSize: 12, fill: colors.text }} />
          <YAxis type="number" domain={[0, 1]} stroke={colors.text} fontSize={12}
            label={{ value: "True positive rate", angle: -90, position: "insideLeft", offset: 18, fontSize: 12, fill: colors.text }} />
          <Tooltip formatter={(v) => Number(v).toFixed(4)} />
          <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke={colors.text} strokeDasharray="5 5" />
          <Line dataKey="tpr" stroke={colors.primary} strokeWidth={3} dot={false} name={`ROC (AUC ${auc.toFixed(4)})`} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
