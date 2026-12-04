import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, MailCheck, ShieldCheck } from "lucide-react";
import { useAuth, readPendingSignup } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/axiosClient";

const OTP_LENGTH = 6;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export default function VerifyEmail() {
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
      setError("Enter all six digits of your verification code.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await verifyEmail(email, code);
      setIsVerified(true);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "We couldn't verify that code. Please try again."));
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
      setMessage(result.message || "A new code has been requested. Check your inbox.");
      inputRefs.current[0]?.focus();
    } catch (requestError) {
      const retryAfter = requestError?.response?.data?.error?.details?.retryAfterSeconds;
      if (retryAfter) setResendAvailableAt(new Date(Date.now() + retryAfter * 1000).toISOString());
      setError(getApiErrorMessage(requestError, "We couldn't send a new code. Please try again."));
    } finally {
      setIsResending(false);
    }
  };

  if (!email) return null;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-8 sm:py-12">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky/20 via-bg to-bg" />
      <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-sky/10 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-royal/10 blur-3xl" />

      <section className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/10 bg-surface/80 p-7 text-center shadow-2xl backdrop-blur-xl sm:p-9" aria-live="polite">
        {isVerified ? (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
              <CheckCircle2 size={29} />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Email Verified Successfully!</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Your GovtQuest account is now ready. You can log in and start your journey.</p>
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition hover:bg-electric"
            >
              Continue to Login <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
              <MailCheck size={29} />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Verify Your Email</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              We have sent a verification code to your email address. Please check your inbox and enter the code below to verify your GovtQuest account.
            </p>
            <p className="mt-3 break-all text-sm font-semibold text-ink">{email}</p>

            {pending.unverifiedLogin && (
              <p className="mt-4 rounded-xl border border-sky/20 bg-sky/10 px-4 py-3 text-left text-sm text-sky">
                Please verify your email address before logging in. Enter your code or request a new one below.
              </p>
            )}

            {!emailSent && (
              <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-left text-sm text-amber-200">
                Your account was created, but the email could not be sent. Check the email setup or request a new code.
              </p>
            )}

            <form onSubmit={onSubmit} className="mt-7">
              <div
                className="flex justify-center gap-2 sm:gap-3"
                role="group"
                aria-label="6-digit verification code"
                onPaste={handlePaste}
              >
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => { inputRefs.current[index] = element; }}
                    aria-label={`Verification code digit ${index + 1}`}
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
                {expirySeconds === null ? "Your code expires in 10 minutes." : expirySeconds > 0
                  ? <>Code expires in <span className="font-semibold tabular-nums text-ink">{formatTime(expirySeconds)}</span></>
                  : <span className="font-medium text-amber-300">Code expired. Request a new one.</span>}
              </div>

              {error && <p role="alert" className="mt-4 text-left text-sm text-red-400">{error}</p>}
              {message && <p role="status" className="mt-4 text-left text-sm text-sky">{message}</p>}

              <button
                type="submit"
                disabled={isSubmitting || otp.join("").length !== OTP_LENGTH}
                className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition hover:bg-electric disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Verifying..." : "Verify Email"}
                {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted">
              <span>Didn't receive the code?</span>
              <button
                type="button"
                onClick={onResend}
                disabled={isResending || resendSeconds > 0}
                className="font-bold text-sky transition hover:text-electric disabled:cursor-not-allowed disabled:text-muted"
              >
                {isResending ? "Sending..." : resendSeconds > 0 ? `Resend in ${formatTime(resendSeconds)}` : "Resend OTP"}
              </button>
            </div>

            <Link to="/signup" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-sky">
              <ArrowLeft size={16} /> Back to signup
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
