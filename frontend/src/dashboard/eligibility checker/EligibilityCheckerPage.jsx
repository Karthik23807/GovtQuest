import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { useOutletContext } from "react-router-dom";
import EligibilityForm from "./EligibilityForm";
import ExamDetailsModal from "./ExamDetailsModal";
import SuggestedExamsSection from "./SuggestedExamsSection";
import {
  fetchEligibilityCatalog,
  fetchPublishedPostDetail,
  submitEligibilityCheck,
} from "./eligibilityApi";
import {
  buildCheckRequestPayload,
  createErrorCheckState,
  createInitialCheckState,
  createLoadingCheckState,
  createSuccessCheckState,
  DEFAULT_ELIGIBILITY_OPTIONS,
  deriveCatalogSummary,
  EMPTY_ELIGIBILITY_VALUES,
  getLangCode,
  pickBilingualField,
} from "./eligibilityState";
import { eligibilitySchema } from "./eligibilityValidation";
import { getApiErrorMessage } from "../../lib/axiosClient";
import "./styles/eligibility-checker.css";

export default function EligibilityCheckerPage() {
  const { t, i18n } = useTranslation();
  const outlet = useOutletContext() || {};
  const {
    isLoading: isLayoutLoading = false,
    error: layoutError = null,
    refetch: refetchLayout,
  } = outlet;

  const form = useForm({
    resolver: zodResolver(eligibilitySchema),
    defaultValues: EMPTY_ELIGIBILITY_VALUES,
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const [catalogState, setCatalogState] = useState({
    status: "loading",
    boards: [],
    posts: [],
    options: DEFAULT_ELIGIBILITY_OPTIONS,
    hasPublishedPosts: false,
    errorMessage: null,
  });

  const [checkState, setCheckState] = useState(() => createInitialCheckState());
  const [savedExamIds, setSavedExamIds] = useState([]);
  const [modalState, setModalState] = useState({
    isOpen: false,
    postId: null,
    post: null,
    result: null,
    isLoading: false,
    error: null,
  });
  const [liveMessage, setLiveMessage] = useState("");
  const modalTriggerRef = useRef(null);

  useEffect(() => {
    document.title = t("dashboard.eligibility.pageTitle");
  }, [t]);

  const loadCatalog = useCallback(async () => {
    setCatalogState((prev) => ({
      ...prev,
      status: "loading",
      errorMessage: null,
    }));
    try {
      const catalog = await fetchEligibilityCatalog();
      const summary = deriveCatalogSummary(catalog);
      setCatalogState({
        status: "ready",
        ...summary,
        errorMessage: null,
      });
    } catch (error) {
      setCatalogState((prev) => ({
        ...prev,
        status: "error",
        errorMessage: getApiErrorMessage(error),
      }));
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const runEligibilityCheck = async (values) => {
    setCheckState((prev) => createLoadingCheckState(prev));
    setLiveMessage(t("dashboard.eligibility.states.loadingAnnouncement"));

    try {
      const payload = buildCheckRequestPayload(values);
      const evaluation = await submitEligibilityCheck(payload);
      const nextState = createSuccessCheckState(evaluation);
      setCheckState(nextState);
      setLiveMessage(
        t("dashboard.eligibility.results.matchCount", {
          count: nextState.results.length,
        }),
      );
    } catch (error) {
      const message = getApiErrorMessage(error);
      setCheckState(createErrorCheckState(message));
      setLiveMessage(message);
    }
  };

  const handleFormSubmit = (values) => {
    void runEligibilityCheck(values);
  };

  const handleReset = () => {
    form.reset(EMPTY_ELIGIBILITY_VALUES);
    setModalState({
      isOpen: false,
      postId: null,
      post: null,
      result: null,
      isLoading: false,
      error: null,
    });
    setCheckState(createInitialCheckState());
    setLiveMessage(t("dashboard.eligibility.states.resetAnnouncement"));
  };

  const handleRetryCheck = () => {
    void form.handleSubmit((validValues) => {
      void runEligibilityCheck(validValues);
    })();
  };

  const handleToggleSave = (postId) => {
    const exists = savedExamIds.includes(postId);
    const next = exists
      ? savedExamIds.filter((id) => id !== postId)
      : [...savedExamIds, postId];
    setSavedExamIds(next);

    const post =
      catalogState.posts.find((item) => item.id === postId)
      || checkState.results.find((item) => item.post?.id === postId)?.post
      || modalState.post;
    if (post) {
      const title = pickBilingualField(
        post,
        "titleEn",
        "titleTa",
        getLangCode(i18n.language),
        post.slug,
      );
      setLiveMessage(
        t(
          exists
            ? "dashboard.eligibility.card.removedBookmarkAnnouncement"
            : "dashboard.eligibility.card.savedBookmarkAnnouncement",
          { title },
        ),
      );
    }
  };

  const loadPostDetailModal = useCallback(async (postId, result = null) => {
    setModalState({
      isOpen: true,
      postId,
      post: result?.post || null,
      result,
      isLoading: true,
      error: null,
    });
    try {
      const detail = await fetchPublishedPostDetail(postId);
      setModalState((prev) =>
        prev.isOpen && prev.postId === postId
          ? {
              ...prev,
              post: detail,
              isLoading: false,
              error: null,
            }
          : prev,
      );
    } catch (error) {
      const message = getApiErrorMessage(error);
      setModalState((prev) =>
        prev.isOpen && prev.postId === postId
          ? {
              ...prev,
              isLoading: false,
              error: message,
            }
          : prev,
      );
    }
  }, []);

  const handleViewDetails = (postId, result = null) => {
    modalTriggerRef.current = document.activeElement;
    void loadPostDetailModal(postId, result);
  };

  const handleCloseModal = () => {
    setModalState({
      isOpen: false,
      postId: null,
      post: null,
      result: null,
      isLoading: false,
      error: null,
    });
    window.requestAnimationFrame(() => {
      if (modalTriggerRef.current instanceof HTMLElement) {
        modalTriggerRef.current.focus();
      }
    });
  };

  if (isLayoutLoading || catalogState.status === "loading") {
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

  if (layoutError || catalogState.status === "error") {
    return (
      <section className="ec-page" aria-labelledby="ec-error-heading">
        <div className="ec-shell-error" role="alert">
          <h1 id="ec-error-heading" className="ec-shell-error__title">
            {t("dashboard.error.title")}
          </h1>
          <p className="ec-shell-error__description">
            {catalogState.errorMessage || t("dashboard.error.description")}
          </p>
          <button
            type="button"
            className="ec-btn ec-btn--primary"
            onClick={() => {
              if (layoutError && typeof refetchLayout === "function") {
                void refetchLayout();
              } else {
                void loadCatalog();
              }
            }}
          >
            {t("dashboard.error.retry")}
          </button>
        </div>
      </section>
    );
  }

  const profileStatusKey =
    checkState.status === "results"
      ? "dashboard.eligibility.form.profileChecked"
      : form.formState.isDirty
        ? "dashboard.eligibility.form.profileManual"
        : "dashboard.eligibility.form.profileReady";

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
        boards={catalogState.boards}
        posts={catalogState.posts}
        options={catalogState.options}
        hasPublishedPosts={catalogState.hasPublishedPosts}
        onSubmit={handleFormSubmit}
        onReset={handleReset}
        onPreviewPost={(postId) => handleViewDetails(postId, null)}
        isChecking={checkState.status === "loading"}
        profileStatusKey={profileStatusKey}
      />

      <SuggestedExamsSection
        status={checkState.status}
        hasPublishedPosts={catalogState.hasPublishedPosts}
        results={checkState.results}
        errorMessage={checkState.errorMessage}
        activeFilter={checkState.activeFilter}
        onFilterChange={(nextFilter) =>
          setCheckState((prev) => ({ ...prev, activeFilter: nextFilter }))
        }
        savedIds={savedExamIds}
        onToggleSave={handleToggleSave}
        onViewDetails={handleViewDetails}
        onRetry={handleRetryCheck}
      />

      <p className="ec-disclaimer">{t("dashboard.eligibility.disclaimer")}</p>

      <ExamDetailsModal
        isOpen={modalState.isOpen}
        post={modalState.post}
        result={modalState.result}
        isLoading={modalState.isLoading}
        error={modalState.error}
        onRetry={
          modalState.postId
            ? () => void loadPostDetailModal(modalState.postId, modalState.result)
            : undefined
        }
        isSaved={Boolean(
          modalState.post?.id && savedExamIds.includes(modalState.post.id),
        )}
        onToggleSave={handleToggleSave}
        onClose={handleCloseModal}
      />
    </div>
  );
}
