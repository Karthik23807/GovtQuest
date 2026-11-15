import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock3, MailCheck, RefreshCw, ShieldCheck } from "lucide-react";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import {
  clearPendingPasswordReset,
  formatCountdown,
  maskEmail,
  readPendingPasswordReset,
  storePendingPasswordReset,
} from "../lib/passwordReset";
import PasswordResetLayout from "../components/PasswordResetLayout";

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export default function VerifyResetOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const [flow, setFlow] = useState(() => location.state?.email ? location.state : readPendingPasswordReset());
  const [digits, setDigits] = useState(() => Array(OTP_LENGTH).fill(""));
  const [errorMessage, setErrorMessage] = useState("");
  const [now, setNow] = useState(null);
  const [fallbackTimes, setFallbackTimes] = useState(() => ({
    expiresAt: new Date(OTP_TTL_MS).toISOString(),
    resendAvailableAt: new Date(RESEND_COOLDOWN_MS).toISOString(),
  }));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef([]);

  const expiresAt = flow?.expiresAt || fallbackTimes.expiresAt;
  const resendAvailableAt = flow?.resendAvailableAt || fallbackTimes.resendAvailableAt;
  const timerStarted = now !== null;
  const timeRemaining = timerStarted ? Math.max(0, Date.parse(expiresAt) - now) : OTP_TTL_MS;
  const resendRemaining = timerStarted ? Math.max(0, Date.parse(resendAvailableAt) - now) : RESEND_COOLDOWN_MS;

  useEffect(() => {
    document.title = "Verify reset code | GovtQuest";
    if (!flow?.email) {
      navigate("/forgot-password", { replace: true });
      return undefined;
    }
    const startedAt = Date.now();
    const initializeTimer = window.setTimeout(() => {
      setNow(Date.now());
      setFallbackTimes({
        expiresAt: new Date(startedAt + OTP_TTL_MS).toISOString(),
        resendAvailableAt: new Date(startedAt + RESEND_COOLDOWN_MS).toISOString(),
      });
    }, 0);
    inputRefs.current[0]?.focus({ preventScroll: true });
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initializeTimer);
      window.clearInterval(interval);
    };
  }, [flow?.email, navigate]);

  const updateDigits = (start, value) => {
    const next = [...digits];
    [...value].slice(0, OTP_LENGTH - start).forEach((digit, offset) => {
      next[start + offset] = digit;
    });
    setDigits(next);
    const focusIndex = Math.min(start + value.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
    setErrorMessage("");
  };

  const handlePaste = (event, index) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    updateDigits(pasted.length === OTP_LENGTH ? 0 : index, pasted);
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const otp = digits.join("");
    if (otp.length !== OTP_LENGTH || timeRemaining <= 0) return;

    setIsVerifying(true);
    setErrorMessage("");
    try {
      const { data } = await api.post("/auth/verify-reset-otp", { email: flow.email, otp });
      clearPendingPasswordReset();
      navigate("/reset-password", {
        replace: true,
        state: { resetAuthorizationToken: data.data.resetAuthorizationToken },
      });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "We couldn't verify that code. Please try again."));
    } finally {
      setIsVerifying(false);
    }
  };

  const resendCode = async () => {
    if (!flow?.email || resendRemaining > 0 || isResending) return;
    setIsResending(true);
    setErrorMessage("");
    try {
      const { data } = await api.post("/auth/resend-reset-otp", { email: flow.email }, { timeout: 30000 });
      const nextFlow = {
        ...flow,
        expiresAt: data.data.expiresAt,
        resendAvailableAt: data.data.resendAvailableAt,
      };
      setFlow(nextFlow);
      storePendingPasswordReset(nextFlow);
      setDigits(Array(OTP_LENGTH).fill(""));
      setNow(Date.now());
      inputRefs.current[0]?.focus();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "We couldn't request another code. Please try again."));
    } finally {
      setIsResending(false);
    }
  };

  if (!flow?.email) return null;

  return (
    <PasswordResetLayout sectionLabel="EMAIL VERIFICATION">
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><ShieldCheck size={15} /> ONE MORE SECURITY CHECK</span>
        <h2>Verify your email</h2>
        <p>If this address is linked to an account, a 6-digit code has been sent to <strong className="auth-reset-email">{maskEmail(flow.email)}</strong>.</p>
      </div>

      <form className="auth-reset-form" onSubmit={onSubmit}>
        <div>
          <label className="auth-label" id="reset-otp-label">6-digit verification code</label>
          <div className="auth-otp-inputs" role="group" aria-labelledby="reset-otp-label">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputRefs.current[index] = element; }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={OTP_LENGTH}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                aria-invalid={Boolean(errorMessage)}
                className="auth-otp-input"
                value={digit}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH);
                  updateDigits(value.length === OTP_LENGTH ? 0 : index, value);
                }}
                onPaste={(event) => handlePaste(event, index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              />
            ))}
          </div>
          <div className={`auth-otp-timer${timerStarted && timeRemaining === 0 ? " is-expired" : ""}`} aria-live="polite">
            <Clock3 size={15} />
            {!timerStarted ? <>Checking code expiration…</>
              : timeRemaining > 0
              ? <>Code expires in <strong>{formatCountdown(timeRemaining)}</strong></>
              : <strong>This code has expired. Request a new one to continue.</strong>}
          </div>
        </div>

        {errorMessage && <p className="auth-flow-alert auth-flow-alert--error" role="alert">{errorMessage}</p>}

        <button type="submit" disabled={isVerifying || !timerStarted || digits.join("").length !== OTP_LENGTH || timeRemaining <= 0} className="auth-submit group">
          {isVerifying ? "Verifying…" : "Verify code"}
          {!isVerifying && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
        </button>
      </form>

      <div className="auth-reset-resend">
        <span>Didn’t receive an email?</span>
        <button type="button" onClick={resendCode} disabled={isResending || resendRemaining > 0} className="auth-reset-resend-button">
          {isResending ? <><RefreshCw size={14} className="animate-spin" /> Sending…</>
            : resendRemaining > 0 ? <>Resend code in {formatCountdown(resendRemaining)}</>
              : <><MailCheck size={15} /> Resend OTP</>}
        </button>
      </div>

      <p className="auth-switch">
        <Link to="/forgot-password" className="auth-reset-back"><ArrowLeft size={14} /> Change email address</Link>
      </p>
    </PasswordResetLayout>
  );
}
