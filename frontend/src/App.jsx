import { Routes, Route, useLocation } from "react-router-dom";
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

const protectedRoutes = [
  { path: "/exams", el: <Exams /> },
  { path: "/notifications", el: <Notifications /> },
  { path: "/eligibility", el: <Eligibility /> },
  { path: "/preparation", el: <Preparation /> },
  { path: "/updates", el: <Updates /> },
  { path: "/career-guidance", el: <CareerGuidance /> },
];

export default function App() {
  const location = useLocation();
  const isAuthPage = [
    "/login", "/signup", "/verify-email", "/forgot-password", "/verify-reset-otp", "/reset-password",
  ].includes(location.pathname);
  const isDashboardPage = location.pathname.startsWith("/dashboard");
  const showNavbar = !isAuthPage && !isDashboardPage;

  return (
    <div className="flex min-h-screen flex-col">
      {showNavbar && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<PublicOnlyRoute><AuthExperience /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute><AuthExperience /></PublicOnlyRoute>} />
          <Route path="/verify-email" element={<PublicOnlyRoute><VerifyEmail /></PublicOnlyRoute>} />
          <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
          <Route path="/verify-reset-otp" element={<PublicOnlyRoute><VerifyResetOtp /></PublicOnlyRoute>} />
          <Route path="/reset-password" element={<PublicOnlyRoute><ResetPassword /></PublicOnlyRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<DashboardHome />} />
            <Route path="notifications" element={<DashboardPlaceholder titleKey="dashboard.nav.notifications" />} />
            <Route path="eligibility" element={<DashboardPlaceholder titleKey="dashboard.nav.eligibility" />} />
            <Route path="study-material" element={<DashboardPlaceholder titleKey="dashboard.nav.studyMaterial" />} />
            <Route path="saved-exams" element={<DashboardPlaceholder titleKey="dashboard.nav.savedExams" />} />
            <Route path="exam-calendar" element={<DashboardPlaceholder titleKey="dashboard.stat.examCalendar.title" />} />
            <Route path="profile" element={<DashboardPlaceholder titleKey="dashboard.nav.profile" />} />
            <Route path="settings" element={<DashboardPlaceholder titleKey="dashboard.nav.settings" />} />
            <Route path="search" element={<DashboardPlaceholder titleKey="dashboard.search.results" />} />
            <Route path="*" element={<NotFound embedded />} />
          </Route>
          {protectedRoutes.map((r) => (
            <Route
              key={r.path}
              path={r.path}
              element={<ProtectedRoute>{r.el}</ProtectedRoute>}
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {!isAuthPage && !isDashboardPage && <Footer />}
    </div>
  );
}
