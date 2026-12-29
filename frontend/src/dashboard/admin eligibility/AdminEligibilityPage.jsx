import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getApiErrorMessage } from "../../lib/axiosClient";
import { getLangCode, pickBilingualField } from "../eligibility checker/eligibilityState.js";
import Icon from "../Icon";
import {
  ExamFormModal,
  NotificationFormModal,
  PostFormModal,
  RuleFormModal,
} from "./AdminHierarchyModals";
import ArchiveConfirmModal from "./ArchiveConfirmModal";
import PublishReviewModal from "./PublishReviewModal";
import {
  archiveAdminExam,
  archiveAdminNotification,
  archiveAdminPost,
  archiveAdminRule,
  createAdminExam,
  createAdminNotification,
  createAdminPost,
  createAdminRule,
  fetchAdminEligibilityTree,
  setAdminExamStatus,
  setAdminNotificationStatus,
  setAdminPostStatus,
  updateAdminExam,
  updateAdminNotification,
  updateAdminPost,
  updateAdminRule,
} from "./adminEligibilityApi.js";
import {
  ADMIN_BOARDS,
  buildConfirmVerificationPayload,
  filterAdminExams,
  formatDateInput,
  isRuleFlaggedForVerification,
  summarizeAdminTree,
} from "./adminEligibilityState.js";
import "./styles/admin-eligibility.css";

function getStatusPillClass(status) {
  if (status === "PUBLISHED") return "ad-pill ad-pill--published";
  if (status === "ARCHIVED") return "ad-pill ad-pill--archived";
  return "ad-pill ad-pill--draft";
}

