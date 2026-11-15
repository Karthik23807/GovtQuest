import { ArrowUpRight, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

export default function PasswordResetLayout({ children, sectionLabel = "ACCOUNT RECOVERY" }) {
  return (
    <main className="auth-page auth-page--standalone">
      <div className="auth-stage auth-stage--reset">
        <section className="auth-brand-panel" aria-label="GovtQuest account recovery">
          <div className="auth-brand-copy">
            <div className="auth-eyebrow">
              <span className="auth-eyebrow-mark"><GraduationCap size={16} /></span>
              <span>{sectionLabel}</span>
            </div>
            <h1>Your next chapter <span>is within reach.</span></h1>
            <p className="auth-brand-description">
              Keep your GovtQuest account secure and get back to preparing for the opportunities ahead.
            </p>
          </div>

          <div className="auth-study-card auth-reset-assurance">
            <div className="auth-study-card-top">
              <span className="auth-study-label"><ShieldCheck size={16} /> A secure way back</span>
              <Sparkles size={16} className="auth-study-spark" />
            </div>
            <h2>Your account, protected at every step.</h2>
            <p>We verify your email before a password can be changed.</p>
            <div className="auth-reset-assurance-link">Continue securely <ArrowUpRight size={15} /></div>
          </div>

          <p className="auth-brand-footnote">A more confident way to prepare for what comes next.</p>
        </section>

        <section className="auth-form-panel" aria-label="Password recovery form">
          <div className="auth-form-stack">
            <div className="auth-form auth-form--reset">{children}</div>
          </div>
          <div className="auth-form-note"><span /> Your progress deserves a place to grow</div>
        </section>
      </div>
    </main>
  );
}
