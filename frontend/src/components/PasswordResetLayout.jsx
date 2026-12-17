import { ArrowUpRight, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import "../styles/auth-shared.css";
import "../styles/password-reset-layout.css";

export default function PasswordResetLayout({ children, sectionLabelKey = "passwordReset.layout.defaultSectionLabel" }) {
  const { t } = useTranslation();

  return (
    <main className="auth-page auth-page--standalone">
      <div className="auth-stage auth-stage--reset">
        <section className="auth-brand-panel" aria-label={t("passwordReset.layout.brandPanelAriaLabel")}>
          <div className="auth-brand-copy">
            <div className="password-reset-layout__brand-header">
              <div className="auth-eyebrow">
                <span className="auth-eyebrow-mark"><GraduationCap size={16} /></span>
                <span>{t(sectionLabelKey)}</span>
              </div>
              <LanguageSwitcher />
            </div>
            <h1>{t("passwordReset.layout.headlineLead")} <span>{t("passwordReset.layout.headlineAccent")}</span></h1>
            <p className="auth-brand-description">
              {t("passwordReset.layout.description")}
            </p>
          </div>

          <div className="auth-study-card auth-reset-assurance">
            <div className="auth-study-card-top">
              <span className="auth-study-label"><ShieldCheck size={16} /> {t("passwordReset.layout.assuranceLabel")}</span>
              <Sparkles size={16} className="auth-study-spark" />
            </div>
            <h2>{t("passwordReset.layout.assuranceTitle")}</h2>
            <p>{t("passwordReset.layout.assuranceDesc")}</p>
            <div className="auth-reset-assurance-link">{t("passwordReset.layout.assuranceLink")} <ArrowUpRight size={15} /></div>
          </div>

          <p className="auth-brand-footnote">{t("passwordReset.layout.footnote")}</p>
        </section>

        <section className="auth-form-panel" aria-label={t("passwordReset.layout.formPanelAriaLabel")}>
          <div className="auth-form-stack">
            <div className="auth-form auth-form--reset">{children}</div>
          </div>
          <div className="auth-form-note"><span /> {t("passwordReset.layout.bottomNote")}</div>
        </section>
      </div>
    </main>
  );
}
