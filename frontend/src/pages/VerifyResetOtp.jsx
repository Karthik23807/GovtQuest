import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock3, MailCheck, RefreshCw, ShieldCheck } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import {
  clearPendingPasswordReset,
  formatCountdown,
  maskEmail,
  readPendingPasswordReset,
  storePendingPasswordReset,
} from "../lib/passwordReset";
import PasswordResetLayout from "../components/PasswordResetLayout";
import "../styles/auth-shared.css";
import "../styles/verify-reset-otp.css";

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export default function VerifyResetOtp() {
  const { t } = useTranslation();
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
    document.title = t("passwordReset.verifyOtp.pageTitle");
  }, [t]);

  useEffect(() => {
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
      setErrorMessage(getApiErrorMessage(error, t("passwordReset.verifyOtp.verifyFallbackError")));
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
      setErrorMessage(getApiErrorMessage(error, t("passwordReset.verifyOtp.resendFallbackError")));
    } finally {
      setIsResending(false);
    }
  };

  if (!flow?.email) return null;

  return (
    <PasswordResetLayout sectionLabelKey="passwordReset.verifyOtp.sectionLabel">
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><ShieldCheck size={15} /> {t("passwordReset.verifyOtp.kicker")}</span>
        <h2>{t("passwordReset.verifyOtp.title")}</h2>
        <p>
          <Trans
            i18nKey="passwordReset.verifyOtp.subtitle"
            values={{ email: maskEmail(flow.email) }}
            components={{ strongEmail: <strong className="auth-reset-email" /> }}
          />
        </p>
      </div>

      <form className="auth-reset-form" onSubmit={onSubmit}>
        <div>
          <label className="auth-label" id="reset-otp-label">{t("passwordReset.verifyOtp.codeLabel")}</label>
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
                aria-label={t("passwordReset.verifyOtp.digitAriaLabel", { index: index + 1, total: OTP_LENGTH })}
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
            {!timerStarted ? <>{t("passwordReset.verifyOtp.checkingExpiration")}</>
              : timeRemaining > 0
                ? (
                  <Trans
                    i18nKey="passwordReset.verifyOtp.expiresIn"
                    values={{ time: formatCountdown(timeRemaining) }}
                    components={{ strongTime: <strong /> }}
                  />
                )
                : <strong>{t("passwordReset.verifyOtp.expired")}</strong>}
          </div>
        </div>

        {errorMessage && <p className="auth-flow-alert auth-flow-alert--error" role="alert">{errorMessage}</p>}

        <button type="submit" disabled={isVerifying || !timerStarted || digits.join("").length !== OTP_LENGTH || timeRemaining <= 0} className="auth-submit auth-submit--with-icon">
          {isVerifying ? t("passwordReset.verifyOtp.verifying") : t("passwordReset.verifyOtp.verifyBtn")}
          {!isVerifying && <ArrowRight size={18} className="auth-submit__icon" />}
        </button>
      </form>

      <div className="auth-reset-resend">
        <span>{t("passwordReset.verifyOtp.didNotReceive")}</span>
        <button type="button" onClick={resendCode} disabled={isResending || resendRemaining > 0} className="auth-reset-resend-button">
          {isResending ? <><RefreshCw size={14} className="verify-reset-otp__spinner" /> {t("passwordReset.verifyOtp.sending")}</>
            : resendRemaining > 0 ? <>{t("passwordReset.verifyOtp.resendIn", { time: formatCountdown(resendRemaining) })}</>
              : <><MailCheck size={15} /> {t("passwordReset.verifyOtp.resendBtn")}</>}
        </button>
      </div>

      <p className="auth-switch">
        <Link to="/forgot-password" className="auth-reset-back"><ArrowLeft size={14} /> {t("passwordReset.verifyOtp.changeEmail")}</Link>
      </p>
    </PasswordResetLayout>
  );
}
