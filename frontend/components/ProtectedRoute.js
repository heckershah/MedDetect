"use client";
// Wraps private pages: visitors who are not logged in are sent to /login.
// (This is for user experience. The real protection is in the API, which checks the token.)
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import { useAuth } from "@/hooks/useAuth";

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <Loader text="Checking your session..." />;
  if (role && user.role !== role) return <Alert>You do not have permission to view this page.</Alert>;
  return children;
}
