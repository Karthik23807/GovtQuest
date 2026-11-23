import { useTranslation } from "react-i18next";
import Icon from "./Icon";
import SearchBar from "./SearchBar";

export default function WelcomeCard({ name }) {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-space-md rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-lg" aria-labelledby="dashboard-welcome-heading">
      <div className="flex items-center justify-between gap-space-md">
        <div className="min-w-0">
          <p className="text-body-sm text-on-surface-variant">{t("dashboard.welcome.caption")}</p>
          <h1 id="dashboard-welcome-heading" className="mt-space-xs truncate text-headline-md text-on-surface">{t("dashboard.welcome.heading", { name: name || t("dashboard.welcome.fallbackName") })}</h1>
        </div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-surface-container-highest text-primary" aria-hidden="true"><Icon name="verified" className="text-2xl" /></span>
      </div>
      <SearchBar />
    </section>
  );
}
