import { useTranslation } from "react-i18next";
import ExamCard from "./ExamCard";
import SectionHeader from "./SectionHeader";
import "../styles/upcoming-exams.css";

export default function UpcomingExams({ exams, locale }) {
  const { t } = useTranslation();
  return (
    <section className="upcoming-exams" aria-labelledby="upcoming-exams-heading">
      <div id="upcoming-exams-heading"><SectionHeader title={t("dashboard.exam.title")} to="/dashboard/exam-calendar" /></div>
      {exams?.length ? (
        <div className="upcoming-exams__list">{exams.map((exam) => <ExamCard key={exam.id} exam={exam} locale={locale} />)}</div>
      ) : (
        <p className="upcoming-exams__empty">{t("dashboard.empty.exams")}</p>
      )}
    </section>
  );
}
