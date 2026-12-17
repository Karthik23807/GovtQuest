import { useTranslation } from "react-i18next";
import Badge from "./Badge";
import Icon from "./Icon";
import "../styles/notification-card.css";

const iconStyles = {
  new: { icon: "notifications_active", className: "notification-card__icon--new" },
  soon: { icon: "description", className: "notification-card__icon--default" },
  info: { icon: "description", className: "notification-card__icon--default" },
};

export default function NotificationCard({ notification }) {
  const { t } = useTranslation();
  const iconStyle = iconStyles[notification.status] || iconStyles.info;
  return (
    <article className="notification-card">
      <div className="notification-card__main">
        <span className={`notification-card__icon ${iconStyle.className}`} aria-hidden="true"><Icon name={iconStyle.icon} className="dashboard-icon--xl" /></span>
        <div className="notification-card__copy">
          <h3 className="notification-card__title">{notification.title}</h3>
          <p className="notification-card__summary">{notification.summary}</p>
        </div>
      </div>
      <Badge tone={notification.status}>{t(`dashboard.notification.status.${notification.status}`)}</Badge>
    </article>
  );
}
