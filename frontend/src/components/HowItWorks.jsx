import { Search, ShieldCheck, BellRing } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import "../styles/how-it-works.css";

export default function HowItWorks() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  // ✅ 3. Changed hardcoded text to translation keys
  const steps = [
    { 
      icon: Search, 
      titleKey: "steps.step1Title", 
      textKey: "steps.step1Desc" 
    },
    { 
      icon: ShieldCheck, 
      titleKey: "steps.step2Title", 
      textKey: "steps.step2Desc" 
    },
    { 
      icon: BellRing, 
      titleKey: "steps.step3Title", 
      textKey: "steps.step3Desc" 
    },
  ];

  return (
    <section id="how-it-works" className="how-it-works">
      <div className="how-it-works__container">
        
        {/* ✅ 4. Translated Main Heading */}
        <h2 className="how-it-works__title">
          {t("steps.title")}
        </h2>

        <div className="how-it-works__steps-wrapper">
          {/* Horizontal connector (desktop) */}
          <div className="how-it-works__connector" aria-hidden="true" />

          <ol className="how-it-works__steps">
            {steps.map((s, i) => (
              <li key={s.titleKey} className="how-it-works__step">
                <span className="how-it-works__icon">
                  <s.icon size={26} />
                </span>
                
                {/* ✅ 5. Translated "Step" */}
                <span className="how-it-works__step-number">
                  {t("steps.step")} {i + 1}
                </span>
                
                {/* ✅ 6. Translated Title */}
                <h3 className="how-it-works__step-title">
                  {t(s.titleKey)}
                </h3>
                
                {/* ✅ 7. Translated Description */}
                <p className="how-it-works__step-description">
                  {t(s.textKey)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
