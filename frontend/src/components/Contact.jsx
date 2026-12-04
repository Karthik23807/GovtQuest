import { useState } from "react";
import { AlertCircle, CheckCircle2, Mail, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/siteConfig";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import { contactSchema } from "../lib/validators";

export default function Contact() {
  const { t } = useTranslation();
  const [submitState, setSubmitState] = useState({ status: "idle", message: "" });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      website: "",
    },
  });

  const onSubmit = async (values) => {
    setSubmitState({ status: "idle", message: "" });
    try {
      await api.post("/contact", {
        name: values.name,
        email: values.email,
        subject: values.subject,
        message: values.message,
        website: values.website || "",
      });
      const successMessage = t("contact.successToast");
      toast.success(successMessage);
      setSubmitState({ status: "success", message: successMessage });
      reset();
    } catch (error) {
      if (error?.response?.status === 429) {
        const retryAfter = error?.response?.data?.error?.details?.retryAfterSeconds;
        const rateLimitMessage = retryAfter
          ? t("contact.rateLimitedWithTime", { seconds: retryAfter })
          : t("contact.rateLimited");
        toast.error(rateLimitMessage);
        setSubmitState({ status: "rate-limited", message: rateLimitMessage });
        return;
      }

      const errorMessage = getApiErrorMessage(error, t("contact.errorToast"));
      toast.error(errorMessage);
      setSubmitState({ status: "error", message: errorMessage });
    }
  };

  return (
    <section id="contact" className="bg-[#0F1724] py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {t("contact.title")}
          </h2>
          <p className="mt-4 text-muted">
            {t("contact.subtitle")}
          </p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            {[
              { icon: Mail, label: siteConfig.contact.email },
              { icon: Phone, label: siteConfig.contact.phone },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-4 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-border"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky/10 text-sky">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="text-sm font-medium text-ink">{label}</span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4 rounded-3xl bg-surface p-7 shadow-sm ring-1 ring-border"
          >
            {/* Honeypot field: kept visually hidden for bots only */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">{t("contact.honeypotLabel")}</label>
              <input
                id="contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
              />
            </div>

            <Field
              label={t("contact.namePlaceholder")}
              name="name"
              autoComplete="name"
              register={register}
              error={errors.name}
              t={t}
            />
            <Field
              label={t("contact.emailPlaceholder")}
              name="email"
              type="email"
              autoComplete="email"
              register={register}
              error={errors.email}
              t={t}
            />
            <Field
              label={t("contact.subjectPlaceholder")}
              name="subject"
              register={register}
              error={errors.subject}
              t={t}
            />

            <div>
              <label
                htmlFor="message"
                className="block text-sm font-medium text-ink"
              >
                {t("contact.messagePlaceholder")}
              </label>
              <textarea
                id="message"
                rows={5}
                {...register("message")}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
                className="mt-1 w-full rounded-xl border border-border bg-[#0B0F17] px-4 py-3 text-sm text-ink outline-none focus:border-sky focus:ring-2 focus:ring-sky/20"
              />
              {errors.message && (
                <p id="contact-message-error" className="mt-1 text-xs text-red-400">
                  {t(errors.message.message, { defaultValue: errors.message.message })}
                </p>
              )}
            </div>

            {submitState.status === "success" && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-xl border border-sky/30 bg-sky/10 px-4 py-3 text-sm text-sky"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitState.message}</span>
              </p>
            )}

            {(submitState.status === "error" || submitState.status === "rate-limited") && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitState.message}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-sky px-6 py-3 font-semibold text-bg transition hover:bg-electric disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t("contact.sending") : t("contact.sendBtn")}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function Field({ label, name, type = "text", autoComplete, register, error, t }) {
  const errorId = `contact-${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={name}
        type={type}
        autoComplete={autoComplete}
        {...register(name)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="mt-1 w-full rounded-xl border border-border bg-[#0B0F17] px-4 py-3 text-sm text-ink outline-none focus:border-sky focus:ring-2 focus:ring-sky/20"
      />
      {error && (
        <p id={errorId} className="mt-1 text-xs text-red-400">
          {t ? t(error.message, { defaultValue: error.message }) : error.message}
        </p>
      )}
    </div>
  );
}
