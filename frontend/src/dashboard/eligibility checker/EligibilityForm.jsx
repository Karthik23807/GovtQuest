import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Check,
  Loader2,
  Search,
  UserRound,
} from "lucide-react";
import {
  ADDITIONAL_QUALIFICATION_OPTIONS,
  ELIGIBILITY_CATEGORIES,
  TNTET_PAPER_OPTIONS,
} from "./eligibilityMockData";
import "./styles/eligibility-form.css";

export default function EligibilityForm({
  form,
  onSubmit,
  onReset,
  isChecking,
  profileStatusKey,
  isSampleProfile,
}) {
  const { t } = useTranslation();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, submitCount },
  } = form;

  const selectedAdditional = useWatch({
    control,
    name: "additionalQualifications",
    defaultValue: [],
  });
  const selectedTntet = useWatch({
    control,
    name: "tntetPassed",
    defaultValue: [],
  });

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <section className="ec-form-card" aria-labelledby="ec-form-heading">
      <div className="ec-form-card__header">
        <h2 id="ec-form-heading" className="ec-form-card__title">
          <UserRound
            size={20}
            className="ec-form-card__title-icon"
            aria-hidden="true"
          />
          <span>{t("dashboard.eligibility.form.heading")}</span>
        </h2>
        <span
          className={`ec-profile-tag ${
            isSampleProfile ? "" : "ec-profile-tag--muted"
          }`}
        >
          {t(profileStatusKey)}
        </span>
      </div>

      <form
        className="ec-form-grid"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="ec-form-heading"
      >
        <div className="ec-field">
          <label htmlFor="ec-age" className="ec-label">
            {t("dashboard.eligibility.form.ageLabel")}
          </label>
          <input
            id="ec-age"
            type="number"
            inputMode="numeric"
            min={15}
            max={70}
            required
            placeholder={t("dashboard.eligibility.form.agePlaceholder")}
            aria-invalid={errors.age ? "true" : "false"}
            aria-describedby={errors.age ? "ec-age-error" : undefined}
            className={`ec-input ${errors.age ? "ec-input--invalid" : ""}`}
            {...register("age")}
          />
          {errors.age && (
            <p id="ec-age-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.age.message)}</span>
            </p>
          )}
        </div>

        <div className="ec-field">
          <label htmlFor="ec-qualification" className="ec-label">
            {t("dashboard.eligibility.form.qualificationLabel")}
          </label>
          <input
            id="ec-qualification"
            type="text"
            required
            placeholder={t(
              "dashboard.eligibility.form.qualificationPlaceholder",
            )}
            aria-invalid={errors.highestQualification ? "true" : "false"}
            aria-describedby={
              errors.highestQualification ? "ec-qualification-error" : undefined
            }
            className={`ec-input ${
              errors.highestQualification ? "ec-input--invalid" : ""
            }`}
            {...register("highestQualification")}
          />
          {errors.highestQualification && (
            <p id="ec-qualification-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.highestQualification.message)}</span>
            </p>
          )}
        </div>

        <div className="ec-field">
          <label htmlFor="ec-subject" className="ec-label">
            {t("dashboard.eligibility.form.subjectLabel")}
          </label>
          <input
            id="ec-subject"
            type="text"
            required
            placeholder={t("dashboard.eligibility.form.subjectPlaceholder")}
            aria-invalid={errors.subject ? "true" : "false"}
            aria-describedby={errors.subject ? "ec-subject-error" : undefined}
            className={`ec-input ${errors.subject ? "ec-input--invalid" : ""}`}
            {...register("subject")}
          />
          {errors.subject && (
            <p id="ec-subject-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.subject.message)}</span>
            </p>
          )}
        </div>

        <div className="ec-field">
          <label htmlFor="ec-marks" className="ec-label">
            {t("dashboard.eligibility.form.marksLabel")}
          </label>
          <div className="ec-affix-wrap">
            <input
              id="ec-marks"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              required
              placeholder={t("dashboard.eligibility.form.marksPlaceholder")}
              aria-invalid={errors.marksPercentage ? "true" : "false"}
              aria-describedby={
                errors.marksPercentage ? "ec-marks-error" : undefined
              }
              className={`ec-input ec-input--with-suffix ${
                errors.marksPercentage ? "ec-input--invalid" : ""
              }`}
              {...register("marksPercentage")}
            />
            <span className="ec-input__suffix" aria-hidden="true">
              %
            </span>
          </div>
          {errors.marksPercentage && (
            <p id="ec-marks-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.marksPercentage.message)}</span>
            </p>
          )}
        </div>

        <fieldset
          className="ec-fieldset ec-field--full"
          aria-describedby={errors.category ? "ec-category-error" : undefined}
        >
          <legend className="ec-label">
            {t("dashboard.eligibility.form.categoryLabel")}
          </legend>
          <div className="ec-segmented">
            {ELIGIBILITY_CATEGORIES.map((option) => {
              const inputId = `ec-category-${option.value}`;
              return (
                <span key={option.value} className="ec-segmented__option">
                  <input
                    id={inputId}
                    type="radio"
                    value={option.value}
                    className="ec-segmented__input"
                    {...register("category")}
                  />
                  <label htmlFor={inputId} className="ec-segmented__label">
                    {t(option.labelKey)}
                  </label>
                </span>
              );
            })}
          </div>
          {errors.category && (
            <p id="ec-category-error" className="ec-field-error ec-field-error--spaced">
              <AlertCircle size={14} className="ec-field-error__icon" aria-hidden="true" />
              <span>{t(errors.category.message)}</span>
            </p>
          )}
        </fieldset>

        <fieldset className="ec-fieldset ec-field--full">
          <legend className="ec-label">
            {t("dashboard.eligibility.form.additionalLabel")}
          </legend>
          <div className="ec-chips">
            {ADDITIONAL_QUALIFICATION_OPTIONS.map((option) => {
              const inputId = `ec-additional-${option.value}`;
              const isChecked =
                Array.isArray(selectedAdditional) &&
                selectedAdditional.includes(option.value);
              return (
                <span key={option.value} className="ec-chip">
                  <input
                    id={inputId}
                    type="checkbox"
                    value={option.value}
                    className="ec-chip__input"
                    {...register("additionalQualifications")}
                  />
                  <label htmlFor={inputId} className="ec-chip__label">
                    {isChecked && (
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                    )}
                    <span>{t(option.labelKey)}</span>
                  </label>
                </span>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="ec-fieldset ec-field--full">
          <legend className="ec-label">
            {t("dashboard.eligibility.form.tntetLabel")}
          </legend>
          <div className="ec-chips">
            {TNTET_PAPER_OPTIONS.map((option) => {
              const inputId = `ec-tntet-${option.value}`;
              const isChecked =
                Array.isArray(selectedTntet) &&
                selectedTntet.includes(option.value);
              return (
                <span key={option.value} className="ec-chip">
                  <input
                    id={inputId}
                    type="checkbox"
                    value={option.value}
                    className="ec-chip__input"
                    {...register("tntetPassed")}
                  />
                  <label htmlFor={inputId} className="ec-chip__label">
                    {isChecked && (
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                    )}
                    <span>{t(option.labelKey)}</span>
                  </label>
                </span>
              );
            })}
          </div>
        </fieldset>

        {submitCount > 0 && hasErrors && (
          <div className="ec-form-error-summary ec-field--full" role="alert">
            <AlertCircle
              size={16}
              className="ec-field-error__icon"
              aria-hidden="true"
            />
            <span>{t("dashboard.eligibility.validation.summary")}</span>
          </div>
        )}

        <div className="ec-actions ec-field--full">
          <button
            type="submit"
            disabled={isChecking}
            aria-busy={isChecking}
            className="ec-btn ec-btn--primary"
          >
            {isChecking ? (
              <Loader2
                size={18}
                className="ec-btn__spinner"
                aria-hidden="true"
              />
            ) : (
              <Search size={18} aria-hidden="true" />
            )}
            <span>
              {isChecking
                ? t("dashboard.eligibility.form.checkingButton")
                : t("dashboard.eligibility.form.submitButton")}
            </span>
          </button>
          <button
            type="button"
            disabled={isChecking}
            onClick={onReset}
            className="ec-btn ec-btn--secondary"
          >
            {t("dashboard.eligibility.form.resetButton")}
          </button>
        </div>
      </form>
    </section>
  );
}
