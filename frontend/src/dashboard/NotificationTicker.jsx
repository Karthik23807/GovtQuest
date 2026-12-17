import { useTranslation } from "react-i18next";
import "../styles/notification-ticker.css";

export default function NotificationTicker({ items }) {
  const { t } = useTranslation();
  if (!items?.length) return null;

  const tickerText = items
    .map((item) => (item.textKey ? t(item.textKey) : item.text))
    .filter(Boolean)
    .join(` ${t("dashboard.ticker.separator")} `);

  return (
    <div className="notification-ticker" tabIndex={0} aria-label={t("dashboard.ticker.label")}>
      <span className="notification-ticker__label">{t("dashboard.ticker.live")}</span>
      <div className="notification-ticker__viewport">
        <div className="notification-ticker__track">
          <span className="notification-ticker__item">{tickerText}</span>
          <span className="notification-ticker__item notification-ticker__item--duplicate" aria-hidden="true">{tickerText}</span>
        </div>
      </div>
    </div>
  );
}
