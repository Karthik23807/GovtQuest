// WhatWeDo.jsx
import { useTranslation } from "react-i18next";
import { features } from "../data/features";
import FeatureCard from "./FeatureCard";
import "../styles/what-we-do.css";

export default function WhatWeDo() {
  const { t } = useTranslation();

  return (
    <section id="what-we-do" className="what-we-do">
      <div className="what-we-do__container">
        <div className="what-we-do__intro">
          
          {/* ✅ 3. Translated Title */}
          <h2 className="what-we-do__title">
            {t("features.title")}
          </h2>
          
          {/* ✅ 4. Translated Subtitle */}
          <p className="what-we-do__subtitle">
            {t("features.subtitle")}
          </p>
        </div>

        <div className="what-we-do__grid">
          {features.map((f) => (
            <FeatureCard key={f.id} feature={f} />
          ))}
        </div>
      </div>
    </section>
  );
}
