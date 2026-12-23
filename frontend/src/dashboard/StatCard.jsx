import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";
import "../styles/stat-card.css";

const tones = {
  primary: { tile: "stat-card__tile--primary", count: "stat-card__count--primary" },
  secondary: {
    tile: "stat-card__tile--secondary",
    count: "stat-card__count--secondary",
  },
  tertiary: { tile: "stat-card__tile--tertiary", count: "stat-card__count--tertiary" },
  primaryFixed: {
    tile: "stat-card__tile--primary-fixed",
    count: "stat-card__count--primary-fixed",
  },
};

export default function StatCard({ count, icon, subtitle, title, to, tone }) {
  const { i18n } = useTranslation();
  const color = tones[tone] || tones.primary;
  const locale = i18n.language?.startsWith("ta") ? "ta-IN" : "en-IN";
  const formattedCount =
    count === null || count === undefined
      ? "--"
      : new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(count);

  return (
    <Link
      to={to}
      className="stat-card"
    >
      <div className="stat-card__top">
        <span
          className={`stat-card__tile ${color.tile}`}
          aria-hidden="true"
        >
          <Icon name={icon} />
        </span>
        <span className={`stat-card__count ${color.count}`}>
          {formattedCount}
        </span>
      </div>
      <div>
        <h2 className="stat-card__title">{title}</h2>
        <p className="stat-card__subtitle">
          {subtitle}
        </p>
      </div>
    </Link>
  );
}
