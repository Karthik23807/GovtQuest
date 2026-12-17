import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import heroImage from "../assets/backgrounds/hero.webp";
import "../styles/hero.css";

export default function Hero() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  // ✅ 3. Use translation keys for the rotating words instead of hardcoded text
  const words = [
    t("hero.rotatingWord1"), 
    t("hero.rotatingWord2"), 
    t("hero.rotatingWord3")
  ];
  
  const [currentIndex, setCurrentIndex] = useState(0);

  // Rotate the words every 2.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % words.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [words.length]);

  return (
    <section
      id="home"
      className="hero"
    >
      {/* Background image */}
      <div
        className="hero__background"
        style={{ backgroundImage: `url("${heroImage}")` }}
        aria-hidden="true"
      />
      <div className="hero__overlay" aria-hidden="true" />

      {/* Floating particles */}
      <div aria-hidden="true" className="hero__particles">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className="hero__particle particle"
            style={{
              top: `${(i * 37) % 90}%`,
              left: `${(i * 53) % 95}%`,
              animationDelay: `${i * 0.4}s`,
            }}
          />
        ))}
      </div>

      <div className="hero__container">
        <div className="hero__content">
          <span className="hero__tagline">
            {t("hero.tagline")} {/* ✅ 4. Translated Tagline */}
          </span>

          <h1 className="hero__title">
            <span className="hero__title-line">{t("hero.titlePart1")}</span> {/* ✅ 5. Translated "Your" */}
            
            {/* The animated word container */}
            <span className="hero__word-window">
              <span 
                key={currentIndex} 
                className="hero__word animate-slide-up"
              >
                {words[currentIndex]} {/* ✅ This now pulls from the translated array */}
              </span>
            </span>
          </h1>

          {/* ✅ 6. Translated Description */}
          <p className="hero__description">
            {t("hero.description")}
          </p>

          <div className="hero__actions">
            <Link
              to="/exams"
              className="hero__button hero__button--primary"
            >
              {t("hero.exploreExamsBtn")} {/* ✅ 7. Translated Button */}
            </Link>
            <Link
              to="/signup"
              className="hero__button hero__button--secondary"
            >
              {t("hero.getStartedBtn")} {/* ✅ 8. Translated Button */}
            </Link>
          </div>

          {/* ✅ 9. Translated Stats */}
          <dl className="hero__stats">
            <div className="hero__stat">
              <dt className="hero__stat-number">{t("hero.stat1Number")}</dt>
              <dd className="hero__stat-label">{t("hero.stat1Label")}</dd>
            </div>
            <div className="hero__stat">
              <dt className="hero__stat-number">{t("hero.stat2Number")}</dt>
              <dd className="hero__stat-label">{t("hero.stat2Label")}</dd>
            </div>
            <div className="hero__stat">
              <dt className="hero__stat-number">{t("hero.stat3Number")}</dt>
              <dd className="hero__stat-label">{t("hero.stat3Label")}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
