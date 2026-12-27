import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
} from "lucide-react";

export default function ExamEligibilityCard({
  exam,
  isSaved,
  onToggleSave,
  onViewDetails,
}) {
  const { t } = useTranslation();
  const isEligible = exam.status === "eligible";
  const examTitle = t(exam.titleKey);

  return (
    <article
      className={`ec-card ${
        isEligible ? "ec-card--eligible" : "ec-card--action"
      }`}
    >
      <div>
        <div className="ec-card__header">
          <div className="ec-card__heading">
            <span className="ec-card__board">{t(exam.boardKey)}</span>
            <h3 className="ec-card__title">{examTitle}</h3>
          </div>
          <div className="ec-card__badges">
            <span
              className={`ec-status-pill ${
                isEligible
                  ? "ec-status-pill--eligible"
                  : "ec-status-pill--action"
              }`}
            >
              {isEligible ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <AlertTriangle size={14} aria-hidden="true" />
              )}
              <span>
                {isEligible
                  ? t("dashboard.eligibility.status.eligible")
                  : t("dashboard.eligibility.status.actionNeeded")}
              </span>
            </span>
            <button
              type="button"
              className={`ec-bookmark-btn ${
                isSaved ? "ec-bookmark-btn--saved" : ""
              }`}
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? t("dashboard.eligibility.card.removeBookmark", {
                      title: examTitle,
                    })
                  : t("dashboard.eligibility.card.bookmark", {
                      title: examTitle,
                    })
              }
              onClick={() => onToggleSave(exam.id)}
            >
              <Bookmark
                size={18}
                fill={isSaved ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className="ec-card__body">
          <dl className="ec-meta-list">
            <div className="ec-meta-row">
              <dt className="ec-meta-row__label">
                {t("dashboard.eligibility.card.ageLimitLabel")}
              </dt>
              <dd className="ec-meta-row__value">{t(exam.ageLimitKey)}</dd>
            </div>
            <div className="ec-meta-row">
              <dt className="ec-meta-row__label">
                {t("dashboard.eligibility.card.minQualificationLabel")}
              </dt>
              <dd className="ec-meta-row__value">
                {t(exam.minQualificationKey)}
              </dd>
            </div>
          </dl>

          <div>
            <p className="ec-checklist__heading">
              {t(exam.checklistHeadingKey)}
            </p>
            <ul className="ec-checklist__items">
              {exam.checklist.map((item) => (
                <li
                  key={item.id}
                  className={`ec-checklist__item ${
                    item.met
                      ? "ec-checklist__item--met"
                      : "ec-checklist__item--missing"
                  }`}
                >
                  {item.met ? (
                    <Check
                      size={15}
                      className="ec-checklist__icon ec-checklist__icon--met"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      size={15}
                      className="ec-checklist__icon ec-checklist__icon--missing"
                      aria-hidden="true"
                    />
                  )}
                  <span>{t(item.textKey, item.params)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="ec-card__footer">
        <span
          className={`ec-card__footer-note ${
            exam.footerTone === "secondary"
              ? "ec-card__footer-note--secondary"
              : "ec-card__footer-note--muted"
          }`}
        >
          {t(exam.footerNoteKey)}
        </span>
        <button
          type="button"
          className="ec-details-btn"
          onClick={() => onViewDetails(exam)}
        >
          <span>{t("dashboard.eligibility.card.viewDetails")}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
