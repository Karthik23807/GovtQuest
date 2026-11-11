// WhatWeDo.jsx
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import { features } from "../data/features";
import FeatureCard from "./FeatureCard";

export default function WhatWeDo() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  return (
    <section id="what-we-do" className="bg-bg py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          
          {/* ✅ 3. Translated Title */}
          <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {t("features.title")}
          </h2>
          
          {/* ✅ 4. Translated Subtitle */}
          <p className="mt-4 text-ink/70">
            {t("features.subtitle")}
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <FeatureCard key={f.id} feature={f} />
          ))}
        </div>
      </div>
    </section>
  );
}