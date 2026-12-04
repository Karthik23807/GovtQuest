import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { Mail, Lock, ArrowRight, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/axiosClient";
import { loginSchema } from "../lib/validators";

const AUTH_PATHS = new Set([
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/verify-reset-otp",
  "/reset-password",
]);

function getSafeRedirectTarget(from) {
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) {
    return "/dashboard";
  }
  const pathname = from.split(/[?#]/)[0];
  return AUTH_PATHS.has(pathname) ? "/dashboard" : from;
}

export default function Login({ isActive }) {
  const { t } = useTranslation();
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { remember: false } });

  const onSubmit = async (values) => {
    try {
      await login(values, { remember: Boolean(getValues("remember")) });
      toast.success(t("auth.loggedIn"));
      navigate(getSafeRedirectTarget(location.state?.from), { replace: true });
    } catch (error) {
      if (error?.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
        toast.error(getApiErrorMessage(error));
        navigate("/verify-email", { state: { email: values.email, unverifiedLogin: true } });
        return;
      }
      toast.error(getApiErrorMessage(error, t("auth.loginFallbackError")));
    }
  };

  const inputClass = "auth-input w-full rounded-xl border border-white/10 bg-[#0b1422] py-3.5 pl-11 pr-4 text-sm text-ink outline-none transition-all placeholder:text-slate-500 focus:border-sky focus:bg-[#0d1727] focus:ring-4 focus:ring-sky/10";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-hidden={!isActive}
      inert={!isActive}
      className={`auth-form${isActive ? " auth-form--active" : " auth-form--inactive"}`}
    >
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><ShieldCheck size={15} /> {t("auth.loginKicker")}</span>
        <h2 className="font-display text-3xl font-extrabold text-ink">{t("auth.welcomeBack")}</h2>
        <p>{t("auth.loginSubtitle")}</p>
      </div>

      <div className="space-y-5">
        <div>
          <label htmlFor="login-email" className="auth-label">{t("auth.email")}</label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              {...register("email")}
              placeholder={t("auth.emailPlaceholder")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className={inputClass}
            />
          </div>
          {errors.email && <p id="login-email-error" className="auth-error">{t(errors.email.message)}</p>}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="login-password" className="auth-label !mb-0">{t("auth.password")}</label>
            <Link className="auth-inline-link" to="/forgot-password" tabIndex={isActive ? 0 : -1}>
              {t("auth.forgotPassword")}
            </Link>
          </div>
          <div className="relative">
            <Lock size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              {...register("password")}
              placeholder={t("auth.passwordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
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
          {errors.password && <p id="login-password-error" className="auth-error">{t(errors.password.message)}</p>}
        </div>
      </div>

      <div className="auth-form-options">
        <label className="auth-remember"><input type="checkbox" {...register("remember")} /><span>{t("auth.rememberMe")}</span></label>
        <span className="auth-private-note">{t("auth.privateAndSecure")}</span>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="auth-submit group"
      >
        {isSubmitting ? t("auth.loggingIn") : t("auth.login")}
        {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
      </button>

      <p className="auth-switch">
        {t("auth.noAccount")} {" "}
        <Link to="/signup" tabIndex={isActive ? 0 : -1} className="font-bold text-sky transition hover:text-electric hover:underline">{t("auth.signup")}</Link>
      </p>
    </form>
  );
}
