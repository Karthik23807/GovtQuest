import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { User, Mail, ArrowRight, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ Added for translation
import { useAuth } from "../context/AuthContext";
import { signupSchema } from "../lib/validators";

export default function Signup() {
  const { t } = useTranslation(); // ✅ Initialize translation
  const { signup } = useAuth();
  const navigate = useNavigate();
  
  const { 
    register, 
    handleSubmit, 
    formState: { errors, isSubmitting } 
  } = useForm({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values) => {
    await signup(values);
    toast.success(t("auth.accountCreated")); // ✅ Translated toast
    navigate("/", { replace: true });
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky/20 via-bg to-bg" />
      <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-sky/10 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-royal/10 blur-3xl" />

      <form 
        onSubmit={handleSubmit(onSubmit)} 
        noValidate 
        className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/10 bg-surface/80 p-8 shadow-2xl backdrop-blur-xl sm:p-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky ring-1 ring-sky/20">
            <UserPlus size={28} />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-ink">
            {t("auth.createAccount")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {t("auth.signupSubtitle")}
          </p>
        </div>

        {/* Form Fields */}
        <div className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-ink mb-1.5">
              {t("auth.name")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-muted">
                <User size={18} />
              </div>
              <input 
                id="name" 
                {...register("name")}
                placeholder="John Doe"
                aria-invalid={Boolean(errors.name)}
                className="w-full rounded-xl border border-border/80 bg-bg/50 py-3 pl-11 pr-4 text-sm text-ink outline-none transition-all focus:border-sky focus:bg-bg focus:ring-4 focus:ring-sky/10" 
              />
            </div>
            {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name.message}</p>}
          </div>
          
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-ink mb-1.5">
              {t("auth.email")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-muted">
                <Mail size={18} />
              </div>
              <input 
                id="email" 
                type="email" 
                {...register("email")}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className="w-full rounded-xl border border-border/80 bg-bg/50 py-3 pl-11 pr-4 text-sm text-ink outline-none transition-all focus:border-sky focus:bg-bg focus:ring-4 focus:ring-sky/10" 
              />
            </div>
            {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email.message}</p>}
          </div>
        </div>

        {/* Submit Button */}
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="group mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-sky py-3.5 font-bold text-bg shadow-lg shadow-sky/20 transition-all hover:-translate-y-0.5 hover:bg-electric hover:shadow-sky/40 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {isSubmitting ? t("auth.signingUp") : t("auth.signup")}
          {!isSubmitting && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
        </button>
        
        {/* Footer Link */}
        <p className="mt-8 text-center text-sm text-muted">
          {t("auth.alreadyRegistered")}{" "}
          <Link to="/login" className="font-bold text-sky hover:text-electric hover:underline transition">
            {t("auth.login")}
          </Link>
        </p>
      </form>
    </main>
  );
}