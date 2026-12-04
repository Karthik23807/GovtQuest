import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import { clearPendingPasswordReset } from "../lib/passwordReset";
import { getPasswordRequirements, resetPasswordSchema } from "../lib/validators";
import PasswordResetLayout from "../components/PasswordResetLayout";

const requirementKeys = [
  "auth.passwordRules.minLength",
  "auth.passwordRules.uppercase",
  "auth.passwordRules.lowercase",
  "auth.passwordRules.digit",
  "auth.passwordRules.special",
];

export default function ResetPassword() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const resetAuthorizationToken = location.state?.resetAuthorizationToken;
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [authorizationExpired, setAuthorizationExpired] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resetPasswordSchema), mode: "onTouched" });

  const password = useWatch({ control, name: "password", defaultValue: "" });
  const confirmation = useWatch({ control, name: "confirmPassword", defaultValue: "" });
  const requirements = getPasswordRequirements(password);
  const strength = requirements.filter(Boolean).length;

  useEffect(() => {
    document.title = t("passwordReset.reset.pageTitle");
  }, [t]);

  useEffect(() => {
    if (!resetAuthorizationToken) {
      navigate("/forgot-password", { replace: true });
    }
  }, [navigate, resetAuthorizationToken]);

  const onSubmit = async ({ password: newPassword }) => {
    setErrorMessage("");
    setAuthorizationExpired(false);
    try {
      await api.post("/auth/reset-password", { resetToken: resetAuthorizationToken, password: newPassword });
      clearPendingPasswordReset();
      toast.success(t("passwordReset.reset.successToast"));
      navigate("/login", { replace: true });
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      setAuthorizationExpired(code === "INVALID_RESET_AUTHORIZATION" || code === "RESET_AUTHORIZATION_EXPIRED");
      setErrorMessage(getApiErrorMessage(error, t("passwordReset.reset.fallbackError")));
    }
  };

  const fieldError = (id, message) => message && <p id={id} className="auth-error">{message}</p>;
  const inputClass = "auth-input w-full rounded-xl border border-white/10 bg-[#0b1422] py-3.5 pl-11 pr-12 text-sm text-ink outline-none transition-all placeholder:text-slate-500 focus:border-sky focus:bg-[#0d1727] focus:ring-4 focus:ring-sky/10";

  if (!resetAuthorizationToken) return null;

  const strengthLabel = password
    ? (strength < 3
      ? t("passwordReset.reset.strengthWeak")
      : strength < 5
        ? t("passwordReset.reset.strengthMedium")
        : t("passwordReset.reset.strengthStrong"))
    : t("passwordReset.reset.strengthIdle");

  return (
    <PasswordResetLayout sectionLabelKey="passwordReset.reset.sectionLabel">
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><ShieldCheck size={15} /> {t("passwordReset.reset.kicker")}</span>
        <h2>{t("passwordReset.reset.title")}</h2>
        <p>{t("passwordReset.reset.subtitle")}</p>
      </div>

      <form className="auth-reset-form auth-reset-form--password" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="new-password" className="auth-label">{t("passwordReset.reset.newPasswordLabel")}</label>
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("passwordReset.reset.newPasswordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby="password-requirements password-strength"
              className={inputClass}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t("passwordReset.reset.hideNewPassword") : t("passwordReset.reset.showNewPassword")}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-muted transition hover:text-sky"
            >{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {fieldError("new-password-error", errors.password?.message ? t(errors.password.message) : "")}
          <div id="password-strength" className="auth-password-strength" aria-live="polite">
            <div className="auth-password-meter" aria-hidden="true">
              {requirementKeys.map((key, index) => (
                <span key={key} className={index < strength ? `is-active strength-${strength}` : ""} />
              ))}
            </div>
            <span>{strengthLabel}</span>
          </div>
          <ul id="password-requirements" className="auth-password-requirements">
            {requirementKeys.map((key, index) => (
              <li key={key} className={requirements[index] ? "is-met" : ""}>
                <span>{requirements[index] && <Check size={12} strokeWidth={3} />}</span>{t(key)}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label htmlFor="confirm-password" className="auth-label">{t("passwordReset.reset.confirmPasswordLabel")}</label>
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="confirm-password"
              type={showConfirmation ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "confirm-password-error" : undefined}
              className={inputClass}
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmation((visible) => !visible)}
              aria-label={showConfirmation ? t("passwordReset.reset.hideConfirmPassword") : t("passwordReset.reset.showConfirmPassword")}
              aria-pressed={showConfirmation}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-muted transition hover:text-sky"
            >{showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {fieldError("confirm-password-error", errors.confirmPassword?.message ? t(errors.confirmPassword.message) : "")}
          {confirmation && confirmation === password && <p className="auth-success-hint">{t("passwordReset.reset.passwordsMatch")}</p>}
        </div>

        {errorMessage && (
          <div className="auth-flow-alert auth-flow-alert--error" role="alert">
            <span>{errorMessage}</span>
            {authorizationExpired && <Link to="/forgot-password">{t("passwordReset.reset.requestNewCode")}</Link>}
          </div>
        )}

        <button type="submit" disabled={isSubmitting} className="auth-submit group">
          {isSubmitting ? t("passwordReset.reset.submitting") : t("passwordReset.reset.submitBtn")}
          {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/login" className="auth-reset-back"><ArrowLeft size={14} /> {t("passwordReset.common.backToLogin")}</Link>
      </p>
    </PasswordResetLayout>
  );
}
