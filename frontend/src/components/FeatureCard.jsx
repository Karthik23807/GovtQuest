// FeatureCard.jsx
import { useTranslation } from "react-i18next";

export default function FeatureCard({ feature }) {
  const { t } = useTranslation();
  const Icon = feature.icon;

  return (
    <div className="rounded-3xl bg-surface p-8 shadow-sm ring-1 ring-border hover:-translate-y-1 transition duration-300">
      {/* Assuming your feature object has an icon */}
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/10 text-sky">
          <Icon size={24} />
        </span>
      )}

      <h3 className="mt-4 font-display text-xl font-bold text-ink">
        {/* ✅ Translating the title using the key from your data file */}
        {t(feature.titleKey || feature.title)}
      </h3>
      
      <p className="mt-2 text-muted">
        {/* ✅ Translating the description using the key from your data file */}
        {t(feature.descKey || feature.description)}
      </p>

      <a href="#" className="mt-4 inline-block text-sm font-semibold text-sky hover:text-electric">
        {t("features.exploreBtn")} →
      </a>
    </div>
  );
}