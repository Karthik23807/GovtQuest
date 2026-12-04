import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";

const tones = {
  primary: { tile: "bg-primary/10 text-primary", count: "text-primary" },
  secondary: {
    tile: "bg-secondary/10 text-secondary",
    count: "text-secondary",
  },
  tertiary: { tile: "bg-tertiary/10 text-tertiary", count: "text-tertiary" },
  primaryFixed: {
    tile: "bg-primary-fixed/10 text-primary-fixed",
    count: "text-primary-fixed",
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
      className="flex min-h-36 flex-col justify-between gap-space-md rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-md transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="flex items-start justify-between gap-space-md">
        <span
          className={`grid h-10 w-10 place-items-center rounded-lg ${color.tile}`}
          aria-hidden="true"
        >
          <Icon name={icon} />
        </span>
        <span className={`text-headline-sm ${color.count}`}>
          {formattedCount}
        </span>
      </div>
      <div>
        <h2 className="text-label-lg text-on-surface">{title}</h2>
        <p className="mt-space-xs text-body-sm text-on-surface-variant">
          {subtitle}
        </p>
      </div>
    </Link>
  );
}
