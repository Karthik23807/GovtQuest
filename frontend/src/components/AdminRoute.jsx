import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { canAccessAdminRoute } from "../dashboard/admin eligibility/adminEligibilityState.js";
import "../styles/protected-route.css";
import "../styles/admin-route.css";

export default function AdminRoute({ children }) {
  const { t } = useTranslation();
  const { user, isAuthenticated, isSessionLoading } = useAuth();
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
    return <Navigate to="/login" replace state={{ from: intendedDestination }} />;
  }

  if (!canAccessAdminRoute(user)) {
    return (
      <section className="admin-route__forbidden" role="alert" aria-live="polite">
        <div className="admin-route__card">
          <span className="admin-route__code">403</span>
          <h1 className="admin-route__title">{t("common.adminRequiredTitle")}</h1>
          <p className="admin-route__description">{t("common.adminRequiredBody")}</p>
          <Link to="/dashboard" className="admin-route__back-link">
            {t("common.backToDashboard")}
          </Link>
        </div>
      </section>
    );
  }

  return children ?? <Outlet />;
}
