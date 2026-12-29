import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  HelpCircle,
  Info,
  XCircle,
} from "lucide-react";
import {
  getLangCode,
  pickBilingualField,
  resolveLocalizedValue,
} from "./eligibilityState";

function getStatusPresentation(status, t) {
  if (status === "eligible") {
    return {
      cardClass: "ec-card--eligible",
      pillClass: "ec-status-pill--eligible",
      summaryClass: "ec-result-summary--eligible",
      label: t("dashboard.eligibility.status.eligible"),
      Icon: CheckCircle2,
    };
  }
  if (status === "not_eligible") {
    return {
      cardClass: "ec-card--ineligible",
      pillClass: "ec-status-pill--ineligible",
      summaryClass: "ec-result-summary--ineligible",
      label: t("dashboard.eligibility.status.notEligible"),
      Icon: XCircle,
    };
  }
  return {
    cardClass: "ec-card--action",
    pillClass: "ec-status-pill--action",
    summaryClass: "ec-result-summary--action",
    label: t("dashboard.eligibility.status.cannotDetermine"),
    Icon: AlertTriangle,
  };
}

function getChecklistMeta(outcome) {
  if (outcome === "pass") {
    return {
      itemClass: "ec-checklist__item--met",
      iconClass: "ec-checklist__icon--met",
      Icon: Check,
    };
  }
  if (outcome === "fail") {
    return {
      itemClass: "ec-checklist__item--fail",
      iconClass: "ec-checklist__icon--fail",
      Icon: AlertCircle,
    };
  }
  if (outcome === "info") {
    return {
      itemClass: "ec-checklist__item--info",
      iconClass: "ec-checklist__icon--info",
      Icon: Info,
    };
  }
  return {
    itemClass: "ec-checklist__item--missing",
    iconClass: "ec-checklist__icon--missing",
    Icon: HelpCircle,
  };
}

export default function ExamEligibilityCard({
  result,
  isSaved,
  onToggleSave,
  onViewDetails,
}) {
  const { t, i18n } = useTranslation();
  const lang = getLangCode(i18n.language);
  const notSpecified = t("dashboard.eligibility.notSpecified");
  const post = result.post || {};
  const rules = Array.isArray(post.rules) ? post.rules : [];
  const primaryRule = rules[0] || {};

  const { cardClass, pillClass, summaryClass, label, Icon: StatusIcon } =
    getStatusPresentation(result.status, t);

  const postTitle = pickBilingualField(post, "titleEn", "titleTa", lang, notSpecified);
  const boardName = pickBilingualField(
    post,
    "boardNameEn",
    "boardNameTa",
    lang,
    result.board || notSpecified,
  );
  const ageLimit = pickBilingualField(
    primaryRule,
    "ageLimitEn",
    "ageLimitTa",
    lang,
    notSpecified,
  );
  const minQual = pickBilingualField(
    post,
    "minQualificationEn",
    "minQualificationTa",
    lang,
    notSpecified,
  );
  const notificationDate = resolveLocalizedValue(
    post.notificationDate,
    lang,
    notSpecified,
  );
  const summaryText = resolveLocalizedValue(
    result.resultSummary,
    lang,
    label,
  );
  const checklist = Array.isArray(result.checklist) ? result.checklist : [];

  return (
    <article className={`ec-card ${cardClass}`}>
      <div>
        <div className="ec-card__header">
          <div className="ec-card__heading">
            <span className="ec-card__board">{boardName}</span>
            <h3 className="ec-card__title">{postTitle}</h3>
          </div>
          <div className="ec-card__badges">
            <span className={`ec-status-pill ${pillClass}`}>
              <StatusIcon size={14} aria-hidden="true" />
              <span>{label}</span>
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
                      title: postTitle,
                    })
                  : t("dashboard.eligibility.card.bookmark", {
                      title: postTitle,
                    })
              }
              onClick={() => onToggleSave(post.id)}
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
          <p className={`ec-result-summary ${summaryClass}`}>{summaryText}</p>

          <dl className="ec-meta-list">
            <div className="ec-meta-row">
              <dt className="ec-meta-row__label">
                {t("dashboard.eligibility.card.ageLimitLabel")}
              </dt>
              <dd className="ec-meta-row__value">{ageLimit}</dd>
            </div>
            <div className="ec-meta-row">
              <dt className="ec-meta-row__label">
                {t("dashboard.eligibility.card.minQualificationLabel")}
              </dt>
              <dd className="ec-meta-row__value">{minQual}</dd>
            </div>
            <div className="ec-meta-row">
              <dt className="ec-meta-row__label">
                {t("dashboard.eligibility.modal.notificationDateLabel")}
              </dt>
              <dd className="ec-meta-row__value">{notificationDate}</dd>
            </div>
          </dl>

          {checklist.length > 0 && (
            <div>
              <p className="ec-checklist__heading">
                {result.status === "eligible"
                  ? t("dashboard.eligibility.card.checklistsMet")
                  : t("dashboard.eligibility.card.checklistStatus")}
              </p>
              <ul className="ec-checklist__items">
                {checklist.map((item, idx) => {
                  const { itemClass, iconClass, Icon } = getChecklistMeta(item.outcome);
                  const text =
                    lang === "ta"
                      ? item.textTa || item.textEn
                      : item.textEn || item.textTa;
                  return (
                    <li
                      key={`${item.id}-${idx}`}
                      className={`ec-checklist__item ${itemClass}`}
                    >
                      <Icon
                        size={15}
                        className={`ec-checklist__icon ${iconClass}`}
                        aria-hidden="true"
                      />
                      <span>{text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="ec-card__footer">
        <span className="ec-card__footer-note ec-card__footer-note--muted">
          {result.selectedTrack
            ? `${t("dashboard.eligibility.card.trackLabel")}: ${
                lang === "ta"
                  ? result.selectedTrack.ta || result.selectedTrack.en
                  : result.selectedTrack.en
              }`
            : pickBilingualField(
                post,
                "examNameEn",
                "examNameTa",
                lang,
                notSpecified,
              )}
        </span>
        <button
          type="button"
          className="ec-details-btn"
          onClick={() => onViewDetails(post.id, result)}
        >
          <span>{t("dashboard.eligibility.card.viewDetails")}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
