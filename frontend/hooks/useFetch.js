"use client";
// Custom hook for GET requests: gives data, error, loading and reload.
// Pass auth = false for public endpoints.
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export function useFetch(path, { auth = true } = {}) {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (auth && !token) return;
    setLoading(true);
    try {
      setData(await api(path, { token: auth ? token : undefined }));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [path, token, auth]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
