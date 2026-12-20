import Icon from "@/components/Icons";

const styles = {
  error: "border-raspberry/25 bg-raspberry/5 text-raspberry",
  warning: "border-warning/30 bg-amber-50 text-warning",
  success: "border-success/30 bg-emerald-50 text-success",
  info: "border-brand-200 bg-brand-50 text-brand-800",
};

// Error, warning, success and info messages look consistent everywhere
export default function Alert({ type = "error", children, className = "" }) {
  return (
    <div role={type === "error" ? "alert" : "status"}
      className={`flex gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[type]} ${className}`}>
      <Icon name={type === "success" ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
