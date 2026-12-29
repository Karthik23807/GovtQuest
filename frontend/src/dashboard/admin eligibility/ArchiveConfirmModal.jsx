import { useTranslation } from "react-i18next";
import Icon from "../Icon";
import AdminModalFrame from "./AdminModalFrame";

export default function ArchiveConfirmModal({
  isOpen,
  targetLabel,
  targetType,
  isBusy,
  errorMessage,
  onConfirm,
  onClose,
}) {
  const { t } = useTranslation();
  if (!isOpen) return null;

  const footer = (
    <>
      <button type="button" className="ad-btn ad-btn--ghost" onClick={onClose} disabled={isBusy}>
        {t("dashboard.adminEligibility.actions.cancel")}
      </button>
      <button type="button" className="ad-btn ad-btn--danger" onClick={onConfirm} disabled={isBusy}>
        <Icon name="archive" className="dashboard-icon--18" />
        <span>
          {isBusy
            ? t("dashboard.adminEligibility.actions.archiving")
            : t("dashboard.adminEligibility.archiveDialog.confirmButton")}
        </span>
      </button>
    </>
  );

  return (
    <AdminModalFrame
      isOpen={isOpen}
      onClose={onClose}
      titleId="ad-archive-confirm-title"
      title={t("dashboard.adminEligibility.archiveDialog.title")}
      subtitle={targetType}
      footer={footer}
    >
      {errorMessage ? (
        <div className="ad-alert ad-alert--error" role="alert">
          <Icon name="error" className="dashboard-icon--18" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="ad-alert ad-alert--warning">
        <Icon name="archive" className="dashboard-icon--18" />
        <div className="ad-alert__copy">
          <strong>{targetLabel}</strong>
          <p>{t("dashboard.adminEligibility.archiveDialog.description")}</p>
        </div>
      </div>
    </AdminModalFrame>
  );
}
