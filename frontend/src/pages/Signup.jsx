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
      navigate("/verify-email", { replace: true, state: verification });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("auth.signupFallbackError")));
    }
  };

  const inputClass = "auth-input w-full rounded-xl border border-white/10 bg-[#0b1422] py-3.5 pl-11 pr-4 text-sm text-ink outline-none transition-all placeholder:text-slate-500 focus:border-sky focus:bg-[#0d1727] focus:ring-4 focus:ring-sky/10";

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
        <h2 className="font-display text-3xl font-extrabold text-ink">{t("auth.createAccount")}</h2>
        <p>{t("auth.signupSubtitle")}</p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="signup-name" className="auth-label">{t("auth.name")}</label>
          <div className="relative">
            <User size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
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
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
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
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              {...register("password")}
              placeholder={t("auth.newPasswordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "signup-password-error" : "signup-password-hint"}
              className={`${inputClass} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-muted transition hover:text-sky"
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
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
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
        className="auth-submit group"
      >
        {isSubmitting ? t("auth.signingUp") : t("auth.signup")}
        {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
      </button>

      <p className="auth-switch">
        {t("auth.alreadyRegistered")} {" "}
        <Link to="/login" tabIndex={isActive ? 0 : -1} className="font-bold text-sky transition hover:text-electric hover:underline">{t("auth.login")}</Link>
      </p>
    </form>
  );
}
