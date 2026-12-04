import { Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();
  const location = useLocation();

  if (isSessionLoading) {
    return (
      <main className="grid min-h-[60vh] place-items-center px-4" aria-live="polite">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky/25 border-t-sky" aria-hidden="true" />
          {t("common.verifyingSession")}
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    const intendedDestination = `${location.pathname}${location.search}${location.hash}`;
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: intendedDestination }}
      />
    );
  }
  return children;
}
