import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dashboardNavItems } from "../config/dashboardNav";
import Icon from "./Icon";
import "../styles/sidebar.css";

const navItemClass = ({ isActive }) => [
  "sidebar__item",
  isActive ? "sidebar__item--active" : "sidebar__item--inactive",
].join(" ");

export default function Sidebar({ isOpen, onClose, onLogout }) {
  const { t } = useTranslation();

  return (
    <aside id="dashboard-sidebar" className={`sidebar ${isOpen ? "sidebar--open" : "sidebar--closed"}`}>
      <div className="sidebar__mobile-header">
        <span className="sidebar__heading">{t("dashboard.navigation")}</span>
        <button type="button" className="sidebar__close-button" onClick={onClose} aria-label={t("dashboard.header.closeNavigation")}>
          <Icon name="close" />
        </button>
      </div>
      <nav className="sidebar__nav" aria-label={t("dashboard.navigation")}>
        {dashboardNavItems.map((item) => (
          <NavLink key={item.key} to={item.path} className={navItemClass} onClick={onClose}>
            <Icon name={item.icon} />
            <span>{t(item.labelKey)}</span>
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
