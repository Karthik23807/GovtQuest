import { useTranslation } from "react-i18next";
import Badge from "./Badge";
import Icon from "./Icon";

const iconStyles = {
  new: { icon: "notifications_active", className: "bg-primary-container/20 text-primary-container" },
  soon: { icon: "description", className: "bg-surface-container-highest text-on-surface-variant" },
  info: { icon: "description", className: "bg-surface-container-highest text-on-surface-variant" },
};

export default function NotificationCard({ notification }) {
  const { t } = useTranslation();
  const iconStyle = iconStyles[notification.status] || iconStyles.info;
  return (
    <article className="flex items-start justify-between gap-space-md rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-md">
      <div className="flex min-w-0 items-start gap-space-md">
        <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg ${iconStyle.className}`} aria-hidden="true"><Icon name={iconStyle.icon} className="text-xl" /></span>
        <div className="min-w-0">
          <h3 className="truncate text-label-lg text-on-surface">{notification.title}</h3>
          <p className="mt-space-xs truncate text-body-sm text-on-surface-variant">{notification.summary}</p>
        </div>
      </div>
      <Badge tone={notification.status}>{t(`dashboard.notification.status.${notification.status}`)}</Badge>
    </article>
  );
}
