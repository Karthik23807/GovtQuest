import { useLocation, useRoutes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";
import Home from "./pages/Home";
import AuthExperience from "./components/AuthExperience";
import VerifyEmail from "./pages/VerifyEmail";
import Exams from "./pages/Exams";
import Notifications from "./pages/Notifications";
import Eligibility from "./pages/Eligibility";
import Preparation from "./pages/Preparation";
import Updates from "./pages/Updates";
import CareerGuidance from "./pages/CareerGuidance";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyResetOtp from "./pages/VerifyResetOtp";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import {
  DashboardHome,
  DashboardLayout,
  DashboardPlaceholder,
} from "./dashboard";
import "./styles/app.css";

/* ---------- Route wrappers ---------- */
const publicOnly = (element) => <PublicOnlyRoute>{element}</PublicOnlyRoute>;
const protect = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

/* ---------- Route config ---------- */

// Login, signup and password-recovery pages (only for logged-out users)
const publicOnlyPages = [
  { path: "/login", element: <AuthExperience /> },
  { path: "/signup", element: <AuthExperience /> },
  { path: "/verify-email", element: <VerifyEmail /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/verify-reset-otp", element: <VerifyResetOtp /> },
  { path: "/reset-password", element: <ResetPassword /> },
];

// Standalone pages that need login
const protectedPages = [
  { path: "/exams", element: <Exams /> },
  { path: "/notifications", element: <Notifications /> },
  { path: "/eligibility", element: <Eligibility /> },
  { path: "/preparation", element: <Preparation /> },
  { path: "/updates", element: <Updates /> },
  { path: "/career-guidance", element: <CareerGuidance /> },
];

// Pages inside /dashboard
const dashboardPages = [
  { path: "notifications", titleKey: "dashboard.nav.notifications" },
  { path: "eligibility", titleKey: "dashboard.nav.eligibility" },
  { path: "study-material", titleKey: "dashboard.nav.studyMaterial" },
  { path: "saved-exams", titleKey: "dashboard.nav.savedExams" },
  { path: "exam-calendar", titleKey: "dashboard.stat.examCalendar.title" },
  { path: "profile", titleKey: "dashboard.nav.profile" },
  { path: "settings", titleKey: "dashboard.nav.settings" },
  { path: "search", titleKey: "dashboard.search.results" },
];

const routes = [
  { path: "/", element: <Home /> },

  ...publicOnlyPages.map(({ path, element }) => ({
    path,
    element: publicOnly(element),
  })),

  {
    path: "/dashboard",
    element: protect(<DashboardLayout />),
    children: [
      { index: true, element: <DashboardHome /> },
      ...dashboardPages.map(({ path, titleKey }) => ({
        path,
        element: <DashboardPlaceholder titleKey={titleKey} />,
      })),
      { path: "*", element: <NotFound embedded /> },
    ],
  },

  ...protectedPages.map(({ path, element }) => ({
    path,
    element: protect(element),
  })),

  { path: "*", element: <NotFound /> },
];

/* ---------- App ---------- */
export default function App() {
  const location = useLocation();
  const element = useRoutes(routes);

  const isAuthPage = [
    "/login", "/signup", "/verify-email", "/forgot-password", "/verify-reset-otp", "/reset-password",
  ].includes(location.pathname);
  const isDashboardPage = location.pathname.startsWith("/dashboard");
  const showNavbar = !isAuthPage && !isDashboardPage;

  return (
    <div className="app-shell">
      {showNavbar && <Navbar />}
      <div className="app-shell__content">{element}</div>
      {!isAuthPage && !isDashboardPage && <Footer />}
    </div>
  );
}
