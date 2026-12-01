// src/pages/FeaturePage.jsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { features } from "../data/features";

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
      <main className="min-h-screen bg-bg px-4 pb-20 pt-32 md:px-8">
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-sm font-semibold text-royal hover:underline"
          >
            ← Back to Home
          </button>
          <section
            className="mt-6 rounded-3xl bg-surface-container-low p-8 shadow-sm ring-1 ring-border"
            aria-live="polite"
          >
            <h1 className="font-display text-3xl font-extrabold text-ink">
              Module not found
            </h1>
            <p className="mt-3 text-muted">
              The requested feature section is unavailable right now.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-bg px-4 pb-20 pt-32 md:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="text-sm font-semibold text-royal hover:underline"
        >
          ← Back to Home
        </button>
        <div className="mt-6 rounded-3xl bg-surface-container-low p-8 shadow-sm ring-1 ring-border">
          {Icon && (
            <span
              className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-royal to-electric text-navy"
              aria-hidden="true"
            >
              <Icon size={26} />
            </span>
          )}
          <h1 className="mt-5 font-display text-3xl font-extrabold text-ink">{title}</h1>
          <p className="mt-3 text-muted">{description}</p>
          <p className="mt-6 rounded-2xl bg-lightblue p-4 text-sm text-muted ring-1 ring-border">
            This is a protected area. Content for this module will be added in the next phase.
          </p>
        </div>
      </div>
    </main>
  );
}