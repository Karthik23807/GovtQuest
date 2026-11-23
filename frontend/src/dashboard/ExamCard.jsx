import { useTranslation } from "react-i18next";
import { daysUntil, formatExamDate } from "../lib/date";

const accentClasses = { primary: "text-primary", secondary: "text-secondary" };
const SOON_DAYS_THRESHOLD = 60;

export default function ExamCard({ exam, locale }) {
  const { t } = useTranslation();
  const days = daysUntil(exam.examDate);
  const daysLabel = days < 0
    ? t("dashboard.exam.past")
    : days === 0
      ? t("dashboard.exam.today")
      : days === 1
        ? t("dashboard.exam.tomorrow")
        : t("dashboard.exam.daysLeft", { count: days });
  const countdownClass = days >= 0 && days <= SOON_DAYS_THRESHOLD ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container-highest text-on-surface-variant";

  return (
    <article className="flex items-center justify-between gap-space-md rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-md">
      <div className="flex min-w-0 items-center gap-space-md">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-surface-container-highest text-headline-sm ${accentClasses[exam.accent] || accentClasses.primary}`}>{exam.shortName}</span>
        <div className="min-w-0">
          <h3 className="truncate text-label-lg text-on-surface">{exam.title}</h3>
          <p className="mt-space-xs truncate text-body-sm text-on-surface-variant">{t("dashboard.exam.date", { date: formatExamDate(exam.examDate, locale) })}</p>
        </div>
      </div>
      <span className={`shrink-0 rounded-full px-space-sm py-1 text-label-sm ${countdownClass}`}>{daysLabel}</span>
    </article>
  );
}
