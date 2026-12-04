import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home, LayoutDashboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

export default function NotFound({ embedded = false }) {
  const { t } = useTranslation();
  const { isAuthenticated, isSessionLoading } = useAuth();

  useEffect(() => {
    document.title = t("notFound.pageTitle");
  }, [t]);

  const wrapperClass = embedded
    ? "flex min-h-[60vh] items-center justify-center py-8"
    : "relative flex min-h-[calc(100vh-8rem)] items-center justify-center overflow-hidden bg-bg px-4 pb-16 pt-28 sm:px-8";

  return (
    <main className={wrapperClass}>
      {!embedded && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky/15 via-bg to-bg"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-sky/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-gold/10 blur-3xl"
            aria-hidden="true"
          />
        </>
      )}

      <section
        className="relative z-10 w-full max-w-xl rounded-3xl border border-border bg-surface-container-low p-8 text-center shadow-2xl sm:p-10"
        aria-labelledby="not-found-heading"
      >
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/25">
          <Compass size={28} aria-hidden="true" />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
          {t("notFound.eyebrow")}
        </p>

        <h1
          id="not-found-heading"
          className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl"
        >
          {t("notFound.title")}
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted sm:text-base">
          {t("notFound.description")}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sky px-6 py-3 text-sm font-bold text-bg shadow-lg shadow-sky/20 transition hover:bg-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky"
          >
            <Home size={16} aria-hidden="true" />
            {t("notFound.homeBtn")}
          </Link>

          {!isSessionLoading && isAuthenticated && (
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-6 py-3 text-sm font-bold text-gold transition hover:bg-gold/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              {t("notFound.dashboardBtn")}
            </Link>
          )}

          {!isSessionLoading && !isAuthenticated && (
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition hover:border-sky/50 hover:text-sky focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky"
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
