import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import "../styles/public-only-route.css";

export default function PublicOnlyRoute({ children }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();

  if (isSessionLoading) {
    return (
      <main className="public-only-route__loading" aria-live="polite">
        <div className="public-only-route__loading-copy">
          <span className="public-only-route__spinner" aria-hidden="true" />
          {t("common.checkingAccount")}
        </div>
      </main>
    );
  }

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}
