import { useTranslation } from "react-i18next";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LatestNotifications from "./LatestNotifications";
import NotificationTicker from "./NotificationTicker";
import StatCardGrid from "./StatCardGrid";
import UpcomingExams from "./UpcomingExams";
import WelcomeCard from "./WelcomeCard";
import "../styles/dashboard-home.css";

function DashboardSkeleton() {
  return (
    <div className="dashboard-home__skeleton" aria-hidden="true">
      <div className="dashboard-home__skeleton-line" />
      <div className="dashboard-home__skeleton-hero" />
      <div className="dashboard-home__skeleton-stats">
        {["first", "second", "third", "fourth"].map((item) => (
          <div
            key={item}
            className="dashboard-home__skeleton-stat"
          />
        ))}
      </div>
      <div className="dashboard-home__skeleton-columns">
        <div className="dashboard-home__skeleton-panel" />
        <div className="dashboard-home__skeleton-panel" />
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
        className="dashboard-home__error"
        aria-live="polite"
      >
        <h1 className="dashboard-home__error-title">
          {t("dashboard.error.title")}
        </h1>
        <p className="dashboard-home__error-description">
          {t("dashboard.error.description")}
        </p>
        <button
          type="button"
          className="dashboard-home__retry"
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
    <div className="dashboard-home">
      <NotificationTicker items={data.ticker} />
      <WelcomeCard name={displayName} />
      <StatCardGrid stats={data.stats} />
      <div className="dashboard-home__columns">
        <UpcomingExams exams={data.upcomingExams} locale={i18n.language} />
        <LatestNotifications notifications={data.notifications} />
      </div>
    </div>
  );
}
