import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import "../styles/protected-route.css";

export default function ProtectedRoute({ children }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();
  const location = useLocation();

  if (isSessionLoading) {
    return (
      <main className="protected-route__loading" aria-live="polite">
        <div className="protected-route__loading-copy">
          <span className="protected-route__spinner" aria-hidden="true" />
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
  return children ?? <Outlet />;
}
