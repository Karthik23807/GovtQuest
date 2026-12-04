import { useTranslation } from "react-i18next";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Badge from "./Badge";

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
      <section className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-xl" aria-hidden="true">
        <div className="h-7 w-48 animate-pulse rounded bg-surface-container-high" />
        <div className="mt-space-md h-4 w-80 max-w-full animate-pulse rounded bg-surface-container-high" />
        <div className="mt-space-lg h-24 animate-pulse rounded bg-surface-container-high" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-lg"
        aria-live="polite"
      >
        <h1 className="text-headline-sm text-on-surface">
          {t("dashboard.error.title")}
        </h1>
        <p className="mt-space-sm text-body-md text-on-surface-variant">
          {t("dashboard.error.description")}
        </p>
        {typeof refetch === "function" && (
          <button
            type="button"
            className="mt-space-md min-h-11 rounded bg-primary px-space-md text-label-lg text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed"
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
      className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-xl"
      aria-labelledby="dashboard-placeholder-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-space-md">
        <h1 id="dashboard-placeholder-heading" className="text-headline-md text-on-surface">
          {t(titleKey)}
        </h1>
        <Link
          to="/dashboard"
          className="rounded text-label-md text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t("dashboard.placeholder.backToOverview")}
        </Link>
      </div>

      {isProfile && user ? (
        <dl className="mt-space-lg grid gap-space-md sm:grid-cols-2">
          <div className="rounded-lg border border-outline-variant/30 bg-surface-container p-space-md">
            <dt className="text-label-md text-on-surface-variant">{t("dashboard.profile.nameLabel")}</dt>
            <dd className="mt-space-xs text-body-lg font-medium text-on-surface">{user.name}</dd>
          </div>
          <div className="rounded-lg border border-outline-variant/30 bg-surface-container p-space-md">
            <dt className="text-label-md text-on-surface-variant">{t("dashboard.profile.emailLabel")}</dt>
            <dd className="mt-space-xs break-all text-body-lg font-medium text-on-surface">{user.email}</dd>
          </div>
          <div className="rounded-lg border border-outline-variant/30 bg-surface-container p-space-md sm:col-span-2">
            <dt className="text-label-md text-on-surface-variant">{t("dashboard.profile.statusLabel")}</dt>
            <dd className="mt-space-xs">
              <Badge tone="new">
                {user.isEmailVerified
                  ? t("dashboard.profile.verified")
                  : t("dashboard.profile.unverified")}
              </Badge>
            </dd>
          </div>
        </dl>
      ) : null}

      <p className="mt-space-md text-body-md text-on-surface-variant">
        {isSearch
          ? (query ? t("dashboard.search.emptyResults", { query }) : t("dashboard.search.emptyQuery"))
          : t("dashboard.placeholder.description")}
      </p>
    </section>
  );
}
