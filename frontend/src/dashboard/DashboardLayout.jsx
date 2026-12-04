import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import DashboardHeader from "./DashboardHeader";
import Sidebar from "./Sidebar";
import useDashboardData from "./useDashboardData";

export default function DashboardLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerState, setDrawerState] = useState(() => ({ isOpen: false, locationKey: location.key }));
  const menuButtonRef = useRef(null);
  const wasDrawerOpenRef = useRef(false);
  const { logout } = useAuth();
  const dashboardState = useDashboardData();
  const isDrawerOpen = drawerState.isOpen && drawerState.locationKey === location.key;

  useEffect(() => {
    document.title = t("dashboard.pageTitle");
  }, [t]);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDrawerState((current) => ({ ...current, isOpen: false }));
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (isDrawerOpen) {
      wasDrawerOpenRef.current = true;
      return;
    }
    if (wasDrawerOpenRef.current) {
      menuButtonRef.current?.focus();
      wasDrawerOpenRef.current = false;
    }
  }, [isDrawerOpen]);

  const closeDrawer = () => setDrawerState({ isOpen: false, locationKey: location.key });
  const handleLogout = () => {
    logout();
    closeDrawer();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface font-sans text-on-surface">
      <DashboardHeader isMenuOpen={isDrawerOpen} menuButtonRef={menuButtonRef} onMenuToggle={() => setDrawerState({ isOpen: !isDrawerOpen, locationKey: location.key })} unreadCount={dashboardState.data?.unreadNotifications ?? 0} />
      <div className={`fixed inset-0 z-40 bg-surface-container-lowest/80 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${isDrawerOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden="true" onClick={closeDrawer} />
      <div className="flex min-h-screen pt-16">
        <Sidebar isOpen={isDrawerOpen} onClose={closeDrawer} onLogout={handleLogout} />
        <main id="dashboard-content" className="min-w-0 flex-1 px-4 py-6 lg:px-margin lg:py-8">
          <div className="mx-auto w-full max-w-6xl"><Outlet context={dashboardState} /></div>
        </main>
      </div>
    </div>
  );
}
