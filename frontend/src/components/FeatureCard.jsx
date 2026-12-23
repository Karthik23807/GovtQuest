// FeatureCard.jsx
import { useTranslation } from "react-i18next";
import "../styles/feature-card.css";

export default function FeatureCard({ feature }) {
  const { t } = useTranslation();
  const Icon = feature.icon;

  return (
    <div className="feature-card">
      {/* Assuming your feature object has an icon */}
      {Icon && (
        <span className="feature-card__icon">
          <Icon size={24} />
        </span>
      )}

      <h3 className="feature-card__title">
        {/* ✅ Translating the title using the key from your data file */}
        {t(feature.titleKey || feature.title)}
      </h3>
      
      <p className="feature-card__description">
        {/* ✅ Translating the description using the key from your data file */}
        {t(feature.descKey || feature.description)}
      </p>
    </div>
  );
}
