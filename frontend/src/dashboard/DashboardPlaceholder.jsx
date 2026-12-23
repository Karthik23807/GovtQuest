import { useTranslation } from "react-i18next";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Badge from "./Badge";
import "../styles/dashboard-placeholder.css";

export default function DashboardPlaceholder({ titleKey }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const outlet = useOutletContext() || {};
  const { isLoading = false, error = null, refetch } = outlet;
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q")?.trim();
  const isProfile = titleKey === "dashboard.nav.profile";
  const isSearch = titleKey === "dashboard.search.results";

  if (isLoading) {
    return (
      <section className="dashboard-placeholder dashboard-placeholder--loading" aria-hidden="true">
        <div className="dashboard-placeholder__skeleton-title" />
        <div className="dashboard-placeholder__skeleton-text" />
        <div className="dashboard-placeholder__skeleton-block" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="dashboard-placeholder dashboard-placeholder--error"
        aria-live="polite"
      >
        <h1 className="dashboard-placeholder__error-title">
          {t("dashboard.error.title")}
        </h1>
        <p className="dashboard-placeholder__error-description">
          {t("dashboard.error.description")}
        </p>
        {typeof refetch === "function" && (
          <button
            type="button"
            className="dashboard-placeholder__retry"
            onClick={refetch}
          >
            {t("dashboard.error.retry")}
          </button>
        )}
      </section>
    );
  }

  return (
    <section
      className="dashboard-placeholder"
      aria-labelledby="dashboard-placeholder-heading"
    >
      <div className="dashboard-placeholder__header">
        <h1 id="dashboard-placeholder-heading" className="dashboard-placeholder__title">
          {t(titleKey)}
        </h1>
        
      </div>

      {isProfile && user ? (
        <dl className="dashboard-placeholder__profile">
          <div className="dashboard-placeholder__profile-item">
            <dt className="dashboard-placeholder__profile-label">{t("dashboard.profile.nameLabel")}</dt>
            <dd className="dashboard-placeholder__profile-value">{user.name}</dd>
          </div>
          <div className="dashboard-placeholder__profile-item">
            <dt className="dashboard-placeholder__profile-label">{t("dashboard.profile.emailLabel")}</dt>
            <dd className="dashboard-placeholder__profile-value dashboard-placeholder__profile-value--email">{user.email}</dd>
          </div>
          <div className="dashboard-placeholder__profile-item dashboard-placeholder__profile-item--status">
            <dt className="dashboard-placeholder__profile-label">{t("dashboard.profile.statusLabel")}</dt>
            <dd className="dashboard-placeholder__profile-status">
              <Badge tone="new">
                {user.isEmailVerified
                  ? t("dashboard.profile.verified")
                  : t("dashboard.profile.unverified")}
              </Badge>
            </dd>
          </div>
        </dl>
      ) : null}

      <p className="dashboard-placeholder__description">
        {!isSearch && (
          <span className="dashboard-placeholder__badge">
            <Badge tone="soon">{t("dashboard.placeholder.comingSoon")}</Badge>
          </span>
        )}
        <span>
          {isSearch
            ? (query ? t("dashboard.search.emptyResults", { query }) : t("dashboard.search.emptyQuery"))
            : t("dashboard.placeholder.description")}
        </span>
      </p>
    </section>
  );
}
