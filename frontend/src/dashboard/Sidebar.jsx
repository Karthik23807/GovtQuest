import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dashboardNavItems } from "../config/dashboardNav";
import { useAuth } from "../context/AuthContext";
import { getVisibleDashboardNavItems } from "./admin eligibility/adminEligibilityState.js";
import Icon from "./Icon";
import "../styles/sidebar.css";

const navItemClass = ({ isActive }) => [
  "sidebar__item",
  isActive ? "sidebar__item--active" : "sidebar__item--inactive",
].join(" ");

export default function Sidebar({ isOpen, onClose, onLogout, closeButtonRef }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const visibleItems = getVisibleDashboardNavItems(dashboardNavItems, user);

  return (
    <aside id="dashboard-sidebar" className={`sidebar ${isOpen ? "sidebar--open" : "sidebar--closed"}`}>
      <div className="sidebar__mobile-header">
        <span className="sidebar__heading">{t("dashboard.navigation")}</span>
        <button ref={closeButtonRef} type="button" className="sidebar__close-button" onClick={onClose} aria-label={t("dashboard.header.closeNavigation")}>
          <Icon name="close" />
        </button>
      </div>
      <nav className="sidebar__nav" aria-label={t("dashboard.navigation")}>
        {visibleItems.map(({ to, labelKey, icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={navItemClass}
            onClick={onClose}
          >
            <Icon name={icon} />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
        <button type="button" className="sidebar__logout" onClick={onLogout}>
          <Icon name="logout" />
          <span>{t("dashboard.nav.logout")}</span>
        </button>
      </nav>
    </aside>
  );
}
