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

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const from = location.state?.from || "/";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    try {
      await login(values);
      toast.success(t("auth.loggedIn"));
      navigate(from, { replace: true });
    } catch (error) {
      if (error?.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
        navigate("/verify-email", { state: { email: values.email } });
        return;
      }
      toast.error(getApiErrorMessage(error, "We couldn't log you in. Please try again."));
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky/20 via-bg to-bg" />
      <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-sky/10 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-royal/10 blur-3xl" />

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/10 bg-surface/80 p-8 shadow-2xl backdrop-blur-xl sm:p-10"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
            <ShieldCheck size={28} />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-ink">{t("auth.welcomeBack")}</h1>
          <p className="mt-2 text-sm text-muted">{t("auth.loginSubtitle")}</p>
        </div>

        <div className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">{t("auth.email")}</label>
            <div className="relative">
              <Mail size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                {...register("email")}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className="w-full rounded-xl border border-border/80 bg-bg/50 py-3 pl-11 pr-4 text-sm text-ink outline-none transition-all focus:border-sky focus:bg-bg focus:ring-4 focus:ring-sky/10"
              />
            </div>
            {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-ink">{t("auth.password")}</label>
              <span className="text-xs font-medium text-muted">{t("auth.forgotPassword")}</span>
            </div>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute inset-y-0 left-0 my-auto ml-4 text-muted" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                {...register("password")}
                placeholder="••••••••"
                aria-invalid={Boolean(errors.password)}
                className="w-full rounded-xl border border-border/80 bg-bg/50 py-3 pl-11 pr-12 text-sm text-ink outline-none transition-all focus:border-sky focus:bg-bg focus:ring-4 focus:ring-sky/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-4 text-muted transition hover:text-sky"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="mt-1.5 text-xs text-red-400">{errors.password.message}</p>}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition-all hover:-translate-y-0.5 hover:bg-electric hover:shadow-sky/40 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {isSubmitting ? t("auth.loggingIn") : t("auth.login")}
          {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
        </button>

        <p className="mt-8 text-center text-sm text-muted">
          {t("auth.noAccount")} {" "}
          <Link to="/signup" className="font-bold text-sky transition hover:text-electric hover:underline">{t("auth.signup")}</Link>
        </p>
      </form>
    </main>
  );
}
