import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import DashboardHeader from "./DashboardHeader";
import Sidebar from "./Sidebar";
import useDashboardData from "./useDashboardData";
import "../styles/dashboard-layout.css";

export default function DashboardLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerState, setDrawerState] = useState(() => ({
    isOpen: false,
    locationKey: location.key,
  }));
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasDrawerOpenRef = useRef(false);
  const isLoggingOutRef = useRef(false);
  const { logout } = useAuth();
  const dashboardState = useDashboardData();
  const isDrawerOpen =
    drawerState.isOpen && drawerState.locationKey === location.key;

  useEffect(() => {
    document.title = t("dashboard.pageTitle");
  }, [t]);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape")
        setDrawerState((current) => ({ ...current, isOpen: false }));
    };
    const mediaQuery = window.matchMedia("(min-width: 64rem)");
    const onBreakpointChange = (event) => {
      if (event.matches)
        setDrawerState((current) => ({ ...current, isOpen: false }));
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    mediaQuery.addEventListener("change", onBreakpointChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      mediaQuery.removeEventListener("change", onBreakpointChange);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (isDrawerOpen) {
      wasDrawerOpenRef.current = true;
      closeButtonRef.current?.focus({ preventScroll: true });
      return;
    }
    if (wasDrawerOpenRef.current) {
      menuButtonRef.current?.focus();
      wasDrawerOpenRef.current = false;
    }
  }, [isDrawerOpen]);

  const closeDrawer = () =>
    setDrawerState({ isOpen: false, locationKey: location.key });
  const handleLogout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logout();
      closeDrawer();
      navigate("/", { replace: true });
    } finally {
      isLoggingOutRef.current = false;
    }
  };

  return (
    <div className="dashboard-layout">
      <DashboardHeader
        isMenuOpen={isDrawerOpen}
        menuButtonRef={menuButtonRef}
        onMenuToggle={() =>
          setDrawerState({ isOpen: !isDrawerOpen, locationKey: location.key })
        }
        unreadCount={dashboardState.data?.unreadNotifications ?? 0}
      />
      <div
        className={`dashboard-layout__backdrop ${isDrawerOpen ? "dashboard-layout__backdrop--open" : "dashboard-layout__backdrop--closed"}`}
        aria-hidden="true"
        onClick={closeDrawer}
      />
      <div className="dashboard-layout__body">
        <Sidebar
          isOpen={isDrawerOpen}
          onClose={closeDrawer}
          onLogout={handleLogout}
          closeButtonRef={closeButtonRef}
        />
        <main id="dashboard-content" className="dashboard-layout__content">
          <div className="dashboard-layout__content-inner">
            <Outlet context={dashboardState} />
          </div>
        </main>
      </div>
    </div>
  );
}
