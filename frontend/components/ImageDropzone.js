"use client";
// Attach a tablet photo (click, drag and drop, or a sample), preview it, replace or remove it.
// The square preview is exactly what the model receives. With zoom 1 it is the whole photo
import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import Icon from "@/components/Icons";
import { samples } from "@/lib/projectInfo";

const SIZE = 448;                       // preview and export resolution
const MAX_BYTES = 5 * 1024 * 1024;      // same limit as the backend
const TYPES = ["image/jpeg", "image/png"];

export default function ImageDropzone({ onChange, disabled }) {
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const nameRef = useRef("tablet.jpg");
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const viewRef = useRef({ zoom: 1, offset: { x: 0, y: 0 } });   // latest view, read when exporting

  const openFile = (file) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError("Please choose a JPG, JPEG or PNG image.");
    if (file.size > MAX_BYTES) return setError("That file is larger than 5 MB.");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      nameRef.current = file.name;
      setImage(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setError("");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This image could not be opened.");
    };
    img.src = url;
  };

  const openSample = async (sample) => {
    try {
      const blob = await (await fetch(`/samples/${sample.file}`)).blob();
      openFile(new File([blob], sample.file, { type: "image/jpeg" }));
    } catch {
      setError("The sample could not be loaded.");
    }
  };

  const remove = () => {
    setImage(null);
    setError("");
  };

  // draw the preview whenever the photo, zoom or position changes
  useEffect(() => {
    viewRef.current = { zoom, offset };
    if (!image) return;
    const ctx = canvasRef.current.getContext("2d");
    const scale = (SIZE / Math.max(image.width, image.height)) * zoom;
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image, (SIZE - w) / 2 + offset.x, (SIZE - h) / 2 + offset.y, w, h);
  }, [image, zoom, offset]);

  // gives the parent a function that returns the shown picture as a JPEG file
  const getFile = useCallback(
    () => new Promise((resolve) => canvasRef.current.toBlob(
      (blob) => resolve(new File([blob], nameRef.current, { type: "image/jpeg" })), "image/jpeg", 0.95)),
    []
  );
  useEffect(() => {
    onChange(image ? getFile : null);
  }, [image, getFile, onChange]);

  const pointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY };
  };
  const pointerMove = (e) => {
    if (!dragRef.current) return;
    const ratio = SIZE / e.currentTarget.getBoundingClientRect().width;
    const dx = (e.clientX - dragRef.current.x) * ratio;
    const dy = (e.clientY - dragRef.current.y) * ratio;
    dragRef.current = { x: e.clientX, y: e.clientY };
    setOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  };
  const pointerUp = () => (dragRef.current = null);

  const fileInput = (
    <input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={disabled}
      onChange={(e) => { openFile(e.target.files[0]); e.target.value = ""; }} />
  );

  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) openFile(e.dataTransfer.files[0]); }}>
      {!image ? (
        <label className={`flex min-h-64 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed
          p-6 text-center transition focus-within:ring-4 focus-within:ring-brand-500/20
          ${over ? "border-brand-600 bg-brand-100" : "border-brand-300 bg-brand-50 hover:bg-brand-100"}`}>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand-700 shadow-sm"><Icon name="upload" className="h-6 w-6" /></span>
          <strong className="text-brand-900">Attach a tablet photo</strong>
          <span className="text-sm text-muted">Click to browse or drop an image here. JPG, JPEG or PNG, up to 5 MB.</span>
          {fileInput}
        </label>
      ) : (
        <div>
          <div className="relative mx-auto w-full max-w-sm">
            <canvas ref={canvasRef} width={SIZE} height={SIZE} onPointerDown={pointerDown} onPointerMove={pointerMove}
              onPointerUp={pointerUp} onPointerCancel={pointerUp} aria-label="Photo preview. Drag to move the tablet."
              className="aspect-square w-full cursor-grab touch-none rounded-2xl bg-black active:cursor-grabbing" />
            <button onClick={remove} disabled={disabled} aria-label="Remove image"
              className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-raspberry shadow hover:bg-white"><Icon name="x" className="h-4 w-4" /></button>
          </div>
          <label className="mx-auto mt-3 flex max-w-sm items-center gap-3 text-sm text-muted">
            Zoom
            <input type="range" min="0.8" max="6" step="0.05" value={zoom} disabled={disabled}
              onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-brand-700" />
          </label>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted">Optional: the model was trained on close-ups, so zoom and drag until the tablet fills the frame.</p>
          <div className="mt-3 text-center">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50">
              <Icon name="refresh" className="h-4 w-4" />Replace image{fileInput}
            </label>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-raspberry" role="alert">{error}</p>}

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Or try a sample from the dataset</p>
        <ul className="flex flex-wrap gap-2">
          {samples.map((s) => (
            <li key={s.file}>
              <Button variant="secondary" size="sm" disabled={disabled} onClick={() => openSample(s)}>{s.label}</Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
