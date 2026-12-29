import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import Icon from "../Icon";

export default function AdminModalFrame({
  isOpen,
  title,
  subtitle,
  onClose,
  titleId,
  wide = false,
  footer = null,
  children,
}) {
  const { t } = useTranslation();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`ad-modal ${wide ? "ad-modal--wide" : ""}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="ad-modal__inner">
        <div className="ad-modal__header">
          <div className="ad-modal__heading">
            {subtitle ? <span className="ad-modal__eyebrow">{subtitle}</span> : null}
            <h2 id={titleId} className="ad-modal__title">{title}</h2>
          </div>
          <button
            type="button"
            className="ad-modal__close"
            onClick={onClose}
            aria-label={t("dashboard.adminEligibility.actions.close")}
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="ad-modal__body">{children}</div>

        {footer ? <div className="ad-modal__footer">{footer}</div> : null}
      </div>
    </dialog>
  );
}
