import PublicOnlyRoute from "../components/PublicOnlyRoute";
import AdminRoute from "../components/AdminRoute";
import AuthExperience from "../components/AuthExperience";
import Home from "../pages/Home";
import VerifyEmail from "../pages/VerifyEmail";
import Exams from "../pages/Exams";
import Notifications from "../pages/Notifications";
import Eligibility from "../pages/Eligibility";
import Preparation from "../pages/Preparation";
import Updates from "../pages/Updates";
import CareerGuidance from "../pages/CareerGuidance";
import ForgotPassword from "../pages/ForgotPassword";
import VerifyResetOtp from "../pages/VerifyResetOtp";
import ResetPassword from "../pages/ResetPassword";
import NotFound from "../pages/NotFound";
import {
  AdminEligibilityPage,
  DashboardHome,
  DashboardLayout,
  DashboardPlaceholder,
  EligibilityCheckerPage,
} from "../dashboard";

const publicOnly = (element) => <PublicOnlyRoute>{element}</PublicOnlyRoute>;

// Login, signup and password-recovery pages (only for logged-out users)
const publicOnlyPages = [
  { path: "/login", element: <AuthExperience /> },
  { path: "/signup", element: <AuthExperience /> },
  { path: "/verify-email", element: <VerifyEmail /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/verify-reset-otp", element: <VerifyResetOtp /> },
  { path: "/reset-password", element: <ResetPassword /> },
];

// Pages inside /dashboard
const dashboardPlaceholderPages = [
  { path: "notifications", titleKey: "dashboard.nav.notifications" },
  { path: "study-material", titleKey: "dashboard.nav.studyMaterial" },
  { path: "saved-exams", titleKey: "dashboard.nav.savedExams" },
  { path: "exam-calendar", titleKey: "dashboard.stat.examCalendar.title" },
  { path: "roadmap", titleKey: "dashboard.nav.roadmap" },
  { path: "profile", titleKey: "dashboard.nav.profile" },
  { path: "settings", titleKey: "dashboard.nav.settings" },
  { path: "search", titleKey: "dashboard.search.results" },
];

export const publicRoutes = [
  { path: "/", element: <Home /> },
  ...publicOnlyPages.map(({ path, element }) => ({
    path,
    element: publicOnly(element),
  })),
];

export const protectedRoutes = [
  {
    path: "/dashboard",
    element: <DashboardLayout />,
    children: [
      { index: true, element: <DashboardHome /> },
      { path: "eligibility", element: <EligibilityCheckerPage /> },
      {
        path: "admin/eligibility",
        element: (
          <AdminRoute>
            <AdminEligibilityPage />
          </AdminRoute>
        ),
      },
      ...dashboardPlaceholderPages.map(({ path, titleKey }) => ({
        path,
        element: <DashboardPlaceholder titleKey={titleKey} />,
      })),
      { path: "*", element: <NotFound embedded /> },
    ],
  },
  { path: "/exams", element: <Exams /> },
  { path: "/notifications", element: <Notifications /> },
  { path: "/eligibility", element: <Eligibility /> },
  { path: "/preparation", element: <Preparation /> },
  { path: "/updates", element: <Updates /> },
  { path: "/career-guidance", element: <CareerGuidance /> },
];
