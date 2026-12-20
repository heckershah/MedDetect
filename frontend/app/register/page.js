"use client";
// Rendering: CSR. The same rules are checked again on the server.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import FormInput from "@/components/FormInput";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";

function validate({ full_name, email, username, password, confirm }) {
  const errors = {};
  if (full_name.trim().length < 2) errors.full_name = "Enter your full name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) errors.username = "3-20 letters, numbers or underscores";
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password))
    errors.password = "At least 8 characters with a lowercase letter, an uppercase letter and a number";
  if (confirm !== password) errors.confirm = "Passwords do not match";
  return errors;
}

export default function RegisterPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", email: "", username: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError("");
    try {
      const { full_name, email, username, password } = form;
      await api("/register", { method: "POST", json: { full_name, email, username, password } });
      setDone(true);                       // success state, then log the new user in
      await login(username, password);
      router.push("/dashboard");
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-line bg-white p-8 shadow-card">
        <h1 className="text-2xl font-bold text-brand-900">Create your account</h1>
        <p className="mb-6 mt-1 text-sm text-muted">It takes less than a minute.</p>
        {done && <Alert type="success" className="mb-4">Account created. Signing you in...</Alert>}
        {serverError && <Alert className="mb-4">{serverError}</Alert>}
        <form onSubmit={submit} noValidate>
          <FormInput label="Full name" name="full_name" value={form.full_name} onChange={change} error={errors.full_name} autoComplete="name" />
          <FormInput label="Email" name="email" type="email" value={form.email} onChange={change} error={errors.email} autoComplete="email" />
          <FormInput label="Username" name="username" value={form.username} onChange={change} error={errors.username} autoComplete="username" />
          <FormInput label="Password" name="password" type="password" value={form.password} onChange={change} error={errors.password}
            hint="8+ characters, with upper and lower case letters and a number" autoComplete="new-password" />
          <FormInput label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={change} error={errors.confirm} autoComplete="new-password" />
          <Button className="w-full" size="lg" loading={busy}>{busy ? "Creating account..." : "Sign up"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">Already registered? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
      </div>
    </div>
  );
}
