import { useTranslation } from "react-i18next";
import NotificationCard from "./NotificationCard";
import SectionHeader from "./SectionHeader";
import "../styles/latest-notifications.css";

export default function LatestNotifications({ notifications }) {
  const { t } = useTranslation();
  return (
    <section className="latest-notifications" aria-labelledby="latest-notifications-heading">
      <div id="latest-notifications-heading"><SectionHeader title={t("dashboard.notification.title")} to="/dashboard/notifications" /></div>
      {notifications?.length ? (
        <div className="latest-notifications__list">{notifications.map((notification) => <NotificationCard key={notification.id} notification={notification} />)}</div>
      ) : (
        <p className="latest-notifications__empty">{t("dashboard.empty.notifications")}</p>
      )}
    </section>
  );
}
