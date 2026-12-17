import { GraduationCap } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import LanguageSwitcher from "./LanguageSwitcher";
import heroImage from "../assets/backgrounds/hero.webp";
import "../styles/auth-shared.css";
import "../styles/auth-experience.css";

export default function AuthExperience() {
  const { t } = useTranslation();
  const location = useLocation();
  const isSignup = location.pathname === "/signup";

  useEffect(() => {
    document.title = isSignup ? t("auth.signupPageTitle") : t("auth.loginPageTitle");
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(isSignup ? "signup-name" : "login-email")?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isSignup, t]);

  return (
    <main className="auth-page auth-prototype">
      <div
        className="auth-prototype-backdrop"
        style={{ backgroundImage: `linear-gradient(90deg, rgba(5, 12, 21, .76), rgba(5, 12, 21, .3) 56%, rgba(5, 12, 21, .5)), url("${heroImage}")` }}
        aria-hidden="true"
      />
      <div className={`auth-prototype-shell${isSignup ? " auth-prototype-shell--signup" : ""}`}>
        <section
          className="auth-prototype-card"
          aria-label={isSignup ? t("auth.signupCardAriaLabel") : t("auth.loginCardAriaLabel")}
        >
          <div className="auth-prototype-card__header">
            <Link to="/" className="auth-prototype-brand auth-prototype-brand--header" aria-label={t("auth.brandHomeAriaLabel")}>
              <span className="auth-prototype-brand-mark"><GraduationCap size={17} /></span>
              <span>GovtQuest</span>
            </Link>
            <LanguageSwitcher />
          </div>

          <div className="auth-form-stack">
            <Login isActive={!isSignup} />
            <Signup isActive={isSignup} />
          </div>
        </section>

        <section className="auth-prototype-copy" aria-label={t("auth.welcomePanelAriaLabel")}>
          <span className="auth-prototype-kicker">{t("hero.tagline")}</span>
          <h1>{isSignup ? t("auth.signupHeroHeadline") : t("auth.loginHeroHeadline")}</h1>
          <p>{t("auth.heroSubcopy")}</p>
        </section>
      </div>
    </main>
  );
}
