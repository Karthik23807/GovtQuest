import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, MailCheck, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth, readPendingSignup } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/axiosClient";
import LanguageSwitcher from "../components/LanguageSwitcher";

const OTP_LENGTH = 6;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export default function VerifyEmail() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmail, resendOtp } = useAuth();
  const pending = useMemo(() => location.state || readPendingSignup() || {}, [location.state]);
  const queryEmail = new URLSearchParams(location.search).get("email") || "";
  const email = queryEmail || pending.email || "";
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [expiresAt, setExpiresAt] = useState(pending.expiresAt || "");
  const [resendAvailableAt, setResendAvailableAt] = useState(pending.resendAvailableAt || "");
  const [emailSent, setEmailSent] = useState(pending.emailSent !== false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const inputRefs = useRef([]);

  useEffect(() => {
    document.title = t("verifyEmail.pageTitle");
  }, [t]);

  useEffect(() => {
    if (!email) navigate("/signup", { replace: true });
  }, [email, navigate]);

  useEffect(() => {
    const initialTick = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!isVerified) return undefined;
    const timeout = window.setTimeout(() => navigate("/login", { replace: true }), 3000);
    return () => window.clearTimeout(timeout);
  }, [isVerified, navigate]);

  const expiryMs = Date.parse(expiresAt);
  const resendMs = Date.parse(resendAvailableAt);
  const expirySeconds = Number.isNaN(expiryMs) ? null : Math.max(0, Math.ceil((expiryMs - now) / 1000));
  const resendSeconds = Number.isNaN(resendMs) ? 0 : Math.max(0, Math.ceil((resendMs - now) / 1000));

  const updateDigit = (index, rawValue) => {
    const digitsOnly = rawValue.replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (digitsOnly.length > 1) {
      const start = digitsOnly.length === OTP_LENGTH ? 0 : index;
      const next = [...otp];
      [...digitsOnly].slice(0, OTP_LENGTH - start).forEach((digit, offset) => {
        next[start + offset] = digit;
      });
      setOtp(next);
      setError("");
      inputRefs.current[Math.min(start + digitsOnly.length, OTP_LENGTH - 1)]?.focus();
      return;
    }

    const digit = digitsOnly.slice(-1);
    setOtp((current) => current.map((item, position) => position === index ? digit : item));
    setError("");
    if (digit && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  };

  const handlePaste = (event) => {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!digits) return;
    event.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    [...digits].forEach((digit, index) => { next[index] = digit; });
    setOtp(next);
    setError("");
    inputRefs.current[Math.min(digits.length, OTP_LENGTH) - 1]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) inputRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      setError(t("verifyEmail.incompleteOtpError"));
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await verifyEmail(email, code);
      setIsVerified(true);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t("verifyEmail.verifyFallbackError")));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResend = async () => {
    setIsResending(true);
    setError("");
    setMessage("");
    try {
      const result = await resendOtp(email);
      if (result.expiresAt) setExpiresAt(result.expiresAt);
      if (result.resendAvailableAt) setResendAvailableAt(result.resendAvailableAt);
      setOtp(Array(OTP_LENGTH).fill(""));
      if (result.expiresAt) setEmailSent(true);
      setMessage(t("verifyEmail.resendSuccess"));
      inputRefs.current[0]?.focus();
    } catch (requestError) {
      const retryAfter = requestError?.response?.data?.error?.details?.retryAfterSeconds;
      if (retryAfter) setResendAvailableAt(new Date(Date.now() + retryAfter * 1000).toISOString());
      setError(getApiErrorMessage(requestError, t("verifyEmail.resendFallbackError")));
    } finally {
      setIsResending(false);
    }
  };

  if (!email) return null;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-8 sm:py-12">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <LanguageSwitcher />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky/20 via-bg to-bg" />
      <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-sky/10 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-royal/10 blur-3xl" />

      <section className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/10 bg-surface/80 p-7 text-center shadow-2xl backdrop-blur-xl sm:p-9" aria-live="polite">
        {isVerified ? (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
              <CheckCircle2 size={29} />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{t("verifyEmail.verifiedTitle")}</h1>
            <p className="mt-3 text-sm leading-6 text-muted">{t("verifyEmail.verifiedDesc")}</p>
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition hover:bg-electric"
            >
              {t("verifyEmail.continueToLogin")} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
              <MailCheck size={29} />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{t("verifyEmail.title")}</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              {t("verifyEmail.description")}
            </p>
            <p className="mt-3 break-all text-sm font-semibold text-ink">{email}</p>

            {pending.unverifiedLogin && (
              <p className="mt-4 rounded-xl border border-sky/20 bg-sky/10 px-4 py-3 text-left text-sm text-sky">
                {t("verifyEmail.unverifiedLoginBanner")}
              </p>
            )}

            {!emailSent && (
              <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-left text-sm text-amber-200">
                {t("verifyEmail.emailDeliveryWarning")}
              </p>
            )}

            <form onSubmit={onSubmit} className="mt-7">
              <div
                className="flex justify-center gap-2 sm:gap-3"
                role="group"
                aria-label={t("verifyEmail.otpGroupAriaLabel")}
                onPaste={handlePaste}
              >
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => { inputRefs.current[index] = element; }}
                    aria-label={t("verifyEmail.otpDigitAriaLabel", { index: index + 1 })}
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={OTP_LENGTH}
                    value={digit}
                    onChange={(event) => updateDigit(index, event.target.value)}
                    onKeyDown={(event) => handleKeyDown(event, index)}
                    className="h-12 w-10 rounded-xl border border-border/80 bg-bg/70 text-center text-lg font-bold text-ink outline-none transition focus:border-sky focus:ring-4 focus:ring-sky/10 sm:h-14 sm:w-12"
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
                <ShieldCheck size={16} className="text-sky" />
                {expirySeconds === null ? t("verifyEmail.defaultExpiryNotice") : expirySeconds > 0
                  ? <span>{t("verifyEmail.expiresInPrefix")} <span className="font-semibold tabular-nums text-ink">{formatTime(expirySeconds)}</span></span>
                  : <span className="font-medium text-amber-300">{t("verifyEmail.codeExpired")}</span>}
              </div>

              {error && <p role="alert" className="mt-4 text-left text-sm text-red-400">{error}</p>}
              {message && <p role="status" className="mt-4 text-left text-sm text-sky">{message}</p>}

              <button
                type="submit"
                disabled={isSubmitting || otp.join("").length !== OTP_LENGTH}
                className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition hover:bg-electric disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? t("verifyEmail.verifying") : t("verifyEmail.verifyBtn")}
                {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted">
              <span>{t("verifyEmail.didNotReceive")}</span>
              <button
                type="button"
                onClick={onResend}
                disabled={isResending || resendSeconds > 0}
                className="font-bold text-sky transition hover:text-electric disabled:cursor-not-allowed disabled:text-muted"
              >
                {isResending
                  ? t("verifyEmail.sending")
                  : resendSeconds > 0
                    ? t("verifyEmail.resendIn", { time: formatTime(resendSeconds) })
                    : t("verifyEmail.resendBtn")}
              </button>
            </div>

            <Link to="/signup" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-sky">
              <ArrowLeft size={16} /> {t("verifyEmail.backToSignup")}
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
