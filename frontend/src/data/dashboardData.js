/**
 * @typedef {"primary" | "secondary"} ExamAccent
 */

/**
 * @typedef {{ id: string, text: string }} DashboardTickerItem
 * @typedef {{ savedExams: number | null, examCalendar: number | null, studyMaterial: number | null, eligibility: number | null }} DashboardStats
 * @typedef {{ id: string, shortName: string, title: string, examDate: string, accent: ExamAccent }} UpcomingExam
 * @typedef {{ id: string, title: string, summary: string, status: "new" | "soon" | "info" }} DashboardNotification
 * @typedef {{ user: { name: string }, ticker: DashboardTickerItem[], unreadNotifications: number, stats: DashboardStats, upcomingExams: UpcomingExam[], notifications: DashboardNotification[] }} DashboardData
 */

function futureIsoDate(daysFromToday) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

/** @type {DashboardData} */
export const mockDashboardData = {
  user: { name: "Aspirant" },
  ticker: [
    { id: "tnpsc-group-4", text: "TNPSC Group 4 notification released" },
    { id: "applications-open", text: "Applications are now open" },
    { id: "upsc-admit-card", text: "UPSC Civil Services admit card is available" },
  ],
  unreadNotifications: 2,
  stats: { savedExams: 5, examCalendar: 3, studyMaterial: 12, eligibility: null },
  upcomingExams: [
    { id: "upsc-cse-prelims", shortName: "UPSC", title: "Civil Services Prelims", examDate: futureIsoDate(45), accent: "primary" },
    { id: "ssc-cgl-tier-one", shortName: "SSC", title: "CGL Tier-I Examination", examDate: futureIsoDate(93), accent: "secondary" },
  ],
  notifications: [
    { id: "tnpsc-group-4-notification", title: "TNPSC Group 4 Notification", summary: "Total vacancies: 6,244 posts. Last date to apply is approaching.", status: "new" },
    { id: "ibps-rrb-notification", title: "IBPS RRB PO & Clerk Notification", summary: "Application window opens soon for regional banks.", status: "soon" },
  ],
};
