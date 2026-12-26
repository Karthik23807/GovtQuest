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
import "../styles/auth-shared.css";
import "../styles/login.css";

const AUTH_PATHS = new Set([
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/verify-reset-otp",
  "/reset-password",
]);

function getSafeRedirectTarget(from) {
  const target = typeof from === "string"
    ? from
    : from && typeof from.pathname === "string"
      ? `${from.pathname}${from.search || ""}${from.hash || ""}`
      : "";
  if (!target.startsWith("/") || target.startsWith("//")) {
    return "/dashboard";
  }
  const pathname = target.split(/[?#]/)[0];
  return AUTH_PATHS.has(pathname) ? "/dashboard" : target;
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
        navigate("/verify-email", {
          state: { email: values.email, unverifiedLogin: true, password: values.password },
        });
        return;
      }
      toast.error(getApiErrorMessage(error, t("auth.loginFallbackError")));
    }
  };

  const inputClass = "auth-input auth-input--with-icon";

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
        <h2 className="auth-login__title">{t("auth.welcomeBack")}</h2>
        <p>{t("auth.loginSubtitle")}</p>
      </div>

      <div className="auth-login__fields">
        <div>
          <label htmlFor="login-email" className="auth-label">{t("auth.email")}</label>
          <div className="auth-input-wrap">
            <Mail size={18} className="auth-input-icon" />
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
          <div className="auth-login__password-label-row">
            <label htmlFor="login-password" className="auth-label auth-label--flush">{t("auth.password")}</label>
            <Link className="auth-inline-link" to="/forgot-password" tabIndex={isActive ? 0 : -1}>
              {t("auth.forgotPassword")}
            </Link>
          </div>
          <div className="auth-input-wrap">
            <Lock size={18} className="auth-input-icon" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              {...register("password")}
              placeholder={t("auth.passwordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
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
        className="auth-submit auth-submit--with-icon"
      >
        {isSubmitting ? t("auth.loggingIn") : t("auth.login")}
        {!isSubmitting && <ArrowRight size={18} className="auth-submit__icon" />}
      </button>

      <p className="auth-switch">
        {t("auth.noAccount")} {" "}
        <Link to="/signup" tabIndex={isActive ? 0 : -1} className="auth-login__switch-link">{t("auth.signup")}</Link>
      </p>
    </form>
  );
}
