export const dashboardNavItems = [
  {
    to: "/dashboard",
    labelKey: "dashboard.nav.home",
    icon: "home",
    end: true,
  },
  {
    to: "/dashboard/notifications",
    labelKey: "dashboard.nav.notifications",
    icon: "notifications",
  },
  {
    to: "/dashboard/eligibility",
    labelKey: "dashboard.nav.eligibility",
    icon: "fact_check",
  },
  {
    to: "/dashboard/admin/eligibility",
    labelKey: "dashboard.nav.adminEligibility",
    icon: "admin_panel_settings",
    requiresAdmin: true,
  },
  {
    to: "/dashboard/study-material",
    labelKey: "dashboard.nav.studyMaterial",
    icon: "menu_book",
  },
  {
    to: "/dashboard/saved-exams",
    labelKey: "dashboard.nav.savedExams",
    icon: "bookmark",
  },
  {
    to: "/dashboard/roadmap",
    labelKey: "dashboard.nav.roadmap",
    icon: "route",
  },
  {
    to: "/dashboard/profile",
    labelKey: "dashboard.nav.profile",
    icon: "person",
  },
  {
    to: "/dashboard/settings",
    labelKey: "dashboard.nav.settings",
    icon: "settings",
  },
];
