import { useLocation, useRoutes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";
import { protectedRoutes, publicRoutes } from "./routes/routes";
import "./styles/app.css";

/* ---------- Route config ---------- */
const routes = [
  ...publicRoutes,
  { element: <ProtectedRoute />, children: protectedRoutes },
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
