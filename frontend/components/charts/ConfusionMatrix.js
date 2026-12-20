"use client";
// Confusion matrix as a heat map (Recharts has no heat map, so it is drawn on a canvas).
// Rows = true medicine, columns = predicted medicine. Hover or tap a cell for the details.
import { useEffect, useRef, useState } from "react";
import { prettyName } from "@/lib/api";

const SIZE = 560;

export default function ConfusionMatrix({ matrix, labels }) {
  const canvasRef = useRef(null);
  const [hover, setHover] = useState(null);
  const n = matrix.length;
  const cell = SIZE / n;

  useEffect(() => {
    const canvas = canvasRef.current;
    const scale = window.devicePixelRatio || 1;
    canvas.width = SIZE * scale;
    canvas.height = SIZE * scale;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = "#f8f3fc";
    ctx.fillRect(0, 0, SIZE, SIZE);
    matrix.forEach((row, i) => {
      const total = row.reduce((a, b) => a + b, 0) || 1;
      row.forEach((count, j) => {
        if (!count) return;
        ctx.fillStyle = i === j ? "#551a8b" : "#c54b8c";   // correct = purple, mistakes = mulberry
        ctx.globalAlpha = 0.35 + 0.65 * (count / total);
        ctx.fillRect(j * cell, i * cell, Math.ceil(cell), Math.ceil(cell));
      });
    });
    ctx.globalAlpha = 1;
    if (hover) {
      ctx.strokeStyle = "#2f1832";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hover.col * cell, hover.row * cell, cell, cell);
    }
  }, [matrix, cell, hover]);

  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const row = Math.min(n - 1, Math.floor(((e.clientY - box.top) / box.height) * n));
    const col = Math.min(n - 1, Math.floor(((e.clientX - box.left) / box.width) * n));
    setHover({ row, col });
  };

  return (
    <div>
      <canvas ref={canvasRef} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}
        role="img" aria-label={`Confusion matrix for ${n} medicines`}
        className="mx-auto block aspect-square rounded-lg border border-line"
        style={{ width: "min(100%, 26rem, 60vh)" }}
        />
      <p className="mt-3 min-h-10 text-center text-sm text-ink">
        {hover
          ? <>True: <b>{prettyName(labels[hover.row])}</b> &middot; Predicted: <b>{prettyName(labels[hover.col])}</b> &middot; Images: <b>{matrix[hover.row][hover.col]}</b></>
          : <span className="text-muted">Hover or tap a cell to see the details.</span>}
      </p>
    </div>
  );
}
