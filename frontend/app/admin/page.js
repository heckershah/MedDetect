"use client";
// Admin dashboard: system statistics, users, logs, model reload. Rendering: CSR. Admins only.
import { useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import ActivityCharts from "@/components/charts/ActivityCharts";
import Loader from "@/components/Loader";
import ProtectedRoute from "@/components/ProtectedRoute";
import StatTile from "@/components/StatTile";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { api, formatDate, prettyName, percent } from "@/lib/api";

function Admin() {
  const { token, user: me } = useAuth();
  const stats = useFetch("/admin/stats");
  const users = useFetch("/admin/users");
  const predictions = useFetch("/admin/predictions?limit=10");
  const logs = useFetch("/admin/logs?limit=15");
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState("");

  const run = async (key, task, okMessage) => {
    setBusy(key);
    setNotice(null);
    try {
      const result = await task();
      setNotice({ type: "success", text: okMessage(result) });
      stats.reload(); users.reload(); logs.reload();
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("");
    }
  };

  const reload = () => run("reload", () => api("/admin/model/reload", { token, method: "POST" }), (r) => {
    const missing = Object.keys(r.unavailable);
    return `Models reloaded. Loaded: ${Object.keys(r.loaded).join(", ") || "none"}.` + (missing.length ? ` Unavailable: ${missing.join(", ")}.` : "");
  });
  const evaluate = () => run("evaluate", () => api("/admin/pipeline/evaluate", { token, method: "POST" }),
    (r) => `Evaluation stored: accuracy ${percent(r.accuracy, 2)} on the test images.`);
  const setRole = (u) => run("role" + u.id, () => api(`/admin/users/${u.id}/role`, { token, method: "PUT", json: { role: u.role === "admin" ? "user" : "admin" } }),
    () => `${u.username} is now ${u.role === "admin" ? "a user" : "an admin"}.`);
  const removeUser = (u) => {
    if (!window.confirm(`Delete ${u.username} and all of their predictions? This cannot be undone.`)) return;
    run("del" + u.id, () => api(`/admin/users/${u.id}`, { token, method: "DELETE" }), () => `${u.username} was deleted.`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-600">Administration</p>
          <h1 className="text-3xl font-bold tracking-tight text-brand-900">Admin dashboard</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={evaluate} loading={busy === "evaluate"}>Re-run evaluation</Button>
          <Button onClick={reload} loading={busy === "reload"}>Reload models</Button>
        </div>
      </div>

      {notice && <Alert type={notice.type} className="mt-5">{notice.text}</Alert>}
      {stats.error && <Alert className="mt-5">{stats.error}</Alert>}
      {stats.loading && !stats.data && <Loader />}
      {stats.data && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Users" value={stats.data.total_users} icon="users" hint={`${stats.data.total_admins} admin(s)`} />
            <StatTile label="Predictions" value={stats.data.total_predictions} icon="history" />
            <StatTile label="Average confidence" value={stats.data.average_confidence === null ? "-" : percent(stats.data.average_confidence)} icon="chart" />
            <StatTile label="Low-confidence results" value={stats.data.low_confidence_count} icon="alert" />
          </div>
          <div className="mt-6"><ActivityCharts stats={stats.data} scope="all" /></div>
        </>
      )}

      <section className="mt-12">
        <h2 className="mb-3 text-2xl font-bold text-brand-900">User management</h2>
        {users.error && <Alert>{users.error}</Alert>}
        {users.data && (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50 text-muted"><tr>{["Name", "Username", "Email", "Role", "Joined", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {users.data.map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-4 py-3">{u.full_name}</td><td className="px-4 py-3">{u.username}</td><td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.role === "admin" ? "bg-brand-700 text-white" : "bg-brand-100 text-brand-800"}`}>{u.role}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      {u.id !== me.id ? (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => setRole(u)} disabled={!!busy}>{u.role === "admin" ? "Make user" : "Make admin"}</Button>
                          <Button variant="danger" size="sm" className="ml-1" onClick={() => removeUser(u)} disabled={!!busy}>Delete</Button>
                        </>
                      ) : <span className="text-xs text-muted">you</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl font-bold text-brand-900">Recent predictions</h2>
          {predictions.data?.length === 0 && <p className="text-sm text-muted">No predictions yet.</p>}
          <ul className="space-y-2">
            {predictions.data?.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
                <b>{prettyName(p.prediction)}</b> <span className="text-muted">{percent(p.confidence)} &middot; {p.model_name}</span>
                <div className="text-xs text-muted">{formatDate(p.created_at)}</div>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold text-brand-900">Activity log</h2>
          {logs.data?.length === 0 && <p className="text-sm text-muted">No activity yet.</p>}
          <ul className="space-y-2">
            {logs.data?.map((l) => (
              <li key={l.id} className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
                <b>{l.action}</b> <span className="text-muted">{l.username ? `by ${l.username}` : ""} {l.detail || ""}</span>
                <div className="text-xs text-muted">{formatDate(l.created_at)}</div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute role="admin">
      <Admin />
    </ProtectedRoute>
  );
}