export default function AdminEligibilityPage() {
  const { t, i18n } = useTranslation();
  const lang = getLangCode(i18n.language);
  const notSpecified = t("dashboard.adminEligibility.notSpecified");

  const [treeState, setTreeState] = useState({
    status: "loading",
    exams: [],
    errorMessage: null,
  });
  const [filters, setFilters] = useState({
    board: "ALL",
    status: "ALL",
    query: "",
    onlyFlagged: false,
    includeArchived: false,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalError, setModalError] = useState(null);
  const [isMutating, setIsMutating] = useState(false);

  const [formDialog, setFormDialog] = useState(null);
  const [publishDialog, setPublishDialog] = useState(null);
  const [archiveDialog, setArchiveDialog] = useState(null);

  useEffect(() => {
    document.title = t("dashboard.adminEligibility.pageTitle");
  }, [t]);

  const loadTree = useCallback(async (includeArchived = filters.includeArchived) => {
    setTreeState((prev) => ({ ...prev, status: "loading", errorMessage: null }));
    try {
      const data = await fetchAdminEligibilityTree({ includeArchived });
      const exams = Array.isArray(data?.exams) ? data.exams : [];
      setTreeState({
        status: "ready",
        exams,
        errorMessage: null,
      });
      return exams;
    } catch (error) {
      setTreeState({
        status: "error",
        exams: [],
        errorMessage: getApiErrorMessage(error),
      });
      return null;
    }
  }, [filters.includeArchived]);

  useEffect(() => {
    let active = true;
    fetchAdminEligibilityTree({ includeArchived: filters.includeArchived })
      .then((data) => {
        if (!active) return;
        setTreeState({
          status: "ready",
          exams: Array.isArray(data?.exams) ? data.exams : [],
          errorMessage: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setTreeState({
          status: "error",
          exams: [],
          errorMessage: getApiErrorMessage(error),
        });
      });
    return () => {
      active = false;
    };
  }, [filters.includeArchived]);

  const summary = summarizeAdminTree(treeState.exams);
  const visibleExams = filterAdminExams(treeState.exams, filters);

  const runMutation = async (fn, { successKey, closeModal = true } = {}) => {
    setIsMutating(true);
    setModalError(null);
    try {
      const result = await fn();
      const refreshedExams = await loadTree(filters.includeArchived);
      if (closeModal) {
        setFormDialog(null);
        setPublishDialog(null);
        setArchiveDialog(null);
      }
      if (result?.revertedToDraft) {
        setFeedback({
          tone: "warning",
          message: t("dashboard.adminEligibility.feedback.revertedToDraft"),
        });
      } else if (successKey) {
        setFeedback({ tone: "success", message: t(successKey) });
      }
      return refreshedExams;
    } catch (error) {
      setModalError(getApiErrorMessage(error));
      return null;
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleParentStatus = async (type, record) => {
    const nextStatus = record.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setIsMutating(true);
    setFeedback(null);
    try {
      if (type === "exam") await setAdminExamStatus(record.id, nextStatus);
      else if (type === "notification") await setAdminNotificationStatus(record.id, nextStatus);
      else if (type === "post") await setAdminPostStatus(record.id, nextStatus);

      await loadTree(filters.includeArchived);
      setFeedback({
        tone: "success",
        message: nextStatus === "PUBLISHED"
          ? t("dashboard.adminEligibility.feedback.published")
          : t("dashboard.adminEligibility.feedback.movedToDraft"),
      });
    } catch (error) {
      setFeedback({ tone: "error", message: getApiErrorMessage(error) });
    } finally {
      setIsMutating(false);
    }
  };

  const openEditRule = (exam, notification, post, rule) => {
    setModalError(null);
    setFormDialog({
      type: "rule",
      mode: "edit",
      parentPost: post,
      record: rule,
      contextLabel: `${exam.board} • ${notification.slug}`,
    });
  };

  const modalKey = formDialog
    ? `${formDialog.type}-${formDialog.mode}-${formDialog.record?.id || formDialog.parentId || "new"}`
    : "closed";

  return (
    <div className="ad-page">
      <header className="ad-header">
        <div className="ad-header__copy">
          <h1 className="ad-header__title">{t("dashboard.adminEligibility.heading")}</h1>
          <p className="ad-header__subtitle">{t("dashboard.adminEligibility.subtitle")}</p>
        </div>
        <div className="ad-btn-row">
          <button
            type="button"
            className="ad-btn ad-btn--secondary"
            onClick={() => void loadTree(filters.includeArchived)}
            disabled={treeState.status === "loading" || isMutating}
          >
            <Icon name="refresh" className="dashboard-icon--18" />
            <span>{t("dashboard.adminEligibility.actions.refresh")}</span>
          </button>
          <button
            type="button"
            className="ad-btn ad-btn--primary"
            onClick={() => {
              setModalError(null);
              setFormDialog({ type: "exam", mode: "create" });
            }}
            disabled={isMutating}
          >
            <Icon name="add" className="dashboard-icon--18" />
            <span>{t("dashboard.adminEligibility.actions.newExam")}</span>
          </button>
        </div>
      </header>

      <section className="ad-summary-grid" aria-label={t("dashboard.adminEligibility.summaryAriaLabel")}>
        <div className="ad-stat">
          <span className="ad-stat__value">{summary.examCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.exams")}</span>
        </div>
        <div className="ad-stat">
          <span className="ad-stat__value">{summary.notificationCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.notifications")}</span>
        </div>
        <div className="ad-stat">
          <span className="ad-stat__value">{summary.postCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.posts")}</span>
        </div>
        <div className="ad-stat">
          <span className="ad-stat__value">{summary.draftPostCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.draftPosts")}</span>
        </div>
        <div className="ad-stat">
          <span className="ad-stat__value">{summary.publishedPostCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.publishedPosts")}</span>
        </div>
        <div className={`ad-stat ${summary.flaggedCount > 0 ? "ad-stat--flagged" : ""}`}>
          <span className="ad-stat__value">{summary.flaggedCount}</span>
          <span className="ad-stat__label">{t("dashboard.adminEligibility.summary.flaggedVerification")}</span>
        </div>
      </section>

      {summary.flaggedCount > 0 ? (
        <div className="ad-alert ad-alert--warning" role="status">
          <Icon name="warning" className="dashboard-icon--18" />
          <div className="ad-alert__copy">
            <strong>{t("dashboard.adminEligibility.verification.bannerTitle")}</strong>
            <p>
              {t("dashboard.adminEligibility.verification.bannerBody", {
                count: summary.flaggedCount,
              })}
            </p>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div className={`ad-alert ad-alert--${feedback.tone}`} role="status">
          <Icon name={feedback.tone === "error" ? "error" : "info"} className="dashboard-icon--18" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <section className="ad-toolbar" aria-label={t("dashboard.adminEligibility.filtersAriaLabel")}>
        <div className="ad-toolbar__filters">
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.fields.board")}</span>
            <select
              className="ad-select"
              value={filters.board}
              onChange={(e) => setFilters((prev) => ({ ...prev, board: e.target.value }))}
            >
              <option value="ALL">{t("dashboard.adminEligibility.filters.allBoards")}</option>
              {ADMIN_BOARDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.filters.statusLabel")}</span>
            <select
              className="ad-select"
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="ALL">{t("dashboard.adminEligibility.filters.allStatuses")}</option>
              <option value="DRAFT">{t("dashboard.adminEligibility.status.DRAFT")}</option>
              <option value="PUBLISHED">{t("dashboard.adminEligibility.status.PUBLISHED")}</option>
              <option value="ARCHIVED">{t("dashboard.adminEligibility.status.ARCHIVED")}</option>
            </select>
          </label>
          <label className="ad-field">
            <span className="ad-field__label">{t("dashboard.adminEligibility.filters.searchLabel")}</span>
            <input
              type="search"
              className="ad-input"
              placeholder={t("dashboard.adminEligibility.filters.searchPlaceholder")}
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
            />
          </label>
        </div>

        <div className="ad-toolbar__toggles">
          <div className="ad-toolbar__checks">
            <label className="ad-checkbox-label">
              <input
                type="checkbox"
                checked={filters.onlyFlagged}
                onChange={(e) => setFilters((prev) => ({ ...prev, onlyFlagged: e.target.checked }))}
              />
              <span>{t("dashboard.adminEligibility.filters.onlyFlagged")}</span>
            </label>
            <label className="ad-checkbox-label">
              <input
                type="checkbox"
                checked={filters.includeArchived}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setTreeState((prev) => ({ ...prev, status: "loading", errorMessage: null }));
                  setFilters((prev) => ({ ...prev, includeArchived: checked }));
                }}
              />
              <span>{t("dashboard.adminEligibility.filters.includeArchived")}</span>
            </label>
          </div>
        </div>
      </section>

      {treeState.status === "loading" && treeState.exams.length === 0 ? (
        <div className="ad-empty-state" aria-live="polite">
          <Icon name="hourglass_top" className="dashboard-icon--2xl" />
          <strong>{t("dashboard.adminEligibility.states.loadingTitle")}</strong>
          <p>{t("dashboard.adminEligibility.states.loadingBody")}</p>
        </div>
      ) : treeState.status === "error" ? (
        <div className="ad-alert ad-alert--error" role="alert">
          <Icon name="error" className="dashboard-icon--18" />
          <div className="ad-alert__copy">
            <strong>{t("dashboard.adminEligibility.states.errorTitle")}</strong>
            <p>{treeState.errorMessage || t("dashboard.adminEligibility.states.errorBody")}</p>
            <div className="ad-btn-row">
              <button
                type="button"
                className="ad-btn ad-btn--secondary"
                onClick={() => void loadTree(filters.includeArchived)}
              >
                {t("dashboard.adminEligibility.actions.retry")}
              </button>
            </div>
          </div>
        </div>
      ) : visibleExams.length === 0 ? (
        <div className="ad-empty-state">
          <Icon name="inbox" className="dashboard-icon--2xl" />
          <strong>{t("dashboard.adminEligibility.states.emptyTitle")}</strong>
          <p>{t("dashboard.adminEligibility.states.emptyBody")}</p>
        </div>
      ) : (
        <section className="ad-tree" aria-label={t("dashboard.adminEligibility.treeAriaLabel")}>
          {visibleExams.map((exam) => {
            const examTitle = pickBilingualField(exam, "nameEn", "nameTa", lang, notSpecified);
            const examArchived = Boolean(exam.archivedAt || exam.status === "ARCHIVED");

            return (
              <article key={exam.id} className="ad-exam-card">
                <div className="ad-card-head">
                  <div className="ad-card-head__main">
                    <div className="ad-card-head__meta">
                      <span className="ad-pill ad-pill--neutral">{exam.board}</span>
                      <span className={getStatusPillClass(exam.status)}>
                        {t(`dashboard.adminEligibility.status.${exam.status}`)}
                      </span>
                      {exam.dataAvailability === "NOT_AVAILABLE" ? (
                        <span className="ad-pill ad-pill--warning">
                          {t("dashboard.eligibility.mrb.unavailableBadge")}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="ad-card-head__title">{examTitle}</h2>
                    <span className="ad-card-head__sub">{exam.slug}</span>
                  </div>

                  {!examArchived ? (
                    <div className="ad-btn-row">
                      <button
                        type="button"
                        className="ad-btn ad-btn--ghost"
                        disabled={isMutating}
                        onClick={() => {
                          setModalError(null);
                          setFormDialog({ type: "exam", mode: "edit", record: exam });
                        }}
                      >
                        <Icon name="edit" className="dashboard-icon--18" />
                        <span>{t("dashboard.adminEligibility.actions.edit")}</span>
                      </button>
                      <button
                        type="button"
                        className="ad-btn ad-btn--secondary"
                        disabled={isMutating}
                        onClick={() => void handleToggleParentStatus("exam", exam)}
                      >
                        <span>
                          {exam.status === "PUBLISHED"
                            ? t("dashboard.adminEligibility.actions.revertToDraft")
                            : t("dashboard.adminEligibility.actions.publish")}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="ad-btn ad-btn--secondary"
                        disabled={isMutating}
                        onClick={() => {
                          setModalError(null);
                          setFormDialog({ type: "notification", mode: "create", parentId: exam.id });
                        }}
                      >
                        <Icon name="add" className="dashboard-icon--18" />
                        <span>{t("dashboard.adminEligibility.actions.addNotification")}</span>
                      </button>
                      <button
                        type="button"
                        className="ad-btn ad-btn--danger"
                        disabled={isMutating}
                        onClick={() => {
                          setModalError(null);
                          setArchiveDialog({
                            type: "exam",
                            id: exam.id,
                            label: examTitle,
                            typeLabel: t("dashboard.adminEligibility.labels.exam"),
                          });
                        }}
                      >
                        <Icon name="archive" className="dashboard-icon--18" />
                        <span>{t("dashboard.adminEligibility.actions.archive")}</span>
                      </button>
                    </div>
                  ) : null}
                </div>

                {(exam.notifications || []).length > 0 ? (
                  <div className="ad-children">
                    {exam.notifications.map((notif) => {
                      const notifTitle = pickBilingualField(
                        notif,
                        "titleEn",
                        "titleTa",
                        lang,
                        notSpecified,
                      );
                      const notifArchived = Boolean(notif.archivedAt || notif.status === "ARCHIVED");

                      return (
                        <div key={notif.id} className="ad-notif-card">
                          <div className="ad-card-head">
                            <div className="ad-card-head__main">
                              <div className="ad-card-head__meta">
                                <span className="ad-pill ad-pill--neutral">
                                  {t("dashboard.adminEligibility.labels.notification")}
                                </span>
                                <span className={getStatusPillClass(notif.status)}>
                                  {t(`dashboard.adminEligibility.status.${notif.status}`)}
                                </span>
                              </div>
                              <h3 className="ad-card-head__title">{notifTitle}</h3>
                              <div className="ad-post-meta">
                                <span>
                                  {t("dashboard.adminEligibility.fields.notificationDate")}:{" "}
                                  {formatDateInput(notif.notificationDate) || notif.notificationDateLabel || notSpecified}
                                </span>
                                <span>
                                  {t("dashboard.adminEligibility.fields.ageCalculationDate")}:{" "}
                                  {formatDateInput(notif.ageCalculationDate) || notSpecified}
                                </span>
                                <span>
                                  {t("dashboard.adminEligibility.fields.officialSourceUrl")}:{" "}
                                  {notif.officialSourceUrl || notSpecified}
                                </span>
                              </div>
                            </div>

                            {!notifArchived ? (
                              <div className="ad-btn-row">
                                <button
                                  type="button"
                                  className="ad-btn ad-btn--ghost"
                                  disabled={isMutating}
                                  onClick={() => {
                                    setModalError(null);
                                    setFormDialog({ type: "notification", mode: "edit", record: notif });
                                  }}
                                >
                                  <Icon name="edit" className="dashboard-icon--18" />
                                  <span>{t("dashboard.adminEligibility.actions.edit")}</span>
                                </button>
                                <button
                                  type="button"
                                  className="ad-btn ad-btn--secondary"
                                  disabled={isMutating}
                                  onClick={() => void handleToggleParentStatus("notification", notif)}
                                >
                                  <span>
                                    {notif.status === "PUBLISHED"
                                      ? t("dashboard.adminEligibility.actions.revertToDraft")
                                      : t("dashboard.adminEligibility.actions.publish")}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  className="ad-btn ad-btn--secondary"
                                  disabled={isMutating}
                                  onClick={() => {
                                    setModalError(null);
                                    setFormDialog({ type: "post", mode: "create", parentId: notif.id });
                                  }}
                                >
                                  <Icon name="add" className="dashboard-icon--18" />
                                  <span>{t("dashboard.adminEligibility.actions.addPost")}</span>
                                </button>
                                <button
                                  type="button"
                                  className="ad-btn ad-btn--danger"
                                  disabled={isMutating}
                                  onClick={() => {
                                    setModalError(null);
                                    setArchiveDialog({
                                      type: "notification",
                                      id: notif.id,
                                      label: notifTitle,
                                      typeLabel: t("dashboard.adminEligibility.labels.notification"),
                                    });
                                  }}
                                >
                                  <Icon name="archive" className="dashboard-icon--18" />
                                  <span>{t("dashboard.adminEligibility.actions.archive")}</span>
                                </button>
                              </div>
                            ) : null}
                          </div>

                          {(notif.posts || []).length > 0 ? (
                            <div className="ad-children">
                              {notif.posts.map((post) => {
                                const postTitle = pickBilingualField(
                                  post,
                                  "titleEn",
                                  "titleTa",
                                  lang,
                                  notSpecified,
                                );
                                const postArchived = Boolean(post.archivedAt || post.status === "ARCHIVED");
                                const flaggedRules = (post.eligibilityRules || []).filter(
                                  (r) => !r.archivedAt && r.status !== "ARCHIVED" && isRuleFlaggedForVerification(r),
                                );

                                return (
                                  <div key={post.id} className="ad-post-card">
                                    <div className="ad-card-head">
                                      <div className="ad-card-head__main">
                                        <div className="ad-card-head__meta">
                                          <span className="ad-pill ad-pill--neutral">
                                            {t("dashboard.adminEligibility.labels.post")}
                                          </span>
                                          <span className={getStatusPillClass(post.status)}>
                                            {t(`dashboard.adminEligibility.status.${post.status}`)}
                                          </span>
                                          {flaggedRules.length > 0 ? (
                                            <span className="ad-pill ad-pill--warning">
                                              <Icon name="warning" className="dashboard-icon--18" />
                                              <span>
                                                {t("dashboard.adminEligibility.verification.badge")}
                                              </span>
                                            </span>
                                          ) : null}
                                        </div>
                                        <h4 className="ad-card-head__title">{postTitle}</h4>
                                        <span className="ad-card-head__sub">{post.slug}</span>
                                      </div>

                                      {!postArchived ? (
                                        <div className="ad-btn-row">
                                          <button
                                            type="button"
                                            className="ad-btn ad-btn--ghost"
                                            disabled={isMutating}
                                            onClick={() => {
                                              setModalError(null);
                                              setFormDialog({ type: "post", mode: "edit", record: post });
                                            }}
                                          >
                                            <Icon name="edit" className="dashboard-icon--18" />
                                            <span>{t("dashboard.adminEligibility.actions.edit")}</span>
                                          </button>
                                          {post.status === "PUBLISHED" ? (
                                            <button
                                              type="button"
                                              className="ad-btn ad-btn--secondary"
                                              disabled={isMutating}
                                              onClick={() => void handleToggleParentStatus("post", post)}
                                            >
                                              <span>{t("dashboard.adminEligibility.actions.revertToDraft")}</span>
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              className="ad-btn ad-btn--primary"
                                              disabled={isMutating}
                                              onClick={() => {
                                                setModalError(null);
                                                setPublishDialog({ exam, notification: notif, post });
                                              }}
                                            >
                                              <Icon name="publish" className="dashboard-icon--18" />
                                              <span>{t("dashboard.adminEligibility.actions.reviewPublish")}</span>
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            className="ad-btn ad-btn--secondary"
                                            disabled={isMutating}
                                            onClick={() => {
                                              setModalError(null);
                                              setFormDialog({
                                                type: "rule",
                                                mode: "create",
                                                parentId: post.id,
                                                parentPost: post,
                                              });
                                            }}
                                          >
                                            <Icon name="add" className="dashboard-icon--18" />
                                            <span>{t("dashboard.adminEligibility.actions.addRule")}</span>
                                          </button>
                                          <button
                                            type="button"
                                            className="ad-btn ad-btn--danger"
                                            disabled={isMutating}
                                            onClick={() => {
                                              setModalError(null);
                                              setArchiveDialog({
                                                type: "post",
                                                id: post.id,
                                                label: postTitle,
                                                typeLabel: t("dashboard.adminEligibility.labels.post"),
                                              });
                                            }}
                                          >
                                            <Icon name="archive" className="dashboard-icon--18" />
                                            <span>{t("dashboard.adminEligibility.actions.archive")}</span>
                                          </button>
                                        </div>
                                      ) : null}
                                    </div>

                                    {(post.eligibilityRules || []).length > 0 ? (
                                      <div className="ad-rule-list">
                                        {post.eligibilityRules.map((rule, index) => {
                                          const ruleArchived = Boolean(rule.archivedAt || rule.status === "ARCHIVED");
                                          const flagged = !ruleArchived && isRuleFlaggedForVerification(rule);
                                          const ruleTitle = pickBilingualField(
                                            rule,
                                            "trackNameEn",
                                            "trackNameTa",
                                            lang,
                                            null,
                                          ) || `${t("dashboard.adminEligibility.labels.rule")} #${index + 1}`;
                                          const verificationNote = lang === "ta"
                                            ? rule.otherRuleChecks?.verificationNoteTa
                                              || rule.otherRuleChecks?.verificationNoteEn
                                            : rule.otherRuleChecks?.verificationNoteEn
                                              || rule.otherRuleChecks?.verificationNoteTa;

                                          return (
                                            <div
                                              key={rule.id}
                                              className={`ad-rule-row ${flagged ? "ad-rule-row--flagged" : ""}`}
                                            >
                                              <div className="ad-rule-row__info">
                                                <div className="ad-card-head__meta">
                                                  <strong>{ruleTitle}</strong>
                                                  <span className={getStatusPillClass(rule.status)}>
                                                    {t(`dashboard.adminEligibility.status.${rule.status}`)}
                                                  </span>
                                                  <span className="ad-pill ad-pill--neutral">
                                                    {rule.ageRuleStatus}
                                                  </span>
                                                  {flagged ? (
                                                    <span className="ad-pill ad-pill--warning">
                                                      {t("dashboard.adminEligibility.verification.badge")}
                                                    </span>
                                                  ) : null}
                                                </div>
                                                <span className="ad-card-head__sub">
                                                  {pickBilingualField(rule, "ageLimitEn", "ageLimitTa", lang, notSpecified)}
                                                  {" • "}
                                                  {(rule.requiredEducationLevels || []).join(", ") || notSpecified}
                                                </span>
                                                {flagged ? (
                                                  <p className="ad-rule-row__note">
                                                    {verificationNote || t("dashboard.adminEligibility.verification.defaultFlagNote")}
                                                  </p>
                                                ) : null}
                                              </div>

                                              {!ruleArchived ? (
                                                <div className="ad-btn-row">
                                                  {flagged ? (
                                                    <button
                                                      type="button"
                                                      className="ad-btn ad-btn--secondary"
                                                      disabled={isMutating}
                                                      onClick={() =>
                                                        void runMutation(
                                                          () =>
                                                            updateAdminRule(
                                                              rule.id,
                                                              buildConfirmVerificationPayload(rule),
                                                            ),
                                                          {
                                                            successKey: "dashboard.adminEligibility.feedback.verificationConfirmed",
                                                            closeModal: false,
                                                          },
                                                        )
                                                      }
                                                    >
                                                      <Icon name="verified" className="dashboard-icon--18" />
                                                      <span>{t("dashboard.adminEligibility.verification.confirmClearButton")}</span>
                                                    </button>
                                                  ) : null}
                                                  <button
                                                    type="button"
                                                    className="ad-btn ad-btn--ghost"
                                                    disabled={isMutating}
                                                    onClick={() => openEditRule(exam, notif, post, rule)}
                                                  >
                                                    <Icon name="edit" className="dashboard-icon--18" />
                                                    <span>{t("dashboard.adminEligibility.actions.edit")}</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="ad-btn ad-btn--danger"
                                                    disabled={isMutating}
                                                    onClick={() => {
                                                      setModalError(null);
                                                      setArchiveDialog({
                                                        type: "rule",
                                                        id: rule.id,
                                                        label: ruleTitle,
                                                        typeLabel: t("dashboard.adminEligibility.labels.rule"),
                                                      });
                                                    }}
                                                  >
                                                    <Icon name="archive" className="dashboard-icon--18" />
                                                    <span>{t("dashboard.adminEligibility.actions.archive")}</span>
                                                  </button>
                                                </div>
                                              ) : null}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </section>
      )}

      {formDialog?.type === "exam" ? (
        <ExamFormModal
          key={modalKey}
          isOpen
          mode={formDialog.mode}
          initialRecord={formDialog.record}
          isBusy={isMutating}
          errorMessage={modalError}
          onClose={() => setFormDialog(null)}
          onSubmit={(payload) =>
            void runMutation(
              () =>
                formDialog.mode === "edit"
                  ? updateAdminExam(formDialog.record.id, payload)
                  : createAdminExam(payload),
              { successKey: "dashboard.adminEligibility.feedback.saved" },
            )
          }
        />
      ) : null}

      {formDialog?.type === "notification" ? (
        <NotificationFormModal
          key={modalKey}
          isOpen
          mode={formDialog.mode}
          examId={formDialog.parentId}
          initialRecord={formDialog.record}
          isBusy={isMutating}
          errorMessage={modalError}
          onClose={() => setFormDialog(null)}
          onSubmit={(payload) =>
            void runMutation(
              () =>
                formDialog.mode === "edit"
                  ? updateAdminNotification(formDialog.record.id, payload)
                  : createAdminNotification(payload),
              { successKey: "dashboard.adminEligibility.feedback.saved" },
            )
          }
        />
      ) : null}

      {formDialog?.type === "post" ? (
        <PostFormModal
          key={modalKey}
          isOpen
          mode={formDialog.mode}
          notificationId={formDialog.parentId}
          initialRecord={formDialog.record}
          isBusy={isMutating}
          errorMessage={modalError}
          onClose={() => setFormDialog(null)}
          onSubmit={(payload) =>
            void runMutation(
              () =>
                formDialog.mode === "edit"
                  ? updateAdminPost(formDialog.record.id, payload)
                  : createAdminPost(payload),
              { successKey: "dashboard.adminEligibility.feedback.saved" },
            )
          }
        />
      ) : null}

      {formDialog?.type === "rule" ? (
        <RuleFormModal
          key={modalKey}
          isOpen
          mode={formDialog.mode}
          parentPost={formDialog.parentPost}
          initialRecord={formDialog.record}
          isBusy={isMutating}
          errorMessage={modalError}
          onClose={() => setFormDialog(null)}
          onSubmit={(payload) =>
            void runMutation(
              () =>
                formDialog.mode === "edit"
                  ? updateAdminRule(formDialog.record.id, payload)
                  : createAdminRule(formDialog.parentId, payload),
              { successKey: "dashboard.adminEligibility.feedback.saved" },
            )
          }
        />
      ) : null}

      <PublishReviewModal
        isOpen={Boolean(publishDialog)}
        exam={publishDialog?.exam}
        notification={publishDialog?.notification}
        post={publishDialog?.post}
        isBusy={isMutating}
        errorMessage={modalError}
        onClose={() => setPublishDialog(null)}
        onEditRule={openEditRule}
        onConfirmVerification={async (rule) => {
          const nextExams = await runMutation(
            () => updateAdminRule(rule.id, buildConfirmVerificationPayload(rule)),
            {
              successKey: "dashboard.adminEligibility.feedback.verificationConfirmed",
              closeModal: false,
            },
          );
          if (!nextExams || !publishDialog) return;
          const nextExam = nextExams.find((e) => e.id === publishDialog.exam.id);
          const nextNotif = nextExam?.notifications?.find(
            (n) => n.id === publishDialog.notification.id,
          );
          const nextPost = nextNotif?.posts?.find((p) => p.id === publishDialog.post.id);
          if (nextExam && nextNotif && nextPost) {
            setPublishDialog({ exam: nextExam, notification: nextNotif, post: nextPost });
          }
        }}
        onConfirmPublish={(post) =>
          void runMutation(
            () => setAdminPostStatus(post.id, "PUBLISHED"),
            { successKey: "dashboard.adminEligibility.feedback.published" },
          )
        }
      />

      <ArchiveConfirmModal
        isOpen={Boolean(archiveDialog)}
        targetLabel={archiveDialog?.label}
        targetType={archiveDialog?.typeLabel}
        isBusy={isMutating}
        errorMessage={modalError}
        onClose={() => setArchiveDialog(null)}
        onConfirm={() => {
          if (!archiveDialog) return;
          void runMutation(
            () => {
              if (archiveDialog.type === "exam") return archiveAdminExam(archiveDialog.id);
              if (archiveDialog.type === "notification") return archiveAdminNotification(archiveDialog.id);
              if (archiveDialog.type === "post") return archiveAdminPost(archiveDialog.id);
              return archiveAdminRule(archiveDialog.id);
            },
            { successKey: "dashboard.adminEligibility.feedback.archived" },
          );
        }}
      />
    </div>
  );
}
