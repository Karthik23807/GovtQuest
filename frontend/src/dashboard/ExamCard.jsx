import { useTranslation } from "react-i18next";
import { daysUntil, formatExamDate } from "../lib/date";
import "../styles/exam-card.css";

const accentClasses = { primary: "exam-card__short-name--primary", secondary: "exam-card__short-name--secondary" };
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
  const countdownClass = days >= 0 && days <= SOON_DAYS_THRESHOLD ? "exam-card__countdown--soon" : "exam-card__countdown--default";

  return (
    <article className="exam-card">
      <div className="exam-card__main">
        <span className={`exam-card__short-name ${accentClasses[exam.accent] || accentClasses.primary}`}>{exam.shortName}</span>
        <div className="exam-card__copy">
          <h3 className="exam-card__title">{exam.title}</h3>
          <p className="exam-card__date">{t("dashboard.exam.date", { date: formatExamDate(exam.examDate, locale) })}</p>
        </div>
      </div>
      <span className={`exam-card__countdown ${countdownClass}`}>{daysLabel}</span>
    </article>
  );
}
