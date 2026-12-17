/**
 * @typedef {"primary" | "secondary"} ExamAccent
 */

/**
 * @typedef {{ id: string, text?: string, textKey?: string }} DashboardTickerItem
 * @typedef {{ savedExams: number | null, examCalendar: number | null, studyMaterial: number | null, eligibility: number | null }} DashboardStats
 * @typedef {{ id: string, shortName: string, title: string, examDate: string, accent: ExamAccent }} UpcomingExam
 * @typedef {{ id: string, title: string, summary: string, status: "new" | "soon" | "info" }} DashboardNotification
 * @typedef {{ user: { name: string }, ticker: DashboardTickerItem[], unreadNotifications: number, stats: DashboardStats, upcomingExams: UpcomingExam[], notifications: DashboardNotification[] }} DashboardData
 */

/** @type {DashboardData} */
export const mockDashboardData = {
  user: { name: "Aspirant" },
  ticker: [
    { id: "tnpsc-group-4", textKey: "dashboard.ticker.items.tnpscGroup4" },
    {
      id: "applications-open",
      textKey: "dashboard.ticker.items.applicationsOpen",
    },
    { id: "upsc-admit-card", textKey: "dashboard.ticker.items.upscAdmitCard" },
  ],
  unreadNotifications: 2,
  stats: {
    savedExams: 5,
    examCalendar: 3,
    studyMaterial: 12,
    eligibility: null,
  },
  upcomingExams: [],
  notifications: [],
};
