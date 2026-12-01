import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import heroImage from "../assets/backgrounds/hero.png";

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
      className="relative flex min-h-screen items-center overflow-hidden bg-navy text-white"
    >
      {/* 🟢 CSS FOR THE VERTICAL SLIDE */}
      <style>{`
        @keyframes slideUpFade {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slideUpFade 0.5s ease-out forwards;
        }
      `}</style>

      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${heroImage}")` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/30" aria-hidden="true" />

      {/* Floating particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className="particle absolute h-1.5 w-1.5 rounded-full bg-gold/70"
            style={{
              top: `${(i * 37) % 90}%`,
              left: `${(i * 53) % 95}%`,
              animationDelay: `${i * 0.4}s`,
            }}
          />
        ))}
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-32 pb-20 md:px-8">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-semibold tracking-widest text-gold">
            {t("hero.tagline")} {/* ✅ 4. Translated Tagline */}
          </span>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl flex flex-col">
            <span className="block">{t("hero.titlePart1")}</span> {/* ✅ 5. Translated "Your" */}
            
            {/* The animated word container */}
            <span className="block relative h-[1.2em] overflow-hidden">
              <span 
                key={currentIndex} 
                className="absolute inset-0 animate-slide-up text-gold"
              >
                {words[currentIndex]} {/* ✅ This now pulls from the translated array */}
              </span>
            </span>
          </h1>

          {/* ✅ 6. Translated Description */}
          <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
            {t("hero.description")}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/exams"
              className="rounded-full bg-gold px-7 py-3 font-bold text-navy shadow-lg transition hover:-translate-y-0.5 hover:bg-yellow-300"
            >
              {t("hero.exploreExamsBtn")} {/* ✅ 7. Translated Button */}
            </Link>
            <Link
              to="/signup"
              className="rounded-full border border-white/30 px-7 py-3 font-semibold text-white transition hover:bg-white/10"
            >
              {t("hero.getStartedBtn")} {/* ✅ 8. Translated Button */}
            </Link>
          </div>

          {/* ✅ 9. Translated Stats */}
          <dl className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <dt className="text-2xl font-extrabold text-gold">{t("hero.stat1Number")}</dt>
              <dd className="text-sm text-white/70">{t("hero.stat1Label")}</dd>
            </div>
            <div>
              <dt className="text-2xl font-extrabold text-gold">{t("hero.stat2Number")}</dt>
              <dd className="text-sm text-white/70">{t("hero.stat2Label")}</dd>
            </div>
            <div>
              <dt className="text-2xl font-extrabold text-gold">{t("hero.stat3Number")}</dt>
              <dd className="text-sm text-white/70">{t("hero.stat3Label")}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}