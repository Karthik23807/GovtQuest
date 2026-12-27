import { useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  AlertTriangle,
  ClipboardList,
  Filter,
  Info,
  SearchX,
} from "lucide-react";
import ExamEligibilityCard from "./ExamEligibilityCard";
import "./styles/eligibility-results.css";

const FILTER_KEYS = ["all", "eligible", "action_needed"];

export default function SuggestedExamsSection({
  status,
  exams,
  activeFilter,
  onFilterChange,
  savedIds,
  onToggleSave,
  onViewDetails,
  onRetry,
  onLoadSample,
}) {
  const { t } = useTranslation();
  const tabRefs = useRef({});

  const showSampleLoader = import.meta.env.DEV && typeof onLoadSample === "function";

  const eligibleCount = exams.filter((exam) => exam.status === "eligible").length;
  const actionCount = exams.filter(
    (exam) => exam.status === "action_needed"
  ).length;

  const filteredExams =
    activeFilter === "all"
      ? exams
      : exams.filter((exam) => exam.status === activeFilter);

  const countsByFilter = {
    all: exams.length,
    eligible: eligibleCount,
    action_needed: actionCount,
  };

  const tabLabels = {
    all: t("dashboard.eligibility.results.tabs.all", { count: countsByFilter.all }),
    eligible: t("dashboard.eligibility.results.tabs.eligible", {
      count: countsByFilter.eligible,
    }),
    action_needed: t("dashboard.eligibility.results.tabs.actionNeeded", {
      count: countsByFilter.action_needed,
    }),
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % FILTER_KEYS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + FILTER_KEYS.length) % FILTER_KEYS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = FILTER_KEYS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextFilter = FILTER_KEYS[nextIndex];
    onFilterChange(nextFilter);
    tabRefs.current[nextFilter]?.focus();
  };

  const renderCountSubtitle = () => {
    if (status === "loading") {
      return t("dashboard.eligibility.states.loadingSubtitle");
    }
    if (status === "error") {
      return t("dashboard.eligibility.states.errorSubtitle");
    }
    if (status === "empty_initial") {
      return t("dashboard.eligibility.states.initialSubtitle");
    }
    return t("dashboard.eligibility.results.matchCount", {
      count: exams.length,
    });
  };

  return (
    <section
      className="ec-results"
      aria-labelledby="ec-results-heading"
    >
      <div className="ec-results__header">
        <div className="ec-results__heading-group">
          <div className="ec-results__title-row">
            <h2 id="ec-results-heading" className="ec-results__title">
              {t("dashboard.eligibility.results.heading")}
            </h2>
            <span className="ec-sample-pill">
              <Info size={12} aria-hidden="true" />
              <span>{t("dashboard.eligibility.results.sampleBadge")}</span>
            </span>
          </div>
          <p className="ec-results__count">{renderCountSubtitle()}</p>
        </div>

        <div
          className="ec-tabs"
          role="tablist"
          aria-label={t("dashboard.eligibility.results.filterLabel")}
        >
          {FILTER_KEYS.map((filterKey, index) => {
            const isSelected = activeFilter === filterKey;
            return (
              <button
                key={filterKey}
                ref={(node) => {
                  tabRefs.current[filterKey] = node;
                }}
                id={`ec-tab-${filterKey}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="ec-results-panel"
                tabIndex={isSelected ? 0 : -1}
                className={`ec-tab ${isSelected ? "ec-tab--active" : ""}`}
                onClick={() => onFilterChange(filterKey)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tabLabels[filterKey]}
              </button>
            );
          })}
        </div>
      </div>

      {status === "results" && (
        <div className="ec-sample-warning" role="note">
          <AlertTriangle
            size={16}
            className="ec-sample-warning__icon"
            aria-hidden="true"
          />
          <p className="ec-sample-warning__text">
            {t("dashboard.eligibility.results.sampleWarning")}
          </p>
        </div>
      )}

      <div
        id="ec-results-panel"
        role="tabpanel"
        aria-labelledby={`ec-tab-${activeFilter}`}
        className="ec-results-container"
      >
        {status === "loading" && (
          <div className="ec-results-grid" role="status" aria-live="polite">
            <span className="ec-visually-hidden">
              {t("dashboard.eligibility.states.loadingAnnouncement")}
            </span>
            <div className="ec-skeleton-card" aria-hidden="true">
              <div className="ec-skeleton-line ec-skeleton-line--sm" />
              <div className="ec-skeleton-line ec-skeleton-line--lg" />
              <div className="ec-skeleton-block" />
            </div>
            <div className="ec-skeleton-card" aria-hidden="true">
              <div className="ec-skeleton-line ec-skeleton-line--sm" />
              <div className="ec-skeleton-line ec-skeleton-line--lg" />
              <div className="ec-skeleton-block" />
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="ec-state-card ec-state-card--error" role="alert">
            <div className="ec-state-card__header">
              <AlertCircle size={20} className="ec-state-card__icon" aria-hidden="true" />
              <h3 className="ec-state-card__title">
                {t("dashboard.eligibility.states.errorTitle")}
              </h3>
            </div>
            <p className="ec-state-card__body">
              {t("dashboard.eligibility.states.errorDescription")}
            </p>
            <button
              type="button"
              className="ec-btn ec-btn--secondary"
              onClick={onRetry}
            >
              {t("dashboard.eligibility.states.retryButton")}
            </button>
          </div>
        )}

        {status === "empty_initial" && (
          <div className="ec-state-card">
            <div className="ec-state-card__header">
              <ClipboardList size={20} className="ec-state-card__icon" aria-hidden="true" />
              <h3 className="ec-state-card__title">
                {t("dashboard.eligibility.states.initialTitle")}
              </h3>
            </div>
            <p className="ec-state-card__body">
              {t(
                showSampleLoader
                  ? "dashboard.eligibility.states.initialDescriptionDev"
                  : "dashboard.eligibility.states.initialDescription"
              )}
            </p>
            {showSampleLoader && (
              <button
                type="button"
                className="ec-btn ec-btn--secondary"
                onClick={onLoadSample}
              >
                {t("dashboard.eligibility.states.loadSampleButton")}
              </button>
            )}
          </div>
        )}

        {status === "empty_no_matches" && (
          <div className="ec-state-card">
            <div className="ec-state-card__header">
              <SearchX size={20} className="ec-state-card__icon" aria-hidden="true" />
              <h3 className="ec-state-card__title">
                {t("dashboard.eligibility.states.noMatchesTitle")}
              </h3>
            </div>
            <p className="ec-state-card__body">
              {t(
                showSampleLoader
                  ? "dashboard.eligibility.states.noMatchesDescriptionDev"
                  : "dashboard.eligibility.states.noMatchesDescription"
              )}
            </p>
            {showSampleLoader && (
              <button
                type="button"
                className="ec-btn ec-btn--secondary"
                onClick={onLoadSample}
              >
                {t("dashboard.eligibility.states.loadSampleButton")}
              </button>
            )}
          </div>
        )}

        {status === "results" && filteredExams.length === 0 && (
          <div className="ec-state-card">
            <div className="ec-state-card__header">
              <Filter size={20} className="ec-state-card__icon" aria-hidden="true" />
              <h3 className="ec-state-card__title">
                {t("dashboard.eligibility.states.emptyFilterTitle")}
              </h3>
            </div>
            <p className="ec-state-card__body">
              {t("dashboard.eligibility.states.emptyFilterDescription")}
            </p>
            <button
              type="button"
              className="ec-btn ec-btn--secondary"
              onClick={() => onFilterChange("all")}
            >
              {t("dashboard.eligibility.states.showAllButton")}
            </button>
          </div>
        )}

        {status === "results" && filteredExams.length > 0 && (
          <div className="ec-results-grid">
            {filteredExams.map((exam) => (
              <ExamEligibilityCard
                key={exam.id}
                exam={exam}
                isSaved={savedIds.includes(exam.id)}
                onToggleSave={onToggleSave}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
