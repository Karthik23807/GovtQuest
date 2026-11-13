import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import AuthExperience from "./components/AuthExperience";
import VerifyEmail from "./pages/VerifyEmail";
import Exams from "./pages/Exams";
import Notifications from "./pages/Notifications";
import Eligibility from "./pages/Eligibility";
import Preparation from "./pages/Preparation";
import Updates from "./pages/Updates";
import CareerGuidance from "./pages/CareerGuidance";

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
  const isAuthPage = ["/login", "/signup", "/verify-email"].includes(location.pathname);
  const showNavbar = !isAuthPage || ["/login", "/signup"].includes(location.pathname);

  return (
    <div className="flex min-h-screen flex-col">
      {showNavbar && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<AuthExperience />} />
          <Route path="/signup" element={<AuthExperience />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          {protectedRoutes.map((r) => (
            <Route
              key={r.path}
              path={r.path}
              element={<ProtectedRoute>{r.el}</ProtectedRoute>}
            />
          ))}
        </Routes>
      </div>
      {!isAuthPage && <Footer />}
    </div>
  );
}
