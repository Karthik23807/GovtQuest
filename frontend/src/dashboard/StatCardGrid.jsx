import { useTranslation } from "react-i18next";
import StatCard from "./StatCard";
import "../styles/stat-card-grid.css";

const statCards = [
  {
    dataKey: "savedExams",
    icon: "bookmark",
    to: "/dashboard/saved-exams",
    tone: "primary",
    titleKey: "dashboard.stat.savedExams.title",
    subtitleKey: "dashboard.stat.savedExams.subtitle",
  },
  {
    dataKey: "examCalendar",
    icon: "calendar_month",
    to: "/dashboard/exam-calendar",
    tone: "secondary",
    titleKey: "dashboard.stat.examCalendar.title",
    subtitleKey: "dashboard.stat.examCalendar.subtitle",
  },
  {
    dataKey: "studyMaterial",
    icon: "menu_book",
    to: "/dashboard/study-material",
    tone: "tertiary",
    titleKey: "dashboard.stat.studyMaterial.title",
    subtitleKey: "dashboard.stat.studyMaterial.subtitle",
  },
  {
    dataKey: "eligibility",
    icon: "fact_check",
    to: "/dashboard/eligibility",
    tone: "primaryFixed",
    titleKey: "dashboard.stat.eligibility.title",
    subtitleKey: "dashboard.stat.eligibility.subtitle",
  },
];

export default function StatCardGrid({ stats }) {
  const { t } = useTranslation();
  return (
    <section
      className="stat-card-grid"
      aria-label={t("dashboard.statsLabel")}
    >
      {statCards.map((card) => (
        <StatCard
          key={card.dataKey}
          count={stats?.[card.dataKey]}
          icon={card.icon}
          subtitle={t(card.subtitleKey)}
          title={t(card.titleKey)}
          to={card.to}
          tone={card.tone}
        />
      ))}
    </section>
  );
}
