import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Compass, Home, LayoutDashboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import "../styles/not-found.css";

export default function NotFound({ embedded = false }) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = t("notFound.pageTitle");
  }, [t]);

  const Wrapper = embedded ? "div" : "main";
  const wrapperClass = embedded
    ? "not-found not-found--embedded"
    : "not-found not-found--page";
  const targetPath = isAuthenticated ? "/dashboard" : "/";
  const actionLabel = isAuthenticated
    ? t("notFound.toDashboard")
    : t("notFound.toHome");
  const actionClass = isAuthenticated
    ? "not-found__action not-found__action--dashboard"
    : "not-found__action not-found__action--home";
  const ActionIcon = isAuthenticated ? LayoutDashboard : Home;

  return (
    <Wrapper className={wrapperClass}>
      {!embedded && (
        <>
          <div
            className="not-found__background"
            aria-hidden="true"
          />
          <div
            className="not-found__glow not-found__glow--top"
            aria-hidden="true"
          />
          <div
            className="not-found__glow not-found__glow--bottom"
            aria-hidden="true"
          />
        </>
      )}

      <section
        className="not-found__card"
        aria-labelledby="not-found-heading"
      >
        <div className="not-found__icon">
          <Compass size={28} aria-hidden="true" />
        </div>

        <p className="not-found__eyebrow">
          {t("notFound.eyebrow")}
        </p>

        <h1
          id="not-found-heading"
          className="not-found__title"
        >
          {t("notFound.title")}
        </h1>

        <p className="not-found__description">
          {t("notFound.message")}
        </p>

        <div className="not-found__actions">
          <Link
            to={targetPath}
            className={actionClass}
          >
            <ActionIcon size={16} aria-hidden="true" />
            {actionLabel}
          </Link>
        </div>
      </section>
    </Wrapper>
  );
}
