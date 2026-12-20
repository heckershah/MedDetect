"use client";
// Rendering: CSR (a form, no SEO needed).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import FormInput from "@/components/FormInput";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  // someone who is already logged in goes straight to the dashboard
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.username.trim()) found.username = "Enter your username or email";
    if (!form.password) found.password = "Enter your password";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError("");
    try {
      await login(form.username.trim(), form.password);
      router.push("/dashboard");
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-line bg-white p-8 shadow-card">
        <h1 className="text-2xl font-bold text-brand-900">Welcome back</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Log in to identify tablets and see your history.</p>
        {serverError && <Alert className="mb-4">{serverError}</Alert>}
        <form onSubmit={submit} noValidate>
          <FormInput label="Username or email" name="username" value={form.username} onChange={change}
            error={errors.username} autoComplete="username" />
          <FormInput label="Password" name="password" type="password" value={form.password} onChange={change}
            error={errors.password} autoComplete="current-password" />
          <Button className="w-full" size="lg" loading={busy}>{busy ? "Logging in..." : "Log in"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">No account yet? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Sign up</Link></p>
      </div>
    </div>
  );
}
