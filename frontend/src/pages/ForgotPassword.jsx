import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import { forgotPasswordSchema } from "../lib/validators";
import { storePendingPasswordReset } from "../lib/passwordReset";
import PasswordResetLayout from "../components/PasswordResetLayout";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), mode: "onTouched" });

  useEffect(() => {
    document.title = t("passwordReset.forgot.pageTitle");
    document.getElementById("reset-email")?.focus({ preventScroll: true });
  }, [t]);

  const onSubmit = async ({ email }) => {
    try {
      const { data } = await api.post("/auth/forgot-password", { email }, { timeout: 30000 });
      const flow = {
        email,
        expiresAt: data.data.expiresAt,
        resendAvailableAt: data.data.resendAvailableAt,
      };
      storePendingPasswordReset(flow);
      navigate("/verify-reset-otp", { state: flow });
    } catch (error) {
      // Keep a generic message here too; the server does not disclose account existence.
      setErrorMessage(getApiErrorMessage(error, t("passwordReset.forgot.fallbackError")));
    }
  };

  const inputClass = "auth-input w-full rounded-xl border border-white/10 bg-[#0b1422] py-3.5 pl-11 pr-4 text-sm text-ink outline-none transition-all placeholder:text-slate-500 focus:border-sky focus:bg-[#0d1727] focus:ring-4 focus:ring-sky/10";

  return (
    <PasswordResetLayout sectionLabelKey="passwordReset.layout.defaultSectionLabel">
      <div className="auth-form-heading">
        <span className="auth-form-kicker"><ShieldCheck size={15} /> {t("passwordReset.forgot.kicker")}</span>
        <h2>{t("passwordReset.forgot.title")}</h2>
        <p>{t("passwordReset.forgot.subtitle")}</p>
      </div>

      <form className="auth-reset-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="reset-email" className="auth-label">{t("passwordReset.forgot.emailLabel")}</label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "reset-email-error" : "reset-email-hint"}
              className={inputClass}
              {...register("email")}
            />
          </div>
          {errors.email
            ? <p id="reset-email-error" className="auth-error">{t(errors.email.message)}</p>
            : <p id="reset-email-hint" className="auth-hint">{t("passwordReset.forgot.emailHint")}</p>}
        </div>

        {errorMessage && <p className="auth-flow-alert auth-flow-alert--error" role="alert">{errorMessage}</p>}

        <button type="submit" disabled={isSubmitting} className="auth-submit group">
          {isSubmitting ? t("passwordReset.forgot.submitting") : t("passwordReset.forgot.submitBtn")}
          {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/login" className="auth-reset-back"><ArrowLeft size={14} /> {t("passwordReset.common.backToLogin")}</Link>
      </p>
    </PasswordResetLayout>
  );
}
