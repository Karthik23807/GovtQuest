import { useTranslation } from "react-i18next";
import { getLangCode, pickBilingualField } from "../eligibility checker/eligibilityState.js";
import Icon from "../Icon";
import AdminModalFrame from "./AdminModalFrame";
import { buildPostPublishReview } from "./adminEligibilityState.js";

function CheckStatusRow({ ok, label, detail }) {
  return (
    <li className={`ad-review-check ${ok ? "ad-review-check--pass" : "ad-review-check--fail"}`}>
      <Icon name={ok ? "check_circle" : "error"} className="dashboard-icon--18" />
      <div className="ad-review-check__copy">
        <span className="ad-review-check__label">{label}</span>
        {detail ? <span className="ad-review-check__detail">{detail}</span> : null}
      </div>
    </li>
  );
}

export default function PublishReviewModal({
  isOpen,
  exam,
  notification,
  post,
  isBusy,
  errorMessage,
  onConfirmPublish,
  onConfirmVerification,
  onEditRule,
  onClose,
}) {
  const { t, i18n } = useTranslation();
  if (!isOpen || !exam || !notification || !post) return null;

  const lang = getLangCode(i18n.language);
  const notSpecified = t("dashboard.adminEligibility.notSpecified");
  const review = buildPostPublishReview(exam, notification, post);

  const examName = pickBilingualField(exam, "nameEn", "nameTa", lang, notSpecified);
  const notifTitle = pickBilingualField(notification, "titleEn", "titleTa", lang, notSpecified);
  const postTitle = pickBilingualField(post, "titleEn", "titleTa", lang, notSpecified);

  const footer = (
    <>
      <button type="button" className="ad-btn ad-btn--ghost" onClick={onClose} disabled={isBusy}>
        {t("dashboard.adminEligibility.actions.cancel")}
      </button>
      <button
        type="button"
        className="ad-btn ad-btn--primary"
        onClick={() => onConfirmPublish(post)}
        disabled={!review.canPublish || isBusy}
      >
        <Icon name="publish" className="dashboard-icon--18" />
        <span>
          {isBusy
            ? t("dashboard.adminEligibility.actions.publishing")
            : t("dashboard.adminEligibility.publishReview.confirmButton")}
        </span>
      </button>
    </>
  );

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-publish-review-title"
      title={t("dashboard.adminEligibility.publishReview.title")}
      subtitle={`${exam.board} • ${postTitle}`}
      wide
      footer={footer}
    >
      {errorMessage ? (
        <div className="ad-alert ad-alert--error" role="alert">
          <Icon name="error" className="dashboard-icon--18" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <section className="ad-review-section">
        <h3 className="ad-review-section__title">
          {t("dashboard.adminEligibility.publishReview.checklistHeading")}
        </h3>
        <ul className="ad-review-checklist">
          <CheckStatusRow
            ok={review.checks.examPublished}
            label={t("dashboard.adminEligibility.publishReview.checks.examPublished")}
            detail={`${examName} (${exam.status}, ${exam.dataAvailability})`}
          />
          <CheckStatusRow
            ok={review.checks.notificationPublished}
            label={t("dashboard.adminEligibility.publishReview.checks.notificationPublished")}
            detail={`${notifTitle} (${notification.status})`}
          />
          <CheckStatusRow
            ok={review.checks.hasValidRule}
            label={t("dashboard.adminEligibility.publishReview.checks.validRule")}
            detail={t("dashboard.adminEligibility.publishReview.activeRuleCount", {
              count: review.validRules.length,
            })}
          />
          <CheckStatusRow
            ok={review.checks.hasValidOfficialUrl}
            label={t("dashboard.adminEligibility.publishReview.checks.officialUrl")}
            detail={review.effectiveSourceUrl || notSpecified}
          />
          <CheckStatusRow
            ok={review.checks.noFlaggedVerification}
            label={t("dashboard.adminEligibility.publishReview.checks.verificationCleared")}
            detail={
              review.flaggedRules.length > 0
                ? t("dashboard.adminEligibility.publishReview.flaggedPendingCount", {
                    count: review.flaggedRules.length,
                  })
                : t("dashboard.adminEligibility.publishReview.verificationClear")
            }
          />
        </ul>
      </section>

      {review.flaggedRules.length > 0 ? (
        <section className="ad-alert ad-alert--warning" role="alert">
          <div className="ad-verification-blocker">
            <div className="ad-verification-blocker__head">
              <Icon name="warning" className="dashboard-icon--18" />
              <strong>{t("dashboard.adminEligibility.publishReview.verificationBlockerTitle")}</strong>
            </div>
            <p>{t("dashboard.adminEligibility.publishReview.verificationBlockerBody")}</p>
            <div className="ad-verification-blocker__items">
              {review.flaggedRules.map((rule) => {
                const note = lang === "ta"
                  ? rule.otherRuleChecks?.verificationNoteTa || rule.otherRuleChecks?.verificationNoteEn
                  : rule.otherRuleChecks?.verificationNoteEn || rule.otherRuleChecks?.verificationNoteTa;
                return (
                  <div key={rule.id} className="ad-verification-blocker__item">
                    <p>{note || t("dashboard.adminEligibility.verification.defaultFlagNote")}</p>
                    <div className="ad-btn-row">
                      <button
                        type="button"
                        className="ad-btn ad-btn--secondary"
                        disabled={isBusy}
                        onClick={() => onConfirmVerification(rule)}
                      >
                        <Icon name="verified" className="dashboard-icon--18" />
                        <span>{t("dashboard.adminEligibility.verification.confirmClearButton")}</span>
                      </button>
                      <button
                        type="button"
                        className="ad-btn ad-btn--ghost"
                        disabled={isBusy}
                        onClick={() => {
                          onClose();
                          onEditRule(exam, notification, post, rule);
                        }}
                      >
                        {t("dashboard.adminEligibility.actions.editRule")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="ad-review-section">
        <h3 className="ad-review-section__title">
          {t("dashboard.adminEligibility.publishReview.summaryHeading")}
        </h3>
        <dl className="ad-review-grid">
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.notificationDate")}</dt>
            <dd>{review.notificationDateDisplay || notSpecified}</dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.ageCalculationDate")}</dt>
            <dd>{review.effectiveAgeCalcDate || notSpecified}</dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.officialSourceUrl")}</dt>
            <dd>
              {review.effectiveSourceUrl ? (
                <a
                  href={review.effectiveSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ad-link"
                >
                  {review.effectiveSourceUrl}
                </a>
              ) : (
                notSpecified
              )}
            </dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.educationalQual")}</dt>
            <dd>{pickBilingualField(post, "educationalQualEn", "educationalQualTa", lang, notSpecified)}</dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.minQualification")}</dt>
            <dd>{pickBilingualField(post, "minQualificationEn", "minQualificationTa", lang, notSpecified)}</dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.physicalStandards")}</dt>
            <dd>{pickBilingualField(post, "physicalStandardsEn", "physicalStandardsTa", lang, notSpecified)}</dd>
          </div>
          <div className="ad-review-grid__row">
            <dt>{t("dashboard.adminEligibility.fields.otherConditions")}</dt>
            <dd>{pickBilingualField(post, "otherConditionsEn", "otherConditionsTa", lang, notSpecified)}</dd>
          </div>
        </dl>

        {review.activeRules.map((rule, index) => (
          <div key={rule.id || index} className="ad-review-rule-card">
            <div className="ad-review-rule-card__head">
              <strong>
                {pickBilingualField(rule, "trackNameEn", "trackNameTa", lang, null)
                  || `${t("dashboard.adminEligibility.labels.rule")} ${index + 1}`}
              </strong>
              <span className="ad-pill ad-pill--neutral">{rule.ageRuleStatus}</span>
            </div>
            <p className="ad-review-rule-card__line">
              <span>{t("dashboard.adminEligibility.fields.ageLimits")}: </span>
              {pickBilingualField(rule, "ageLimitEn", "ageLimitTa", lang, notSpecified)}
            </p>
            <p className="ad-review-rule-card__line">
              <span>{t("dashboard.adminEligibility.fields.categoryRelaxations")}: </span>
              {pickBilingualField(rule, "categoryRelaxationEn", "categoryRelaxationTa", lang, notSpecified)}
            </p>
            <p className="ad-review-rule-card__line">
              <span>{t("dashboard.adminEligibility.fields.certificates")}: </span>
              {(rule.requiredCertificates?.allOf || []).join(", ") || notSpecified}
            </p>
          </div>
        ))}
      </section>
    </AdminModalFrame>
  );
}
