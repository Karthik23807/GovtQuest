import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export default function DashboardPlaceholder({ titleKey }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q");
  return (
    <section className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-xl" aria-labelledby="dashboard-placeholder-heading">
      <h1 id="dashboard-placeholder-heading" className="text-headline-md text-on-surface">{t(titleKey)}</h1>
      <p className="mt-space-sm text-body-md text-on-surface-variant">{query ? t("dashboard.search.query", { query }) : t("dashboard.placeholder.description")}</p>
    </section>
  );
}
