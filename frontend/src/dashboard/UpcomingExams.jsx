import { useTranslation } from "react-i18next";
import ExamCard from "./ExamCard";
import SectionHeader from "./SectionHeader";

export default function UpcomingExams({ exams, locale }) {
  const { t } = useTranslation();
  return (
    <section className="flex min-w-0 flex-col gap-space-md" aria-labelledby="upcoming-exams-heading">
      <div id="upcoming-exams-heading"><SectionHeader title={t("dashboard.exam.title")} to="/dashboard/exam-calendar" /></div>
      {exams?.length ? (
        <div className="flex flex-col gap-space-sm">{exams.map((exam) => <ExamCard key={exam.id} exam={exam} locale={locale} />)}</div>
      ) : (
        <p className="rounded-lg border border-outline-variant/30 bg-surface-container-low p-space-md text-body-md text-on-surface-variant">{t("dashboard.empty.exams")}</p>
      )}
    </section>
  );
}
