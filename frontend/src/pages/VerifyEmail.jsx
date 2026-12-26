import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, MailCheck, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth, readPendingSignup } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/axiosClient";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "../styles/verify-email.css";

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
  const [password, setPassword] = useState(() => (
    typeof location.state?.password === "string" ? location.state.password : ""
  ));
  const [showPasswordField, setShowPasswordField] = useState(() => !location.state?.password);
  const [showPassword, setShowPassword] = useState(false);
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
  const passwordInputRef = useRef(null);

  useEffect(() => {
    document.title = t("verifyEmail.pageTitle");
  }, [t]);

  useEffect(() => {
    if (!email) navigate("/signup", { replace: true });
  }, [email, navigate]);

  useEffect(() => {
    if (!location.state || !("password" in location.state)) return;
    const restState = { ...location.state };
    delete restState.password;
    navigate(`${location.pathname}${location.search}`, { replace: true, state: restState });
  }, [location.pathname, location.search, location.state, navigate]);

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
    if (!password) {
      setShowPasswordField(true);
      setError(t("verifyEmail.passwordRequiredError"));
      passwordInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await verifyEmail(email, code, password);
      setPassword("");
      setIsVerified(true);
    } catch (requestError) {
      if (requestError?.response?.data?.error?.code === "INVALID_VERIFICATION") {
        setShowPasswordField(true);
      }
      setError(getApiErrorMessage(requestError, t("verifyEmail.verifyFallbackError")));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResend = async () => {
    if (!password) {
      setShowPasswordField(true);
      setMessage("");
      setError(t("verifyEmail.passwordRequiredError"));
      passwordInputRef.current?.focus();
      return;
    }

    setIsResending(true);
    setError("");
    setMessage("");
    try {
      const result = await resendOtp(email, password);
      if (result.expiresAt) setExpiresAt(result.expiresAt);
      if (result.resendAvailableAt) setResendAvailableAt(result.resendAvailableAt);
      setOtp(Array(OTP_LENGTH).fill(""));
      if (result.expiresAt) {
        setEmailSent(true);
      } else {
        setShowPasswordField(true);
      }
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
    <main className="verify-email">
      <div className="verify-email__language">
        <LanguageSwitcher />
      </div>
      <div className="verify-email__background" />
      <div className="verify-email__glow verify-email__glow--top" />
      <div className="verify-email__glow verify-email__glow--bottom" />

      <section className="verify-email__card" aria-live="polite">
        {isVerified ? (
          <>
            <div className="verify-email__icon">
              <CheckCircle2 size={29} />
            </div>
            <h1 className="verify-email__title">{t("verifyEmail.verifiedTitle")}</h1>
            <p className="verify-email__description">{t("verifyEmail.verifiedDesc")}</p>
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="verify-email__submit verify-email__submit--continue"
            >
              {t("verifyEmail.continueToLogin")} <ArrowRight size={18} className="verify-email__submit-icon" />
            </button>
          </>
        ) : (
          <>
            <div className="verify-email__icon">
              <MailCheck size={29} />
            </div>
            <h1 className="verify-email__title">{t("verifyEmail.title")}</h1>
            <p className="verify-email__description">
              {t("verifyEmail.description")}
            </p>
            <p className="verify-email__address">{email}</p>

            {pending.unverifiedLogin && (
              <p className="verify-email__notice verify-email__notice--info">
                {t("verifyEmail.unverifiedLoginBanner")}
              </p>
            )}

            {!emailSent && (
              <p className="verify-email__notice verify-email__notice--warning">
                {t("verifyEmail.emailDeliveryWarning")}
              </p>
            )}

            <form onSubmit={onSubmit} className="verify-email__form">
              <div
                className="verify-email__otp-inputs"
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
                    className="verify-email__otp-input"
                  />
                ))}
              </div>

              {showPasswordField && (
                <div className="verify-email__field">
                  <label htmlFor="verify-password" className="verify-email__label">
                    {t("verifyEmail.passwordLabel")}
                  </label>
                  <div className="verify-email__input-wrap">
                    <LockKeyhole size={18} className="verify-email__input-icon" aria-hidden="true" />
                    <input
                      ref={passwordInputRef}
                      id="verify-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError("");
                      }}
                      placeholder={t("auth.passwordPlaceholder")}
                      aria-invalid={Boolean(error && !password)}
                      className="verify-email__input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                      aria-pressed={showPassword}
                      className="verify-email__input-action"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              <div className="verify-email__expiry">
                <ShieldCheck size={16} className="verify-email__expiry-icon" />
                {expirySeconds === null ? t("verifyEmail.defaultExpiryNotice") : expirySeconds > 0
                  ? <span>{t("verifyEmail.expiresInPrefix")} <span className="verify-email__time">{formatTime(expirySeconds)}</span></span>
                  : <span className="verify-email__expired">{t("verifyEmail.codeExpired")}</span>}
              </div>

              {error && <p role="alert" className="verify-email__message verify-email__message--error">{error}</p>}
              {message && <p role="status" className="verify-email__message verify-email__message--success">{message}</p>}

              <button
                type="submit"
                disabled={isSubmitting || otp.join("").length !== OTP_LENGTH || !password}
                className="verify-email__submit verify-email__submit--verify"
              >
                {isSubmitting ? t("verifyEmail.verifying") : t("verifyEmail.verifyBtn")}
                {!isSubmitting && <ArrowRight size={18} className="verify-email__submit-icon" />}
              </button>
            </form>

            <div className="verify-email__resend">
              <span>{t("verifyEmail.didNotReceive")}</span>
              <button
                type="button"
                onClick={onResend}
                disabled={isResending || resendSeconds > 0}
                className="verify-email__resend-button"
              >
                {isResending
                  ? t("verifyEmail.sending")
                  : resendSeconds > 0
                    ? t("verifyEmail.resendIn", { time: formatTime(resendSeconds) })
                    : t("verifyEmail.resendBtn")}
              </button>
            </div>

            <Link to="/signup" className="verify-email__back-link">
              <ArrowLeft size={16} /> {t("verifyEmail.backToSignup")}
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
