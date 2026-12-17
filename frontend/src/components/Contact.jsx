import { useState } from "react";
import { AlertCircle, CheckCircle2, Mail, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/siteConfig";
import api, { getApiErrorMessage } from "../lib/axiosClient";
import { contactSchema } from "../lib/validators";
import "../styles/contact.css";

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
    <section id="contact" className="contact">
      <div className="contact__container">
        <div className="contact__intro">
          <h2 className="contact__title">
            {t("contact.title")}
          </h2>
          <p className="contact__subtitle">
            {t("contact.subtitle")}
          </p>
        </div>

        <div className="contact__content">
          <div className="contact__details">
            {[
              { icon: Mail, label: siteConfig.contact.email },
              { icon: Phone, label: siteConfig.contact.phone },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="contact__detail"
              >
                <span className="contact__detail-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="contact__detail-label">{label}</span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="contact__form"
          >
            {/* Honeypot field: kept visually hidden for bots only */}
            <div className="contact__honeypot" aria-hidden="true">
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
                className="contact__label"
              >
                {t("contact.messagePlaceholder")}
              </label>
              <textarea
                id="message"
                rows={5}
                {...register("message")}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
                className="contact__input"
              />
              {errors.message && (
                <p id="contact-message-error" className="contact__error">
                  {t(errors.message.message, { defaultValue: errors.message.message })}
                </p>
              )}
            </div>

            {submitState.status === "success" && (
              <p
                role="status"
                className="contact__alert contact__alert--success"
              >
                <CheckCircle2 size={18} className="contact__alert-icon" aria-hidden="true" />
                <span>{submitState.message}</span>
              </p>
            )}

            {(submitState.status === "error" || submitState.status === "rate-limited") && (
              <p
                role="alert"
                className="contact__alert contact__alert--error"
              >
                <AlertCircle size={18} className="contact__alert-icon" aria-hidden="true" />
                <span>{submitState.message}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="contact__submit"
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
      <label htmlFor={name} className="contact__label">
        {label}
      </label>
      <input
        id={name}
        type={type}
        autoComplete={autoComplete}
        {...register(name)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="contact__input"
      />
      {error && (
        <p id={errorId} className="contact__error">
          {t ? t(error.message, { defaultValue: error.message }) : error.message}
        </p>
      )}
    </div>
  );
}
