import { useTranslation } from "react-i18next";

export default function NotificationTicker({ items }) {
  const { t } = useTranslation();
  if (!items?.length) return null;

  const tickerText = items
    .map((item) => (item.textKey ? t(item.textKey) : item.text))
    .filter(Boolean)
    .join(` ${t("dashboard.ticker.separator")} `);

  return (
    <div className="group flex min-w-0 items-center gap-space-md overflow-hidden rounded-lg border border-outline-variant/30 bg-surface-container-high px-space-md py-space-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:overflow-x-auto" tabIndex={0} aria-label={t("dashboard.ticker.label")}>
      <span className="shrink-0 rounded bg-secondary px-space-xs py-0.5 text-label-sm uppercase text-on-secondary">{t("dashboard.ticker.live")}</span>
      <div className="min-w-0 overflow-hidden whitespace-nowrap motion-reduce:overflow-visible motion-reduce:whitespace-normal">
        <div className="flex w-max min-w-full animate-dashboard-marquee text-body-sm text-on-surface-variant group-hover:[animation-play-state:paused] group-focus:[animation-play-state:paused] motion-reduce:block motion-reduce:w-auto motion-reduce:animate-none">
          <span className="shrink-0 pr-space-xl">{tickerText}</span>
          <span className="shrink-0 pr-space-xl motion-reduce:hidden" aria-hidden="true">{tickerText}</span>
        </div>
      </div>
    </div>
  );
}
