export default function Loader({ text = "Loading..." }) {
  return (
    <div className="flex items-center gap-3 py-8 text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" aria-hidden="true" />
      {text}
    </div>
  );
}
