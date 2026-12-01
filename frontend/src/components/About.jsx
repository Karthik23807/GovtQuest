import { Target, Eye } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ 1. Imported
import secretariatImage from "../assets/backgrounds/images/Tamil Nadu Secretariat at Sunset.png";

export default function About() {
  const { t } = useTranslation(); // ✅ 2. Initialized

  return (
    <section id="about" className="bg-bg py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          
          {/* ✅ 3. Translated Title */}
          <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {t("about.title")}
          </h2>
          
          {/* ✅ 4. Translated Description */}
          <p className="mt-4 text-muted">
            {t("about.description")}
          </p>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          {/* If your image is missing, this gives a dark placeholder instead of a broken icon */}
          <img
            src={secretariatImage}
            alt="Government institution building"
            loading="lazy"
            className="h-full min-h-[300px] w-full rounded-3xl bg-surface object-cover shadow-xl ring-1 ring-border"
          />

          <div className="grid gap-6">
            <article className="rounded-3xl bg-surface p-8 shadow-sm ring-1 ring-border">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/10 text-sky">
                <Target size={24} />
              </span>
              {/* ✅ 5. Translated Mission */}
              <h3 className="mt-4 font-display text-xl font-bold text-ink">
                {t("about.missionTitle")}
              </h3>
              <p className="mt-2 text-muted">
                {t("about.missionDesc")}
              </p>
            </article>

            <article className="rounded-3xl bg-surface p-8 shadow-sm ring-1 ring-border">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold">
                <Eye size={24} />
              </span>
              {/* ✅ 6. Translated Vision */}
              <h3 className="mt-4 font-display text-xl font-bold text-ink">
                {t("about.visionTitle")}
              </h3>
              <p className="mt-2 text-muted">
                {t("about.visionDesc")}
              </p>
            </article>

            {/* ✅ 7. Translated Button */}
            <a
              href="#what-we-do"
              className="inline-flex w-fit rounded-full bg-sky px-6 py-3 font-semibold text-bg transition hover:bg-electric"
            >
              {t("about.learnMoreBtn")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}