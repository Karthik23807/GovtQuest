import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import {
  getLangCode,
  pickBilingualField,
  resolveLocalizedValue,
} from "./eligibilityState";
import "./styles/eligibility-modal.css";

function isSafeExternalUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function ExamDetailsModal({
  isOpen,
  post,
  result,
  isLoading,
  error,
  onRetry,
  isSaved,
  onToggleSave,
  onClose,
}) {
  const { t, i18n } = useTranslation();
  const dialogRef = useRef(null);
  const lang = getLangCode(i18n.language);
  const notSpecified = t("dashboard.eligibility.notSpecified");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  const rules = Array.isArray(post?.rules) ? post.rules : [];
  const ageSummaryText = rules.length > 0
    ? rules
        .map((rule) => {
          const text = pickBilingualField(rule, "ageLimitEn", "ageLimitTa", lang, notSpecified);
          if (rules.length > 1 && (rule.trackNameEn || rule.trackNameTa)) {
            const track = pickBilingualField(rule, "trackNameEn", "trackNameTa", lang, "");
            return `${track}: ${text}`;
          }
          return text;
        })
        .join(" | ")
    : notSpecified;

  const relaxationText = rules.length > 0
    ? rules
        .map((rule) =>
          pickBilingualField(rule, "categoryRelaxationEn", "categoryRelaxationTa", lang, notSpecified),
        )
        .filter((val, idx, arr) => arr.indexOf(val) === idx)
        .join(" | ")
    : notSpecified;

  const sourceUrl = isSafeExternalUrl(post?.officialSourceUrl) ? post.officialSourceUrl.trim() : null;
  const checklist = Array.isArray(result?.checklist) ? result.checklist : [];

  return (
    <dialog
      ref={dialogRef}
      className="ec-modal"
      aria-labelledby="ec-modal-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      {isOpen && (
        <div className="ec-modal__inner">
          <div className="ec-modal__header">
            <div className="ec-modal__heading-wrap">
              <span className="ec-modal__board">
                {post
                  ? pickBilingualField(post, "boardNameEn", "boardNameTa", lang, post.board)
                  : t("dashboard.eligibility.modal.loadingTitle")}
              </span>
              <h2 id="ec-modal-title" className="ec-modal__title">
                {post
                  ? pickBilingualField(post, "titleEn", "titleTa", lang, post.slug)
                  : t("dashboard.eligibility.modal.loadingTitle")}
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
            {isLoading && (
              <div className="ec-modal__state" role="status" aria-live="polite">
                <Loader2 size={20} className="ec-btn__spinner" aria-hidden="true" />
                <p>{t("dashboard.eligibility.modal.loadingBody")}</p>
              </div>
            )}

            {!isLoading && error && (
              <div className="ec-modal__state" role="alert">
                <AlertCircle size={20} aria-hidden="true" />
                <p>{error}</p>
                {typeof onRetry === "function" && (
                  <button
                    type="button"
                    className="ec-btn ec-btn--secondary"
                    onClick={onRetry}
                  >
                    {t("dashboard.eligibility.states.retryButton")}
                  </button>
                )}
              </div>
            )}

            {!isLoading && !error && post && (
              <>
                {result && (
                  <div className="ec-modal__badges">
                    <span
                      className={`ec-status-pill ${
                        result.status === "eligible"
                          ? "ec-status-pill--eligible"
                          : result.status === "not_eligible"
                            ? "ec-status-pill--ineligible"
                            : "ec-status-pill--action"
                      }`}
                    >
                      {result.status === "eligible" ? (
                        <CheckCircle2 size={14} aria-hidden="true" />
                      ) : result.status === "not_eligible" ? (
                        <XCircle size={14} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={14} aria-hidden="true" />
                      )}
                      <span>
                        {result.status === "eligible"
                          ? t("dashboard.eligibility.status.eligible")
                          : result.status === "not_eligible"
                            ? t("dashboard.eligibility.status.notEligible")
                            : t("dashboard.eligibility.status.cannotDetermine")}
                      </span>
                    </span>
                  </div>
                )}

                <dl className="ec-modal__facts">
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.examLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(post, "examNameEn", "examNameTa", lang, notSpecified)}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.notificationLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "notificationTitleEn",
                        "notificationTitleTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.notificationDateLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {resolveLocalizedValue(post.notificationDate, lang, notSpecified)}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.ageCalculationDateLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {resolveLocalizedValue(post.ageCalculationDate, lang, notSpecified)}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.card.ageLimitLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">{ageSummaryText}</dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.categoryRelaxationLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">{relaxationText}</dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.educationalQualLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "educationalQualEn",
                        "educationalQualTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.card.minQualificationLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "minQualificationEn",
                        "minQualificationTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.eligibleCandidatesLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "eligibleCandidatesEn",
                        "eligibleCandidatesTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.physicalStandardsLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "physicalStandardsEn",
                        "physicalStandardsTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.otherConditionsLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {pickBilingualField(
                        post,
                        "otherConditionsEn",
                        "otherConditionsTa",
                        lang,
                        notSpecified,
                      )}
                    </dd>
                  </div>
                  <div className="ec-meta-row">
                    <dt className="ec-meta-row__label">
                      {t("dashboard.eligibility.modal.officialSourceLabel")}
                    </dt>
                    <dd className="ec-meta-row__value">
                      {sourceUrl ? (
                        <a
                          href={sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ec-modal__link"
                        >
                          <span>{post.officialSourceLabel || sourceUrl}</span>
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : (
                        resolveLocalizedValue(post.officialSourceLabel, lang, notSpecified)
                      )}
                    </dd>
                  </div>
                </dl>

                {checklist.length > 0 && (
                  <div>
                    <p className="ec-checklist__heading">
                      {t("dashboard.eligibility.card.checklistStatus")}
                    </p>
                    <ul className="ec-checklist__items">
                      {checklist.map((item, idx) => (
                        <li
                          key={`${item.id}-${idx}`}
                          className={`ec-checklist__item ${
                            item.outcome === "pass"
                              ? "ec-checklist__item--met"
                              : item.outcome === "fail"
                                ? "ec-checklist__item--fail"
                                : item.outcome === "info"
                                  ? "ec-checklist__item--info"
                                  : "ec-checklist__item--missing"
                          }`}
                        >
                          {item.outcome === "pass" ? (
                            <Check
                              size={15}
                              className="ec-checklist__icon ec-checklist__icon--met"
                              aria-hidden="true"
                            />
                          ) : item.outcome === "fail" ? (
                            <AlertCircle
                              size={15}
                              className="ec-checklist__icon ec-checklist__icon--fail"
                              aria-hidden="true"
                            />
                          ) : item.outcome === "info" ? (
                            <Info
                              size={15}
                              className="ec-checklist__icon ec-checklist__icon--info"
                              aria-hidden="true"
                            />
                          ) : (
                            <HelpCircle
                              size={15}
                              className="ec-checklist__icon ec-checklist__icon--missing"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {lang === "ta"
                              ? item.textTa || item.textEn
                              : item.textEn || item.textTa}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="ec-modal__notice">
                  {t("dashboard.eligibility.modal.officialNotice")}
                </p>
              </>
            )}
          </div>

          <div className="ec-modal__footer">
            {post?.id && (
              <button
                type="button"
                className="ec-btn ec-btn--secondary"
                aria-pressed={isSaved}
                onClick={() => onToggleSave(post.id)}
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
            )}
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
