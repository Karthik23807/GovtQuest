import { Target, Eye } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import secretariatImage from "../assets/backgrounds/Tamil Nadu Secretariat at Sunset.webp";
import "../styles/about.css";

export default function About() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  return (
    <section id="about" className="about">
      <div className="about__container">
        <div className="about__intro">
          
          {/* ✅ 3. Translated Title */}
          <h2 className="about__title">
            {t("about.title")}
          </h2>
          
          {/* ✅ 4. Translated Description */}
          <p className="about__description">
            {t("about.description")}
          </p>
        </div>

        <div className="about__content">
          {/* If your image is missing, this gives a dark placeholder instead of a broken icon */}
          <img
            src={secretariatImage}
            alt={t("about.imageAlt")}
            loading="lazy"
            className="about__image"
          />

          <div className="about__cards">
            <article className="about__card">
              <span className="about__icon about__icon--mission">
                <Target size={24} />
              </span>
              {/* ✅ 5. Translated Mission */}
              <h3 className="about__card-title">
                {t("about.missionTitle")}
              </h3>
              <p className="about__card-description">
                {t("about.missionDesc")}
              </p>
            </article>

            <article className="about__card">
              <span className="about__icon about__icon--vision">
                <Eye size={24} />
              </span>
              {/* ✅ 6. Translated Vision */}
              <h3 className="about__card-title">
                {t("about.visionTitle")}
              </h3>
              <p className="about__card-description">
                {t("about.visionDesc")}
              </p>
            </article>

            {/* ✅ 7. Translated Button */}
            <a
              href="#what-we-do"
              className="about__link"
            >
              {t("about.learnMoreBtn")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
