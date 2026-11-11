import { Search, ShieldCheck, BellRing } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported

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
    <section id="how-it-works" className="bg-gradient-to-b from-bg to-lightblue py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        
        {/* ✅ 4. Translated Main Heading */}
        <h2 className="text-center font-display text-3xl font-extrabold text-ink sm:text-4xl">
          {t("steps.title")}
        </h2>

        <div className="relative mt-16">
          {/* Horizontal connector (desktop) */}
          <div className="absolute left-0 right-0 top-8 hidden h-0.5 bg-royal/20 md:block" aria-hidden="true" />

          <ol className="grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.titleKey} className="relative flex flex-col items-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-royal text-white shadow-lg ring-8 ring-bg">
                  <s.icon size={26} />
                </span>
                
                {/* ✅ 5. Translated "Step" */}
                <span className="mt-3 text-sm font-bold text-gold">
                  {t("steps.step")} {i + 1}
                </span>
                
                {/* ✅ 6. Translated Title */}
                <h3 className="mt-1 font-display text-lg font-bold text-ink">
                  {t(s.titleKey)}
                </h3>
                
                {/* ✅ 7. Translated Description */}
                <p className="mt-2 max-w-xs text-sm text-ink/70">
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