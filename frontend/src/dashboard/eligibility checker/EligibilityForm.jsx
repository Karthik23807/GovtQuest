import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Check,
  Eye,
  Info,
  Loader2,
  Search,
  UserRound,
} from "lucide-react";
import {
  filterPostsByBoard,
  getOptionLabel,
  pickBilingualField,
} from "./eligibilityState";
import "./styles/eligibility-form.css";

export default function EligibilityForm({
  form,
  boards,
  posts,
  options,
  hasPublishedPosts,
  onSubmit,
  onReset,
  onPreviewPost,
  isChecking,
  profileStatusKey,
}) {
  const { t, i18n } = useTranslation();
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, submitCount },
  } = form;

  const selectedBoard = useWatch({
    control,
    name: "board",
    defaultValue: "ALL",
  });
  const selectedPostId = useWatch({
    control,
    name: "postId",
    defaultValue: "",
  });
  const ageMode = useWatch({
    control,
    name: "ageMode",
    defaultValue: "age",
  });
  const selectedCertificates = useWatch({
    control,
    name: "certificates",
    defaultValue: [],
  });
  const selectedTntet = useWatch({
    control,
    name: "tntetPassed",
    defaultValue: [],
  });

  const visiblePosts = filterPostsByBoard(posts, selectedBoard);
  const hasErrors = Object.keys(errors).length > 0;
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleBoardSelect = (boardCode) => {
    setValue("board", boardCode, { shouldDirty: true });
    if (selectedPostId) {
      const stillVisible = filterPostsByBoard(posts, boardCode).some(
        (post) => post.id === selectedPostId,
      );
      if (!stillVisible) {
        setValue("postId", "", { shouldDirty: true, shouldValidate: submitCount > 0 });
      }
    }
  };

  const handleAgeModeChange = (nextMode) => {
    if (nextMode === ageMode) return;
    setValue("ageMode", nextMode, { shouldDirty: true });
    if (nextMode === "dob") {
      setValue("age", "", { shouldDirty: true });
    } else {
      setValue("dateOfBirth", "", { shouldDirty: true });
    }
  };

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
        <span className="ec-profile-tag ec-profile-tag--muted">
          {t(profileStatusKey)}
        </span>
      </div>

      <form
        className="ec-form-grid"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="ec-form-heading"
      >
        <fieldset className="ec-fieldset ec-field--full">
          <legend className="ec-label">
            {t("dashboard.eligibility.form.boardLabel")}
          </legend>
          <div className="ec-boards-strip">
            <button
              type="button"
              className={`ec-board-pill ${
                selectedBoard === "ALL" ? "ec-board-pill--active" : ""
              }`}
              aria-pressed={selectedBoard === "ALL"}
              onClick={() => handleBoardSelect("ALL")}
            >
              <span>{t("dashboard.eligibility.form.allBoards")}</span>
            </button>
            {boards.map((boardItem) => {
              const isMrbUnavailable =
                boardItem.disabled || boardItem.dataAvailability === "NOT_AVAILABLE";
              const isActive = selectedBoard === boardItem.board;
              return (
                <button
                  key={boardItem.board}
                  type="button"
                  disabled={isMrbUnavailable}
                  aria-disabled={isMrbUnavailable ? "true" : undefined}
                  aria-pressed={isActive}
                  className={`ec-board-pill ${
                    isActive ? "ec-board-pill--active" : ""
                  } ${isMrbUnavailable ? "ec-board-pill--disabled" : ""}`}
                  onClick={() => {
                    if (!isMrbUnavailable) handleBoardSelect(boardItem.board);
                  }}
                >
                  <span>{boardItem.board}</span>
                  {isMrbUnavailable && (
                    <span className="ec-board-pill__tag">
                      {t("dashboard.eligibility.mrb.unavailableBadge")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        {!hasPublishedPosts && (
          <div className="ec-verification-banner ec-field--full" role="status">
            <Info
              size={18}
              className="ec-verification-banner__icon"
              aria-hidden="true"
            />
            <div>
              <strong>{t("dashboard.eligibility.states.verifyingTitle")}</strong>
              <p>{t("dashboard.eligibility.states.verifyingDescription")}</p>
            </div>
          </div>
        )}

        <div className="ec-field ec-field--full">
          <label htmlFor="ec-postId" className="ec-label">
            {t("dashboard.eligibility.form.postLabel")}
          </label>
          <div className="ec-post-row">
            <select
              id="ec-postId"
              required
              disabled={!hasPublishedPosts || visiblePosts.length === 0}
              aria-invalid={errors.postId ? "true" : "false"}
              aria-describedby={errors.postId ? "ec-post-error" : undefined}
              className={`ec-input ec-select ${
                errors.postId ? "ec-input--invalid" : ""
              }`}
              {...register("postId")}
            >
              <option value="">
                {!hasPublishedPosts
                  ? t("dashboard.eligibility.states.verifyingTitle")
                  : t("dashboard.eligibility.form.postPlaceholder")}
              </option>
              {visiblePosts.map((post) => (
                <option key={post.id} value={post.id}>
                  [{post.board}]{" "}
                  {pickBilingualField(post, "titleEn", "titleTa", i18n.language, post.slug)}
                </option>
              ))}
            </select>
            {selectedPostId && (
              <button
                type="button"
                className="ec-btn ec-btn--secondary"
                onClick={() => onPreviewPost(selectedPostId)}
              >
                <Eye size={16} aria-hidden="true" />
                <span>{t("dashboard.eligibility.card.viewDetails")}</span>
              </button>
            )}
          </div>
          {errors.postId && (
            <p id="ec-post-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.postId.message)}</span>
            </p>
          )}
        </div>

        <div className="ec-field">
          <div className="ec-age-mode-row">
            <label
              htmlFor={ageMode === "dob" ? "ec-dob" : "ec-age"}
              className="ec-label"
            >
              {ageMode === "dob"
                ? t("dashboard.eligibility.form.dobLabel")
                : t("dashboard.eligibility.form.ageLabel")}
            </label>
            <div
              className="ec-mode-toggle"
              role="group"
              aria-label={t("dashboard.eligibility.form.ageModeLabel")}
            >
              <button
                type="button"
                className={`ec-mode-toggle__btn ${
                  ageMode === "age" ? "ec-mode-toggle__btn--active" : ""
                }`}
                aria-pressed={ageMode === "age"}
                onClick={() => handleAgeModeChange("age")}
              >
                {t("dashboard.eligibility.form.ageModeAge")}
              </button>
              <button
                type="button"
                className={`ec-mode-toggle__btn ${
                  ageMode === "dob" ? "ec-mode-toggle__btn--active" : ""
                }`}
                aria-pressed={ageMode === "dob"}
                onClick={() => handleAgeModeChange("dob")}
              >
                {t("dashboard.eligibility.form.ageModeDob")}
              </button>
            </div>
          </div>

          {ageMode === "dob" ? (
            <>
              <input
                id="ec-dob"
                type="date"
                max={todayIso}
                required
                aria-invalid={errors.dateOfBirth ? "true" : "false"}
                aria-describedby={errors.dateOfBirth ? "ec-dob-error" : "ec-dob-hint"}
                className={`ec-input ${
                  errors.dateOfBirth ? "ec-input--invalid" : ""
                }`}
                {...register("dateOfBirth")}
              />
              <p id="ec-dob-hint" className="ec-field-hint">
                {t("dashboard.eligibility.form.dobHint")}
              </p>
              {errors.dateOfBirth && (
                <p id="ec-dob-error" className="ec-field-error">
                  <AlertCircle
                    size={14}
                    className="ec-field-error__icon"
                    aria-hidden="true"
                  />
                  <span>{t(errors.dateOfBirth.message)}</span>
                </p>
              )}
            </>
          ) : (
            <>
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
            </>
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

        <div className="ec-field">
          <label htmlFor="ec-educationLevel" className="ec-label">
            {t("dashboard.eligibility.form.qualificationLabel")}
          </label>
          <select
            id="ec-educationLevel"
            required
            aria-invalid={errors.educationLevel ? "true" : "false"}
            aria-describedby={
              errors.educationLevel ? "ec-qualification-error" : undefined
            }
            className={`ec-input ec-select ${
              errors.educationLevel ? "ec-input--invalid" : ""
            }`}
            {...register("educationLevel")}
          >
            <option value="">
              {t("dashboard.eligibility.form.qualificationPlaceholder")}
            </option>
            {options.educationLevels.map((option) => (
              <option key={option.value} value={option.value}>
                {getOptionLabel(option, i18n.language)}
              </option>
            ))}
          </select>
          {errors.educationLevel && (
            <p id="ec-qualification-error" className="ec-field-error">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.educationLevel.message)}</span>
            </p>
          )}
        </div>

        <div className="ec-field">
          <label htmlFor="ec-subject" className="ec-label">
            {t("dashboard.eligibility.form.subjectLabel")}
          </label>
          <select
            id="ec-subject"
            required
            aria-invalid={errors.subject ? "true" : "false"}
            aria-describedby={errors.subject ? "ec-subject-error" : undefined}
            className={`ec-input ec-select ${
              errors.subject ? "ec-input--invalid" : ""
            }`}
            {...register("subject")}
          >
            <option value="">
              {t("dashboard.eligibility.form.subjectPlaceholder")}
            </option>
            {options.subjects.map((option) => (
              <option key={option.value} value={option.value}>
                {getOptionLabel(option, i18n.language)}
              </option>
            ))}
          </select>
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

        <fieldset
          className="ec-fieldset ec-field--full"
          aria-describedby={errors.category ? "ec-category-error" : undefined}
        >
          <legend className="ec-label">
            {t("dashboard.eligibility.form.categoryLabel")}
          </legend>
          <div className="ec-segmented">
            {options.categories.map((option) => {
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
                    {getOptionLabel(option, i18n.language)}
                  </label>
                </span>
              );
            })}
          </div>
          {errors.category && (
            <p id="ec-category-error" className="ec-field-error ec-field-error--spaced">
              <AlertCircle
                size={14}
                className="ec-field-error__icon"
                aria-hidden="true"
              />
              <span>{t(errors.category.message)}</span>
            </p>
          )}
        </fieldset>

        <fieldset className="ec-fieldset ec-field--full">
          <legend className="ec-label">
            {t("dashboard.eligibility.form.additionalLabel")}
          </legend>
          <div className="ec-chips">
            {options.certificates.map((option) => {
              const inputId = `ec-cert-${option.value}`;
              const isChecked =
                Array.isArray(selectedCertificates) &&
                selectedCertificates.includes(option.value);
              return (
                <span key={option.value} className="ec-chip">
                  <input
                    id={inputId}
                    type="checkbox"
                    value={option.value}
                    className="ec-chip__input"
                    {...register("certificates")}
                  />
                  <label htmlFor={inputId} className="ec-chip__label">
                    {isChecked && (
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                    )}
                    <span>{getOptionLabel(option, i18n.language)}</span>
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
            {options.tntetPapers.map((option) => {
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
                    <span>{getOptionLabel(option, i18n.language)}</span>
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

        <p className="ec-field-hint ec-field--full">
          {t("dashboard.eligibility.form.privacyNote")}
        </p>

        <div className="ec-actions ec-field--full">
          <button
            type="submit"
            disabled={isChecking || !hasPublishedPosts}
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
