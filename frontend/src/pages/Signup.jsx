import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { User, Mail, ArrowRight, UserPlus, LockKeyhole, Eye, EyeOff, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/axiosClient";
import { getPasswordRequirements, signupSchema } from "../lib/validators";
import "../styles/auth-shared.css";
import "../styles/signup.css";

const PASSWORD_RULE_KEYS = [
  "auth.passwordRules.minLength",
  "auth.passwordRules.uppercase",
  "auth.passwordRules.lowercase",
  "auth.passwordRules.digit",
  "auth.passwordRules.special",
];

export default function Signup({ isActive }) {
  const { t } = useTranslation();
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(signupSchema), mode: "onTouched" });

  const passwordValue = useWatch({ control, name: "password", defaultValue: "" });
  const passwordRequirements = getPasswordRequirements(passwordValue);

  const onSubmit = async (values) => {
    try {
      const verification = await signup(values);
      navigate("/verify-email", { replace: true, state: { ...verification, password: values.password } });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("auth.signupFallbackError")));
    }
  };

  const inputClass = "auth-input auth-input--with-icon";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-hidden={!isActive}
      inert={!isActive}
      className={`auth-form auth-form--signup${isActive ? " auth-form--active" : " auth-form--inactive"}`}
    >
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><UserPlus size={15} /> {t("auth.signupKicker")}</span>
        <h2 className="auth-signup__title">{t("auth.createAccount")}</h2>
        <p>{t("auth.signupSubtitle")}</p>
      </div>

      <div className="auth-signup__fields">
        <div>
          <label htmlFor="signup-name" className="auth-label">{t("auth.name")}</label>
          <div className="auth-input-wrap">
            <User size={18} className="auth-input-icon" />
            <input
              id="signup-name"
              autoComplete="name"
              required
              {...register("name")}
              placeholder={t("auth.namePlaceholder")}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "signup-name-error" : undefined}
              className={inputClass}
            />
          </div>
          {errors.name && <p id="signup-name-error" className="auth-error">{t(errors.name.message)}</p>}
        </div>

        <div>
          <label htmlFor="signup-email" className="auth-label">{t("auth.email")}</label>
          <div className="auth-input-wrap">
            <Mail size={18} className="auth-input-icon" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              {...register("email")}
              placeholder={t("auth.emailPlaceholder")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "signup-email-error" : undefined}
              className={inputClass}
            />
          </div>
          {errors.email && <p id="signup-email-error" className="auth-error">{t(errors.email.message)}</p>}
        </div>

        <div>
          <label htmlFor="signup-password" className="auth-label">{t("auth.password")}</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={18} className="auth-input-icon" />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              {...register("password")}
              placeholder={t("auth.newPasswordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "signup-password-error" : "signup-password-hint"}
              className={`${inputClass} auth-input--with-action`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              aria-pressed={showPassword}
              className="auth-input-action"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && (
            <p id="signup-password-error" className="auth-error">{t(errors.password.message)}</p>
          )}
          <ul id="signup-password-hint" className="auth-password-requirements auth-password-requirements--compact" aria-label={t("auth.passwordRequirementsLabel")}>
            {PASSWORD_RULE_KEYS.map((ruleKey, index) => (
              <li key={ruleKey} className={passwordRequirements[index] ? "is-met" : ""}>
                <span>{passwordRequirements[index] && <Check size={10} strokeWidth={3} />}</span>
                {t(ruleKey)}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label htmlFor="signup-confirm-password" className="auth-label">{t("auth.confirmPassword")}</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={18} className="auth-input-icon" />
            <input
              id="signup-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              {...register("confirmPassword")}
              placeholder={t("auth.confirmPasswordPlaceholder")}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "signup-confirm-password-error" : undefined}
              className={inputClass}
            />
          </div>
          {errors.confirmPassword && <p id="signup-confirm-password-error" className="auth-error">{t(errors.confirmPassword.message)}</p>}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="auth-submit auth-submit--with-icon"
      >
        {isSubmitting ? t("auth.signingUp") : t("auth.signup")}
        {!isSubmitting && <ArrowRight size={18} className="auth-submit__icon" />}
      </button>

      <p className="auth-switch">
        {t("auth.alreadyRegistered")} {" "}
        <Link to="/login" tabIndex={isActive ? 0 : -1} className="auth-signup__switch-link">{t("auth.login")}</Link>
      </p>
    </form>
  );
}
