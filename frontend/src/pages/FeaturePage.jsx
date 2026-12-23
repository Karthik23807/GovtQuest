import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { features } from "../data/features";
import "../styles/feature-page.css";

export default function FeaturePage({ featureId }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const feature = features.find((f) => f.slug === featureId || f.id === featureId);
  const Icon = feature?.icon;
  const title = feature ? t(feature.titleKey || feature.title) : "";
  const description = feature ? t(feature.descKey || feature.description) : "";

  useEffect(() => {
    document.title = title ? `${title} | GovtQuest` : "GovtQuest";
  }, [title]);

  if (!feature) {
    return (
      <main className="feature-page">
        <div className="feature-page__container">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="feature-page__back"
          >
            {t("featurePage.backToHome")}
          </button>
          <section
            className="feature-page__card feature-page__card--missing"
            aria-live="polite"
          >
            <h1 className="feature-page__title">
              {t("featurePage.notFoundTitle")}
            </h1>
            <p className="feature-page__description">
              {t("featurePage.notFoundDesc")}
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="feature-page">
      <div className="feature-page__container">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="feature-page__back"
        >
          {t("featurePage.backToHome")}
        </button>
        <div className="feature-page__card">
          {Icon && (
            <span
              className="feature-page__icon"
              aria-hidden="true"
            >
              <Icon size={26} />
            </span>
          )}
          <h1 className="feature-page__title feature-page__title--with-icon">{title}</h1>
          <p className="feature-page__description">{description}</p>
          <p className="feature-page__notice">
            {t("featurePage.comingSoonNotice")}
          </p>
        </div>
      </div>
    </main>
  );
}
