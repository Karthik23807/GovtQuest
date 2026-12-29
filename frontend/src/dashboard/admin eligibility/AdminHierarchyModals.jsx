import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_ELIGIBILITY_OPTIONS, getOptionLabel } from "../eligibility checker/eligibilityState.js";
import Icon from "../Icon";
import AdminModalFrame from "./AdminModalFrame";
import {
  ADMIN_BOARDS,
  AGE_RULE_STATUS_OPTIONS,
  DATA_AVAILABILITY_OPTIONS,
  MARKS_RULE_STATUS_OPTIONS,
  PHYSICAL_RULE_STATUS_OPTIONS,
  RULE_CERTIFICATE_OPTIONS,
  RULE_SUBJECT_OPTIONS,
  buildExamPayload,
  buildNotificationPayload,
  buildPostPayload,
  buildRulePayload,
  doesEditRevertPublished,
  formatDateInput,
} from "./adminEligibilityState.js";

function toggleArrayValue(list, value) {
  const current = Array.isArray(list) ? list : [];
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

function PublishedRevertNotice({ reverted, acknowledged, onToggle }) {
  const { t } = useTranslation();
  if (!reverted) return null;

  return (
    <div className="ad-alert ad-alert--warning" role="alert">
      <Icon name="warning" className="dashboard-icon--18" />
      <div className="ad-alert__copy">
        <strong>{t("dashboard.adminEligibility.warnings.publishedEditTitle")}</strong>
        <p>{t("dashboard.adminEligibility.warnings.publishedEditBody")}</p>
        <label className="ad-checkbox-label">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(event) => onToggle(event.target.checked)}
          />
          <span>{t("dashboard.adminEligibility.warnings.publishedEditAcknowledge")}</span>
        </label>
      </div>
    </div>
  );
}

