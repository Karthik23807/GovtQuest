import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home, LayoutDashboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import "../styles/not-found.css";

export default function NotFound({ embedded = false }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();

  useEffect(() => {
    document.title = t("notFound.pageTitle");
  }, [t]);

  const wrapperClass = embedded
    ? "not-found not-found--embedded"
    : "not-found not-found--page";

  return (
    <main className={wrapperClass}>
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
          {t("notFound.description")}
        </p>

        <div className="not-found__actions">
          <Link
            to="/"
            className="not-found__action not-found__action--home"
          >
            <Home size={16} aria-hidden="true" />
            {t("notFound.homeBtn")}
          </Link>

          {!isSessionLoading && isAuthenticated && (
            <Link
              to="/dashboard"
              className="not-found__action not-found__action--dashboard"
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              {t("notFound.dashboardBtn")}
            </Link>
          )}

          {!isSessionLoading && !isAuthenticated && (
            <Link
              to="/login"
              className="not-found__action not-found__action--login"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {t("notFound.loginBtn")}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
