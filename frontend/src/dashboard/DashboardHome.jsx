import { useTranslation } from "react-i18next";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LatestNotifications from "./LatestNotifications";
import NotificationTicker from "./NotificationTicker";
import StatCardGrid from "./StatCardGrid";
import UpcomingExams from "./UpcomingExams";
import WelcomeCard from "./WelcomeCard";

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-space-lg" aria-hidden="true">
      <div className="h-11 animate-pulse rounded-lg bg-surface-container-high" />
      <div className="h-44 animate-pulse rounded-lg bg-surface-container-high" />
      <div className="grid grid-cols-2 gap-space-md lg:grid-cols-4">
        {["first", "second", "third", "fourth"].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-lg bg-surface-container-high"
          />
        ))}
      </div>
      <div className="grid gap-space-lg lg:grid-cols-2">
        <div className="h-56 animate-pulse rounded-lg bg-surface-container-high" />
        <div className="h-56 animate-pulse rounded-lg bg-surface-container-high" />
      </div>
    </div>
  );
}

export default function DashboardHome() {
  const { i18n, t } = useTranslation();
  const { user } = useAuth();
  const { data, error, isLoading, refetch } = useOutletContext();

  if (isLoading) return <DashboardSkeleton />;
  if (error || !data) {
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
        <button
          type="button"
          className="mt-space-md min-h-11 rounded bg-primary px-space-md text-label-lg text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed"
          onClick={refetch}
        >
          {t("dashboard.error.retry")}
        </button>
      </section>
    );
  }

  const displayName =
    user?.name?.trim() ||
    data.user?.name ||
    t("dashboard.welcome.fallbackName");
  return (
    <div className="flex flex-col gap-space-lg">
      <NotificationTicker items={data.ticker} />
      <WelcomeCard name={displayName} />
      <StatCardGrid stats={data.stats} />
      <div className="grid gap-space-lg lg:grid-cols-2">
        <UpcomingExams exams={data.upcomingExams} locale={i18n.language} />
        <LatestNotifications notifications={data.notifications} />
      </div>
    </div>
  );
}
