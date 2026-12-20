import Link from "next/link";

const styles = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm disabled:hover:bg-brand-700",
  secondary: "bg-white text-brand-800 border border-brand-200 hover:bg-brand-50",
  ghost: "text-brand-800 hover:bg-brand-100",
  light: "bg-white text-brand-900 hover:bg-brand-100",
  outlineLight: "border border-white/40 text-white hover:bg-white/10",
  danger: "bg-white text-raspberry border border-raspberry/30 hover:bg-raspberry/5",
};
const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3 text-base" };

// A button, or a link that looks like one (when href is given)
export default function Button({ variant = "primary", size = "md", href, loading, className = "", children, ...rest }) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition
    disabled:cursor-not-allowed disabled:opacity-55 ${styles[variant]} ${sizes[size]} ${className}`;
  if (href) return <Link href={href} className={classes} {...rest}>{children}</Link>;
  return (
    <button className={classes} disabled={loading || rest.disabled} {...rest}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}
