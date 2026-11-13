import {
  BookOpenCheck,
  CalendarDays,
  Check,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Login from "../pages/Login";
import Signup from "../pages/Signup";

const studySteps = [
  { label: "Review your syllabus", complete: true },
  { label: "Build a daily study rhythm", complete: true },
  { label: "Practice with exam focused sets", complete: false },
];

export default function AuthExperience() {
  const location = useLocation();
  const isSignup = location.pathname === "/signup";

  useEffect(() => {
    document.title = isSignup ? "Create an account | GovtQuest" : "Sign in | GovtQuest";
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(isSignup ? "signup-name" : "login-email")?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isSignup]);

  return (
    <main className="auth-page">
      <div className={`auth-stage${isSignup ? " auth-stage--signup" : ""}`}>
        <section className="auth-brand-panel" aria-label="About GovtQuest">
          <div className="auth-brand-copy">
            <div className="auth-eyebrow">
              <span className="auth-eyebrow-mark"><GraduationCap size={16} /></span>
              <span>YOUR NEXT CHAPTER STARTS HERE</span>
            </div>
            <h1>Make your preparation <span>count.</span></h1>
            <p className="auth-brand-description">
              Find the right opportunity, build a steady study routine, and move closer to a career in public service.
            </p>
          </div>

          <div className="auth-study-card" aria-hidden="true">
            <div className="auth-study-card-top">
              <span className="auth-study-label"><BookOpenCheck size={16} /> Your study plan</span>
              <span className="auth-study-period">A CLEARER ROUTE</span>
            </div>
            <h2>One focused step at a time.</h2>
            <div className="auth-study-rule"><span /></div>
            <ul>
              {studySteps.map((step) => (
                <li key={step.label}>
                  <span className={`auth-study-check${step.complete ? " is-complete" : ""}`}>
                    {step.complete && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span>{step.label}</span>
                  {step.complete && <span className="auth-study-done">READY</span>}
                </li>
              ))}
            </ul>
            <div className="auth-study-footer">
              <span><CalendarDays size={15} /> Your goals, in one place</span>
              <Sparkles size={16} className="auth-study-spark" />
            </div>
          </div>

          <p className="auth-brand-footnote">A more confident way to prepare for what comes next.</p>
        </section>

        <section className="auth-form-panel" aria-label={isSignup ? "Create a GovtQuest account" : "Sign in to GovtQuest"}>
          <div className="auth-form-stack">
            <Login isActive={!isSignup} />
            <Signup isActive={isSignup} />
          </div>
          <div className="auth-form-note"><span /> Your progress deserves a place to grow</div>
        </section>
      </div>
    </main>
  );
}