function CheckboxGridField({ legend, options, selectedValues, onToggle, lang }) {
  return (
    <fieldset className="ad-fieldset">
      <legend>{legend}</legend>
      <div className="ad-checkbox-grid">
        {options.map((option) => (
          <label key={option.value} className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={selectedValues.includes(option.value)}
              onChange={() => onToggle(option.value)}
            />
            <span>{getOptionLabel(option, lang)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FormModalFooter({ isBusy, isEdit, revertsPublished, acknowledged, formId, onClose }) {
  const { t } = useTranslation();
  const blockedByAck = revertsPublished && !acknowledged;

  return (
    <>
      <button type="button" className="ad-btn ad-btn--ghost" onClick={onClose} disabled={isBusy}>
        {t("dashboard.adminEligibility.actions.cancel")}
      </button>
      <button
        type="submit"
        form={formId}
        className="ad-btn ad-btn--primary"
        disabled={isBusy || blockedByAck}
      >
        {isBusy
          ? t("dashboard.adminEligibility.actions.saving")
          : isEdit && revertsPublished
            ? t("dashboard.adminEligibility.actions.saveAndRevert")
            : t("dashboard.adminEligibility.actions.save")}
      </button>
    </>
  );
}

export function ExamFormModal({
  isOpen,
  mode,
  initialRecord,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}) {
  const { t } = useTranslation();
  const isEdit = mode === "edit" && Boolean(initialRecord);
  const revertsPublished = isEdit && doesEditRevertPublished({ recordStatus: initialRecord.status });

  const [values, setValues] = useState(() => ({
    slug: initialRecord?.slug || "",
    board: initialRecord?.board || "TNPSC",
    boardNameEn: initialRecord?.boardNameEn || "",
    boardNameTa: initialRecord?.boardNameTa || "",
    nameEn: initialRecord?.nameEn || "",
    nameTa: initialRecord?.nameTa || "",
    descriptionEn: initialRecord?.descriptionEn || "",
    descriptionTa: initialRecord?.descriptionTa || "",
    dataAvailability: initialRecord?.dataAvailability || "AVAILABLE",
    sortOrder: initialRecord?.sortOrder ?? 0,
  }));
  const [acknowledged, setAcknowledged] = useState(false);

  if (!isOpen) return null;

  const setField = (key, val) => setValues((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(buildExamPayload(values));
  };

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-exam-modal-title"
      title={
        isEdit
          ? t("dashboard.adminEligibility.forms.editExamTitle")
          : t("dashboard.adminEligibility.forms.createExamTitle")
      }
      subtitle={t("dashboard.adminEligibility.labels.exam")}
      wide
      footer={
        <FormModalFooter
          isBusy={isBusy}
          isEdit={isEdit}
          revertsPublished={revertsPublished}
          acknowledged={acknowledged}
          formId="ad-exam-form"
          onClose={onClose}
        />
      }
    >
      <form id="ad-exam-form" className="ad-form-grid" onSubmit={handleSubmit}>
        <PublishedRevertNotice
          reverted={revertsPublished}
          acknowledged={acknowledged}
          onToggle={setAcknowledged}
        />
        {errorMessage ? (
          <div className="ad-alert ad-alert--error" role="alert">
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="ad-form-grid ad-form-grid--2col">
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.board")} *</span>
            <select
              className="ad-select"
              value={values.board}
              onChange={(e) => setField("board", e.target.value)}
            >
              {ADMIN_BOARDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.slug")} *</span>
            <input
              className="ad-input"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={values.slug}
              onChange={(e) => setField("slug", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.dataAvailability")} *</span>
            <select
              className="ad-select"
              value={values.dataAvailability}
              onChange={(e) => setField("dataAvailability", e.target.value)}
            >
              {DATA_AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.sortOrder")}</span>
            <input
              type="number"
              className="ad-input"
              min={0}
              max={10000}
              value={values.sortOrder}
              onChange={(e) => setField("sortOrder", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.boardNameEn")} *</span>
            <input
              className="ad-input"
              required
              value={values.boardNameEn}
              onChange={(e) => setField("boardNameEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.boardNameTa")} *</span>
            <input
              className="ad-input"
              required
              value={values.boardNameTa}
              onChange={(e) => setField("boardNameTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.nameEn")} *</span>
            <input
              className="ad-input"
              required
              value={values.nameEn}
              onChange={(e) => setField("nameEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.nameTa")} *</span>
            <input
              className="ad-input"
              required
              value={values.nameTa}
              onChange={(e) => setField("nameTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.descriptionEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.descriptionEn}
              onChange={(e) => setField("descriptionEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.descriptionTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.descriptionTa}
              onChange={(e) => setField("descriptionTa", e.target.value)}
            />
          </label>
        </div>
      </form>
    </AdminModalFrame>
  );
}

export function NotificationFormModal({
  isOpen,
  mode,
  examId,
  initialRecord,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}) {
  const { t } = useTranslation();
  const isEdit = mode === "edit" && Boolean(initialRecord);
  const revertsPublished = isEdit && doesEditRevertPublished({ recordStatus: initialRecord.status });

  const [values, setValues] = useState(() => ({
    examId: initialRecord?.examId || examId || "",
    slug: initialRecord?.slug || "",
    titleEn: initialRecord?.titleEn || "",
    titleTa: initialRecord?.titleTa || "",
    notificationNumber: initialRecord?.notificationNumber || "",
    notificationDate: formatDateInput(initialRecord?.notificationDate),
    notificationDateLabel: initialRecord?.notificationDateLabel || "",
    ageCalculationDate: formatDateInput(initialRecord?.ageCalculationDate),
    officialSourceUrl: initialRecord?.officialSourceUrl || "",
    officialSourceLabel: initialRecord?.officialSourceLabel || "",
    sortOrder: initialRecord?.sortOrder ?? 0,
  }));
  const [acknowledged, setAcknowledged] = useState(false);

  if (!isOpen) return null;

  const setField = (key, val) => setValues((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(buildNotificationPayload(values, { isEdit }));
  };

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-notif-modal-title"
      title={
        isEdit
          ? t("dashboard.adminEligibility.forms.editNotificationTitle")
          : t("dashboard.adminEligibility.forms.createNotificationTitle")
      }
      subtitle={t("dashboard.adminEligibility.labels.notification")}
      wide
      footer={
        <FormModalFooter
          isBusy={isBusy}
          isEdit={isEdit}
          revertsPublished={revertsPublished}
          acknowledged={acknowledged}
          formId="ad-notif-form"
          onClose={onClose}
        />
      }
    >
      <form id="ad-notif-form" className="ad-form-grid" onSubmit={handleSubmit}>
        <PublishedRevertNotice
          reverted={revertsPublished}
          acknowledged={acknowledged}
          onToggle={setAcknowledged}
        />
        {errorMessage ? (
          <div className="ad-alert ad-alert--error" role="alert">
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="ad-form-grid ad-form-grid--2col">
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.slug")} *</span>
            <input
              className="ad-input"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={values.slug}
              onChange={(e) => setField("slug", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.notificationNumber")}</span>
            <input
              className="ad-input"
              value={values.notificationNumber}
              onChange={(e) => setField("notificationNumber", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.titleEn")} *</span>
            <input
              className="ad-input"
              required
              value={values.titleEn}
              onChange={(e) => setField("titleEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.titleTa")} *</span>
            <input
              className="ad-input"
              required
              value={values.titleTa}
              onChange={(e) => setField("titleTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.notificationDate")}</span>
            <input
              type="date"
              className="ad-input"
              value={values.notificationDate}
              onChange={(e) => setField("notificationDate", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.notificationDateLabel")}</span>
            <input
              className="ad-input"
              value={values.notificationDateLabel}
              onChange={(e) => setField("notificationDateLabel", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageCalculationDate")}</span>
            <input
              type="date"
              className="ad-input"
              value={values.ageCalculationDate}
              onChange={(e) => setField("ageCalculationDate", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.sortOrder")}</span>
            <input
              type="number"
              className="ad-input"
              min={0}
              max={10000}
              value={values.sortOrder}
              onChange={(e) => setField("sortOrder", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.officialSourceUrl")}</span>
            <input
              type="url"
              className="ad-input"
              placeholder="https://..."
              value={values.officialSourceUrl}
              onChange={(e) => setField("officialSourceUrl", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.officialSourceLabel")}</span>
            <input
              className="ad-input"
              value={values.officialSourceLabel}
              onChange={(e) => setField("officialSourceLabel", e.target.value)}
            />
          </label>
        </div>
      </form>
    </AdminModalFrame>
  );
}

export function PostFormModal({
  isOpen,
  mode,
  notificationId,
  initialRecord,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}) {
  const { t } = useTranslation();
  const isEdit = mode === "edit" && Boolean(initialRecord);
  const revertsPublished = isEdit && doesEditRevertPublished({ recordStatus: initialRecord.status });

  const [values, setValues] = useState(() => ({
    notificationId: initialRecord?.notificationId || notificationId || "",
    slug: initialRecord?.slug || "",
    titleEn: initialRecord?.titleEn || "",
    titleTa: initialRecord?.titleTa || "",
    educationalQualEn: initialRecord?.educationalQualEn || "",
    educationalQualTa: initialRecord?.educationalQualTa || "",
    minQualificationEn: initialRecord?.minQualificationEn || "",
    minQualificationTa: initialRecord?.minQualificationTa || "",
    eligibleCandidatesEn: initialRecord?.eligibleCandidatesEn || "",
    eligibleCandidatesTa: initialRecord?.eligibleCandidatesTa || "",
    physicalStandardsEn: initialRecord?.physicalStandardsEn || "",
    physicalStandardsTa: initialRecord?.physicalStandardsTa || "",
    otherConditionsEn: initialRecord?.otherConditionsEn || "",
    otherConditionsTa: initialRecord?.otherConditionsTa || "",
    officialPostUrl: initialRecord?.officialPostUrl || "",
    sortOrder: initialRecord?.sortOrder ?? 0,
  }));
  const [acknowledged, setAcknowledged] = useState(false);

  if (!isOpen) return null;

  const setField = (key, val) => setValues((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(buildPostPayload(values, { isEdit }));
  };

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-post-modal-title"
      title={
        isEdit
          ? t("dashboard.adminEligibility.forms.editPostTitle")
          : t("dashboard.adminEligibility.forms.createPostTitle")
      }
      subtitle={t("dashboard.adminEligibility.labels.post")}
      wide
      footer={
        <FormModalFooter
          isBusy={isBusy}
          isEdit={isEdit}
          revertsPublished={revertsPublished}
          acknowledged={acknowledged}
          formId="ad-post-form"
          onClose={onClose}
        />
      }
    >
      <form id="ad-post-form" className="ad-form-grid" onSubmit={handleSubmit}>
        <PublishedRevertNotice
          reverted={revertsPublished}
          acknowledged={acknowledged}
          onToggle={setAcknowledged}
        />
        {errorMessage ? (
          <div className="ad-alert ad-alert--error" role="alert">
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="ad-form-grid ad-form-grid--2col">
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.slug")} *</span>
            <input
              className="ad-input"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={values.slug}
              onChange={(e) => setField("slug", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.officialPostUrl")}</span>
            <input
              type="url"
              className="ad-input"
              placeholder="https://..."
              value={values.officialPostUrl}
              onChange={(e) => setField("officialPostUrl", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.titleEn")} *</span>
            <input
              className="ad-input"
              required
              value={values.titleEn}
              onChange={(e) => setField("titleEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.titleTa")} *</span>
            <input
              className="ad-input"
              required
              value={values.titleTa}
              onChange={(e) => setField("titleTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.educationalQualEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.educationalQualEn}
              onChange={(e) => setField("educationalQualEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.educationalQualTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.educationalQualTa}
              onChange={(e) => setField("educationalQualTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.minQualificationEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.minQualificationEn}
              onChange={(e) => setField("minQualificationEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.minQualificationTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.minQualificationTa}
              onChange={(e) => setField("minQualificationTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.eligibleCandidatesEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.eligibleCandidatesEn}
              onChange={(e) => setField("eligibleCandidatesEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.eligibleCandidatesTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.eligibleCandidatesTa}
              onChange={(e) => setField("eligibleCandidatesTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.physicalStandardsEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.physicalStandardsEn}
              onChange={(e) => setField("physicalStandardsEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.physicalStandardsTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.physicalStandardsTa}
              onChange={(e) => setField("physicalStandardsTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.otherConditionsEn")}</span>
            <textarea
              className="ad-textarea"
              value={values.otherConditionsEn}
              onChange={(e) => setField("otherConditionsEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.otherConditionsTa")}</span>
            <textarea
              className="ad-textarea"
              value={values.otherConditionsTa}
              onChange={(e) => setField("otherConditionsTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.sortOrder")}</span>
            <input
              type="number"
              className="ad-input"
              min={0}
              max={10000}
              value={values.sortOrder}
              onChange={(e) => setField("sortOrder", e.target.value)}
            />
          </label>
        </div>
      </form>
    </AdminModalFrame>
  );
}

export function RuleFormModal({
  isOpen,
  mode,
  parentPost,
  initialRecord,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.toLowerCase().startsWith("ta") ? "ta" : "en";
  const isEdit = mode === "edit" && Boolean(initialRecord);
  const revertsPublished = isEdit && doesEditRevertPublished({
    recordStatus: initialRecord.status,
    parentPostStatus: parentPost?.status,
  });

  const [values, setValues] = useState(() => {
    const gen = initialRecord?.categoryAgeRules?.general || {};
    const res = initialRecord?.categoryAgeRules?.reserved || {};
    return {
      trackNameEn: initialRecord?.trackNameEn || "",
      trackNameTa: initialRecord?.trackNameTa || "",
      ageCalculationDateOverride: formatDateInput(initialRecord?.ageCalculationDateOverride),
      ageRuleStatus: initialRecord?.ageRuleStatus || "RANGE",
      ageMin: initialRecord?.ageMin ?? "",
      ageMaxGeneral: initialRecord?.ageMaxGeneral ?? "",
      hasNoUpperAgeLimit: Boolean(initialRecord?.hasNoUpperAgeLimit),
      ageLimitEn: initialRecord?.ageLimitEn || "",
      ageLimitTa: initialRecord?.ageLimitTa || "",
      categoryRelaxationEn: initialRecord?.categoryRelaxationEn || "",
      categoryRelaxationTa: initialRecord?.categoryRelaxationTa || "",
      categoryGeneral: {
        min: gen.min ?? "",
        max: gen.max ?? "",
        noUpperLimit: Boolean(gen.noUpperLimit),
        noteEn: gen.noteEn || "",
        noteTa: gen.noteTa || "",
      },
      categoryReserved: {
        min: res.min ?? "",
        max: res.max ?? "",
        noUpperLimit: Boolean(res.noUpperLimit),
        relaxationUnspecified: Boolean(res.relaxationUnspecified),
        noteEn: res.noteEn || "",
        noteTa: res.noteTa || "",
      },
      requiredEducationLevels: initialRecord?.requiredEducationLevels || [],
      higherQualificationRestricted: Boolean(initialRecord?.higherQualificationRestricted),
      requiredSubjects: initialRecord?.requiredSubjects || ["any"],
      marksRuleStatus: initialRecord?.marksRuleStatus || "NOT_SPECIFIED",
      minMarksPercentGeneral: initialRecord?.minMarksPercentGeneral ?? "",
      minMarksPercentReserved: initialRecord?.minMarksPercentReserved ?? "",
      requiredCertificatesAllOf: initialRecord?.requiredCertificates?.allOf || [],
      anyOfGroups: initialRecord?.requiredCertificates?.anyOfGroups || [],
      higherQualCannotSubstitute: Boolean(initialRecord?.higherQualCannotSubstitute),
      requiresPhysicalTest: Boolean(initialRecord?.requiresPhysicalTest),
      physicalRuleStatus: initialRecord?.physicalRuleStatus || "NONE",
      needsOfficialVerification: Boolean(initialRecord?.otherRuleChecks?.needsOfficialVerification),
      verificationNoteEn: initialRecord?.otherRuleChecks?.verificationNoteEn || "",
      verificationNoteTa: initialRecord?.otherRuleChecks?.verificationNoteTa || "",
      sortOrder: initialRecord?.sortOrder ?? 1,
    };
  });
  const [acknowledged, setAcknowledged] = useState(false);

  if (!isOpen) return null;

  const setField = (key, val) => setValues((prev) => ({ ...prev, [key]: val }));
  const setCategoryField = (categoryKey, fieldKey, val) =>
    setValues((prev) => ({
      ...prev,
      [categoryKey]: { ...prev[categoryKey], [fieldKey]: val },
    }));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(buildRulePayload(values, initialRecord));
  };

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-rule-modal-title"
      title={
        isEdit
          ? t("dashboard.adminEligibility.forms.editRuleTitle")
          : t("dashboard.adminEligibility.forms.createRuleTitle")
      }
      subtitle={t("dashboard.adminEligibility.labels.rule")}
      wide
      footer={
        <FormModalFooter
          isBusy={isBusy}
          isEdit={isEdit}
          revertsPublished={revertsPublished}
          acknowledged={acknowledged}
          formId="ad-rule-form"
          onClose={onClose}
        />
      }
    >
      <form id="ad-rule-form" className="ad-form-grid" onSubmit={handleSubmit}>
        <PublishedRevertNotice
          reverted={revertsPublished}
          acknowledged={acknowledged}
          onToggle={setAcknowledged}
        />
        {errorMessage ? (
          <div className="ad-alert ad-alert--error" role="alert">
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="ad-form-grid ad-form-grid--2col">
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.trackNameEn")}</span>
            <input
              className="ad-input"
              value={values.trackNameEn}
              onChange={(e) => setField("trackNameEn", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.trackNameTa")}</span>
            <input
              className="ad-input"
              value={values.trackNameTa}
              onChange={(e) => setField("trackNameTa", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageCalculationDateOverride")}</span>
            <input
              type="date"
              className="ad-input"
              value={values.ageCalculationDateOverride}
              onChange={(e) => setField("ageCalculationDateOverride", e.target.value)}
            />
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.sortOrder")}</span>
            <input
              type="number"
              className="ad-input"
              min={0}
              max={1000}
              value={values.sortOrder}
              onChange={(e) => setField("sortOrder", e.target.value)}
            />
          </label>
        </div>

        <fieldset className="ad-fieldset">
          <legend>{t("dashboard.adminEligibility.sections.ageAndRelaxations")}</legend>
          <div className="ad-form-grid ad-form-grid--2col">
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageRuleStatus")}</span>
              <select
                className="ad-select"
                value={values.ageRuleStatus}
                onChange={(e) => setField("ageRuleStatus", e.target.value)}
              >
                {AGE_RULE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="ad-checkbox-label">
              <input
                type="checkbox"
                checked={values.hasNoUpperAgeLimit}
                onChange={(e) => setField("hasNoUpperAgeLimit", e.target.checked)}
              />
              <span>{t("dashboard.adminEligibility.fields.hasNoUpperAgeLimit")}</span>
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageMin")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.ageMin}
                onChange={(e) => setField("ageMin", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageMaxGeneral")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.ageMaxGeneral}
                onChange={(e) => setField("ageMaxGeneral", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageLimitEn")}</span>
              <input
                className="ad-input"
                value={values.ageLimitEn}
                onChange={(e) => setField("ageLimitEn", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.ageLimitTa")}</span>
              <input
                className="ad-input"
                value={values.ageLimitTa}
                onChange={(e) => setField("ageLimitTa", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.categoryRelaxationEn")}</span>
              <textarea
                className="ad-textarea"
                value={values.categoryRelaxationEn}
                onChange={(e) => setField("categoryRelaxationEn", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.categoryRelaxationTa")}</span>
              <textarea
                className="ad-textarea"
                value={values.categoryRelaxationTa}
                onChange={(e) => setField("categoryRelaxationTa", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.generalMinAge")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.categoryGeneral.min}
                onChange={(e) => setCategoryField("categoryGeneral", "min", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.generalMaxAge")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.categoryGeneral.max}
                onChange={(e) => setCategoryField("categoryGeneral", "max", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.reservedMinAge")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.categoryReserved.min}
                onChange={(e) => setCategoryField("categoryReserved", "min", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.reservedMaxAge")}</span>
              <input
                type="number"
                className="ad-input"
                min={14}
                max={75}
                value={values.categoryReserved.max}
                onChange={(e) => setCategoryField("categoryReserved", "max", e.target.value)}
              />
            </label>
          </div>
          <label className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={values.categoryReserved.relaxationUnspecified}
              onChange={(e) => setCategoryField("categoryReserved", "relaxationUnspecified", e.target.checked)}
            />
            <span>{t("dashboard.adminEligibility.fields.reservedRelaxationUnspecified")}</span>
          </label>
        </fieldset>

        <CheckboxGridField
          legend={t("dashboard.adminEligibility.fields.requiredEducationLevels")}
          options={DEFAULT_ELIGIBILITY_OPTIONS.educationLevels}
          selectedValues={values.requiredEducationLevels}
          lang={lang}
          onToggle={(val) =>
            setField("requiredEducationLevels", toggleArrayValue(values.requiredEducationLevels, val))
          }
        />

        <CheckboxGridField
          legend={t("dashboard.adminEligibility.fields.requiredSubjects")}
          options={RULE_SUBJECT_OPTIONS}
          selectedValues={values.requiredSubjects}
          lang={lang}
          onToggle={(val) =>
            setField("requiredSubjects", toggleArrayValue(values.requiredSubjects, val))
          }
        />

        <fieldset className="ad-fieldset">
          <legend>{t("dashboard.adminEligibility.sections.marksAndPhysical")}</legend>
          <div className="ad-form-grid ad-form-grid--2col">
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.marksRuleStatus")}</span>
              <select
                className="ad-select"
                value={values.marksRuleStatus}
                onChange={(e) => setField("marksRuleStatus", e.target.value)}
              >
                {MARKS_RULE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.physicalRuleStatus")}</span>
              <select
                className="ad-select"
                value={values.physicalRuleStatus}
                onChange={(e) => setField("physicalRuleStatus", e.target.value)}
              >
                {PHYSICAL_RULE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.minMarksGeneral")}</span>
              <input
                type="number"
                className="ad-input"
                min={0}
                max={100}
                step="0.01"
                value={values.minMarksPercentGeneral}
                onChange={(e) => setField("minMarksPercentGeneral", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.minMarksReserved")}</span>
              <input
                type="number"
                className="ad-input"
                min={0}
                max={100}
                step="0.01"
                value={values.minMarksPercentReserved}
                onChange={(e) => setField("minMarksPercentReserved", e.target.value)}
              />
            </label>
          </div>
          <label className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={values.higherQualificationRestricted}
              onChange={(e) => setField("higherQualificationRestricted", e.target.checked)}
            />
            <span>{t("dashboard.adminEligibility.fields.higherQualificationRestricted")}</span>
          </label>
          <label className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={values.higherQualCannotSubstitute}
              onChange={(e) => setField("higherQualCannotSubstitute", e.target.checked)}
            />
            <span>{t("dashboard.adminEligibility.fields.higherQualCannotSubstitute")}</span>
          </label>
          <label className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={values.requiresPhysicalTest}
              onChange={(e) => setField("requiresPhysicalTest", e.target.checked)}
            />
            <span>{t("dashboard.adminEligibility.fields.requiresPhysicalTest")}</span>
          </label>
        </fieldset>

        <CheckboxGridField
          legend={t("dashboard.adminEligibility.fields.certificates")}
          options={RULE_CERTIFICATE_OPTIONS}
          selectedValues={values.requiredCertificatesAllOf}
          lang={lang}
          onToggle={(val) =>
            setField("requiredCertificatesAllOf", toggleArrayValue(values.requiredCertificatesAllOf, val))
          }
        />

        <fieldset className="ad-fieldset">
          <legend>{t("dashboard.adminEligibility.sections.verificationFlag")}</legend>
          <label className="ad-checkbox-label">
            <input
              type="checkbox"
              checked={values.needsOfficialVerification}
              onChange={(e) => setField("needsOfficialVerification", e.target.checked)}
            />
            <span>{t("dashboard.adminEligibility.fields.needsOfficialVerification")}</span>
          </label>
          <div className="ad-form-grid ad-form-grid--2col">
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.verificationNoteEn")}</span>
              <textarea
                className="ad-textarea"
                value={values.verificationNoteEn}
                onChange={(e) => setField("verificationNoteEn", e.target.value)}
              />
            </label>
            <label className="ad-field">
              <span className="ad-field__label">{t("dashboard.adminEligibility.fields.verificationNoteTa")}</span>
              <textarea
                className="ad-textarea"
                value={values.verificationNoteTa}
                onChange={(e) => setField("verificationNoteTa", e.target.value)}
              />
            </label>
          </div>
        </fieldset>
      </form>
    </AdminModalFrame>
  );
}
