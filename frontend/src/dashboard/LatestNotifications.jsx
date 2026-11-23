import { useTranslation } from "react-i18next";
import NotificationCard from "./NotificationCard";
import SectionHeader from "./SectionHeader";

export default function LatestNotifications({ notifications }) {
  const { t } = useTranslation();
  return (
    <section className="flex min-w-0 flex-col gap-space-md" aria-labelledby="latest-notifications-heading">
      <div id="latest-notifications-heading"><SectionHeader title={t("dashboard.notification.title")} to="/dashboard/notifications" /></div>
      {notifications?.length ? (
        <div className="flex flex-col gap-space-sm">{notifications.map((notification) => <NotificationCard key={notification.id} notification={notification} />)}</div>
      ) : (
        <p className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-md text-body-md text-on-surface-variant">{t("dashboard.empty.notifications")}</p>
      )}
    </section>
  );
}
