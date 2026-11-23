import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function SectionHeader({ title, to }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-space-md">
      <h2 className="text-headline-sm text-on-surface">{title}</h2>
      <Link to={to} className="shrink-0 rounded text-label-md text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{t("dashboard.section.viewAll")}</Link>
    </div>
  );
}
