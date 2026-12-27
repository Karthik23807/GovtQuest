import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { useOutletContext, useSearchParams } from "react-router-dom";
import EligibilityForm from "./EligibilityForm";
import ExamDetailsModal from "./ExamDetailsModal";
import SuggestedExamsSection from "./SuggestedExamsSection";
import {
  buildSampleEligibilityResults,
  EMPTY_ELIGIBILITY_VALUES,
  SAMPLE_PROFILE_DEFAULTS,
} from "./eligibilityMockData";
import { eligibilitySchema } from "./eligibilityValidation";
import "./styles/eligibility-checker.css";

const CHECK_DELAY_MS = 350;
const IS_DEV = import.meta.env.DEV;

export default function EligibilityCheckerPage() {
  const { t } = useTranslation();
  const outlet = useOutletContext() || {};
  const { isLoading = false, error = null, refetch } = outlet;
  const [searchParams, setSearchParams] = useSearchParams();
  const queryState = IS_DEV ? searchParams.get("state") : null;

  const form = useForm({
    resolver: zodResolver(eligibilitySchema),
    defaultValues: EMPTY_ELIGIBILITY_VALUES,
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const [resultsState, setResultsState] = useState(() => ({
    status: "empty_initial",
    exams: [],
    activeFilter: "all",
    isSampleProfile: false,
    profileStatusKey: "dashboard.eligibility.form.profileReady",
  }));

  const [savedExamIds, setSavedExamIds] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [liveMessage, setLiveMessage] = useState("");
  const checkTimerRef = useRef(null);
  const modalTriggerRef = useRef(null);

  useEffect(() => {
    document.title = t("dashboard.eligibility.pageTitle");
  }, [t]);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) {
        window.clearTimeout(checkTimerRef.current);
      }
    };
  }, []);

  const effectiveStatus =
    queryState === "loading" ||
    queryState === "error" ||
    queryState === "empty"
      ? queryState === "empty"
        ? "empty_initial"
        : queryState
      : resultsState.status;

  const isChecking = effectiveStatus === "loading";

  const selectedExam =
    resultsState.exams.find((exam) => exam.id === selectedExamId) ?? null;

  const clearSimulatedStateParam = () => {
    if (!IS_DEV || !queryState) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("state");
    setSearchParams(nextParams, { replace: true });
  };

  const runSampleCheck = (values, { isSampleProfile = false } = {}) => {
    if (checkTimerRef.current) {
      window.clearTimeout(checkTimerRef.current);
    }

    clearSimulatedStateParam();
    setResultsState((prev) => ({
      ...prev,
      status: "loading",
      activeFilter: "all",
    }));
    setLiveMessage(t("dashboard.eligibility.states.loadingAnnouncement"));

    checkTimerRef.current = window.setTimeout(() => {
      checkTimerRef.current = null;
      const matched = buildSampleEligibilityResults(values);
      const nextStatus = matched.length > 0 ? "results" : "empty_no_matches";
      setResultsState({
        status: nextStatus,
        exams: matched,
        activeFilter: "all",
        isSampleProfile,
        profileStatusKey: isSampleProfile
          ? "dashboard.eligibility.form.profileSample"
          : "dashboard.eligibility.form.profileManual",
      });
      setLiveMessage(
        t("dashboard.eligibility.results.matchCount", {
          count: matched.length,
        })
      );
    }, CHECK_DELAY_MS);
  };

  const handleFormSubmit = (values) => {
    runSampleCheck(values, { isSampleProfile: false });
  };

  const handleReset = () => {
    if (checkTimerRef.current) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
    clearSimulatedStateParam();
    form.reset(EMPTY_ELIGIBILITY_VALUES);
    setSelectedExamId(null);
    setResultsState({
      status: "empty_initial",
      exams: [],
      activeFilter: "all",
      isSampleProfile: false,
      profileStatusKey: "dashboard.eligibility.form.profileCleared",
    });
    setLiveMessage(t("dashboard.eligibility.states.resetAnnouncement"));
  };

  const handleLoadSample = () => {
    if (!IS_DEV) return;
    clearSimulatedStateParam();
    form.reset(SAMPLE_PROFILE_DEFAULTS);
    runSampleCheck(SAMPLE_PROFILE_DEFAULTS, { isSampleProfile: true });
  };

  const handleRetry = () => {
    clearSimulatedStateParam();
    const values = form.getValues();
    const hasInputs = Boolean(
      values.age?.trim() ||
        values.highestQualification?.trim() ||
        values.subject?.trim() ||
        values.marksPercentage?.trim()
    );
    if (hasInputs) {
      const keepSample = resultsState.isSampleProfile && !form.formState.isDirty;
      void form.handleSubmit((validValues) => {
        runSampleCheck(validValues, { isSampleProfile: keepSample });
      })();
      return;
    }
    if (IS_DEV) {
      handleLoadSample();
      return;
    }
    handleReset();
  };

  const handleToggleSave = (examId) => {
    const exists = savedExamIds.includes(examId);
    const next = exists
      ? savedExamIds.filter((id) => id !== examId)
      : [...savedExamIds, examId];
    setSavedExamIds(next);

    const exam = resultsState.exams.find((item) => item.id === examId);
    if (exam) {
      setLiveMessage(
        t(
          exists
            ? "dashboard.eligibility.card.removedBookmarkAnnouncement"
            : "dashboard.eligibility.card.savedBookmarkAnnouncement",
          { title: t(exam.titleKey) }
        )
      );
    }
  };

  const handleViewDetails = (exam) => {
    modalTriggerRef.current = document.activeElement;
    setSelectedExamId(exam.id);
  };

  const handleCloseModal = () => {
    setSelectedExamId(null);
    window.requestAnimationFrame(() => {
      if (modalTriggerRef.current instanceof HTMLElement) {
        modalTriggerRef.current.focus();
      }
    });
  };

  if (isLoading) {
    return (
      <div className="ec-shell-skeleton" aria-hidden="true">
        <div className="ec-shell-skeleton__header" />
        <div className="ec-shell-skeleton__form" />
        <div className="ec-shell-skeleton__cards">
          <div className="ec-shell-skeleton__card" />
          <div className="ec-shell-skeleton__card" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section className="ec-page" aria-labelledby="ec-error-heading">
        <div className="ec-shell-error" role="alert">
          <h1 id="ec-error-heading" className="ec-shell-error__title">
            {t("dashboard.error.title")}
          </h1>
          <p className="ec-shell-error__description">
            {t("dashboard.error.description")}
          </p>
          {typeof refetch === "function" && (
            <button
              type="button"
              className="ec-btn ec-btn--primary"
              onClick={refetch}
            >
              {t("dashboard.error.retry")}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="ec-page">
      <div className="ec-visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      <header className="ec-page-header">
        <h1 className="ec-page-header__title">
          {t("dashboard.eligibility.heading")}
        </h1>
        <p className="ec-page-header__subtitle">
          {t("dashboard.eligibility.subtitle")}
        </p>
      </header>

      <EligibilityForm
        form={form}
        onSubmit={handleFormSubmit}
        onReset={handleReset}
        isChecking={isChecking}
        profileStatusKey={
          form.formState.isDirty && resultsState.isSampleProfile
            ? "dashboard.eligibility.form.profileManual"
            : resultsState.profileStatusKey
        }
        isSampleProfile={
          resultsState.isSampleProfile && !form.formState.isDirty
        }
      />

      <SuggestedExamsSection
        status={effectiveStatus}
        exams={effectiveStatus === "empty_initial" ? [] : resultsState.exams}
        activeFilter={resultsState.activeFilter}
        onFilterChange={(nextFilter) =>
          setResultsState((prev) => ({ ...prev, activeFilter: nextFilter }))
        }
        savedIds={savedExamIds}
        onToggleSave={handleToggleSave}
        onViewDetails={handleViewDetails}
        onRetry={handleRetry}
        onLoadSample={IS_DEV ? handleLoadSample : undefined}
      />

      <p className="ec-disclaimer">
        {t("dashboard.eligibility.disclaimer")}
      </p>

      <ExamDetailsModal
        exam={selectedExam}
        isSaved={Boolean(selectedExam && savedExamIds.includes(selectedExam.id))}
        onToggleSave={handleToggleSave}
        onClose={handleCloseModal}
      />
    </div>
  );
}
