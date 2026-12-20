// Labelled input that shows its own validation error. The parent owns the value (lifted state).
export default function FormInput({ label, name, value, onChange, error, hint, type = "text", ...rest }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={!!error}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-ink outline-none transition
          placeholder:text-muted/60 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15
          ${error ? "border-raspberry" : "border-line"}`}
        {...rest}
      />
      {error ? <small className="mt-1 block text-sm text-raspberry">{error}</small>
        : hint && <small className="mt-1 block text-sm text-muted">{hint}</small>}
    </label>
  );
}
