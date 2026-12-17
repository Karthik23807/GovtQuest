import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../styles/section-header.css";

export default function SectionHeader({ title, to }) {
  const { t } = useTranslation();
  return (
    <div className="section-header">
      <h2 className="section-header__title">{title}</h2>
      <Link to={to} className="section-header__link">{t("dashboard.section.viewAll")}</Link>
    </div>
  );
}
