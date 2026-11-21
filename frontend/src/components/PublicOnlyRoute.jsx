import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isSessionLoading } = useAuth();

  if (isSessionLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-bg px-4" aria-live="polite">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky/25 border-t-sky" aria-hidden="true" />
          Checking your account…
        </div>
      </main>
    );
  }

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}
