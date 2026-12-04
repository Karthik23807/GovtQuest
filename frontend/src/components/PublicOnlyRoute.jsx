import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

export default function PublicOnlyRoute({ children }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();

  if (isSessionLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-bg px-4" aria-live="polite">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky/25 border-t-sky" aria-hidden="true" />
          {t("common.checkingAccount")}
        </div>
      </main>
    );
  }

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}
