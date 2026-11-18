import { GraduationCap } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import heroImage from "../assets/backgrounds/hero.png";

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
    <main className="auth-page auth-prototype">
      <div
        className="auth-prototype-backdrop"
        style={{ backgroundImage: `linear-gradient(90deg, rgba(5, 12, 21, .76), rgba(5, 12, 21, .3) 56%, rgba(5, 12, 21, .5)), url("${heroImage}")` }}
        aria-hidden="true"
      />
      <div className={`auth-prototype-shell${isSignup ? " auth-prototype-shell--signup" : ""}`}>
        <section className="auth-prototype-card" aria-label={isSignup ? "Create a GovtQuest account" : "Sign in to GovtQuest"}>
          <Link to="/" className="auth-prototype-brand" aria-label="GovtQuest home">
            <span className="auth-prototype-brand-mark"><GraduationCap size={17} /></span>
            <span>GovtQuest</span>
          </Link>

          <div className="auth-form-stack">
            <Login isActive={!isSignup} />
            <Signup isActive={isSignup} />
          </div>
        </section>

        <section className="auth-prototype-copy" aria-label="Welcome to GovtQuest">
          <span className="auth-prototype-kicker">YOUR GOVERNMENT CAREER PARTNER</span>
          <h1>{isSignup ? "Your ambition. Our mission." : "One step closer to a life of purpose."}</h1>
          <p>Find your path to a meaningful career in public service.</p>
        </section>
      </div>
    </main>
  );
}
