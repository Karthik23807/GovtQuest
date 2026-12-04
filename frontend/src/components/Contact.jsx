import { Mail, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import { siteConfig } from "../config/siteConfig";
import { contactSchema } from "../lib/validators";

export default function Contact() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema) });

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 800));
    // ✅ 3. Translated the toast message
    toast.success(t("contact.successToast")); 
    reset();
  };

  return (
    <section id="contact" className="bg-[#0F1724] py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          {/* ✅ 4. Translated Title & Subtitle */}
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
                  <Icon size={20} />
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
            {/* ✅ 5. Translated the Field Labels */}
            <Field
              label={t("contact.namePlaceholder")}
              name="name"
              register={register}
              error={errors.name}
              t={t}
            />
            <Field
              label={t("contact.emailPlaceholder")}
              name="email"
              type="email"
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
                {t("contact.messagePlaceholder")} {/* ✅ 6. Translated Textarea Label */}
              </label>
              <textarea
                id="message"
                rows={5}
                {...register("message")}
                aria-invalid={Boolean(errors.message)}
                className="mt-1 w-full rounded-xl border border-border bg-[#0B0F17] px-4 py-3 text-sm text-ink outline-none focus:border-sky focus:ring-2 focus:ring-sky/20"
              />
              {errors.message && (
                <p className="mt-1 text-xs text-red-500">
                  {t(errors.message.message, { defaultValue: errors.message.message })}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-sky px-6 py-3 font-semibold text-bg transition hover:bg-electric disabled:opacity-60"
            >
              {/* ✅ 7. Translated Submit Button */}
              {isSubmitting ? t("contact.sending") : t("contact.sendBtn")}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

// ✅ 8. Updated the Field component to accept `t` and translate validation errors dynamically
function Field({ label, name, type = "text", register, error, t }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={name}
        type={type}
        {...register(name)}
        aria-invalid={Boolean(error)}
        className="mt-1 w-full rounded-xl border border-border bg-[#0B0F17] px-4 py-3 text-sm text-ink outline-none focus:border-sky focus:ring-2 focus:ring-sky/20"
      />
      {error && (
        <p className="mt-1 text-xs text-red-500">
          {/* If the error is a known zod string, we translate it. Otherwise show it as is. */}
          {t ? t(error.message, { defaultValue: error.message }) : error.message}
        </p>
      )}
    </div>
  );
}