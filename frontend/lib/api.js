// One small wrapper around fetch, so every page handles tokens and errors the same way.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function api(path, { token, method = "GET", json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: json ? JSON.stringify(json) : form, // form = FormData or URLSearchParams
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // a rejected token means the session is over: tell the AuthProvider to log out
    if (response.status === 401 && token) window.dispatchEvent(new Event("session-expired"));
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

// "advil_ultra_forte" -> "Advil Ultra Forte"
export const prettyName = (name) =>
  name.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

export const percent = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
