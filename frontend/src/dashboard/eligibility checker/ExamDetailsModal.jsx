import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import "./styles/eligibility-modal.css";

export default function ExamDetailsModal({
  exam,
  isSaved,
  onToggleSave,
  onClose,
}) {
  const { t } = useTranslation();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (exam && !dialog.open) {
      dialog.showModal();
    } else if (!exam && dialog.open) {
      dialog.close();
    }
  }, [exam]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  const isEligible = exam?.status === "eligible";

  return (
    <dialog
      ref={dialogRef}
      className="ec-modal"
      aria-labelledby="ec-modal-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      {exam && (
        <div className="ec-modal__inner">
          <div className="ec-modal__header">
            <div className="ec-modal__heading-wrap">
              <span className="ec-modal__board">{t(exam.boardKey)}</span>
              <h2 id="ec-modal-title" className="ec-modal__title">
                {t(exam.titleKey)}
              </h2>
            </div>
            <button
              type="button"
              className="ec-modal__close"
              aria-label={t("dashboard.eligibility.modal.closeAriaLabel")}
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="ec-modal__body">
            <div className="ec-modal__badges">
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
              <span className="ec-sample-pill">
                <Info size={12} aria-hidden="true" />
                <span>{t("dashboard.eligibility.modal.sampleDataBadge")}</span>
              </span>
            </div>

            <p className="ec-modal__overview">{t(exam.overviewKey)}</p>

            <dl className="ec-modal__facts">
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
              <div className="ec-meta-row">
                <dt className="ec-meta-row__label">
                  {t("dashboard.eligibility.modal.marksCriteriaLabel")}
                </dt>
                <dd className="ec-meta-row__value">{t(exam.marksNoteKey)}</dd>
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

            <p className="ec-modal__notice">{t(exam.officialNoteKey)}</p>
          </div>

          <div className="ec-modal__footer">
            <button
              type="button"
              className="ec-btn ec-btn--secondary"
              aria-pressed={isSaved}
              onClick={() => onToggleSave(exam.id)}
            >
              <Bookmark
                size={16}
                fill={isSaved ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span>
                {isSaved
                  ? t("dashboard.eligibility.modal.savedButton")
                  : t("dashboard.eligibility.modal.saveButton")}
              </span>
            </button>
            <button
              type="button"
              className="ec-btn ec-btn--primary"
              onClick={onClose}
            >
              {t("dashboard.eligibility.modal.closeButton")}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
