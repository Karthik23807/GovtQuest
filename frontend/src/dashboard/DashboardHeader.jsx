import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/siteConfig";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Icon from "./Icon";
import "../styles/dashboard-header.css";

export default function DashboardHeader({ isMenuOpen, menuButtonRef, onMenuToggle, unreadCount }) {
  const { t } = useTranslation();

  return (
    <header className="dashboard-header">
      <div className="dashboard-header__content">
        <div className="dashboard-header__brand-group">
          <button
            ref={menuButtonRef}
            type="button"
            className="dashboard-header__menu-button"
            aria-controls="dashboard-sidebar"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? t("dashboard.header.closeNavigation") : t("dashboard.header.openNavigation")}
            onClick={onMenuToggle}
          >
            <Icon name="menu" />
          </button>
          <Link to="/dashboard" className="dashboard-header__brand">
            <span className="dashboard-header__brand-mark" aria-hidden="true"><Icon name="school" className="dashboard-icon--18" /></span>
            <span className="dashboard-header__brand-name">{siteConfig.brand}</span>
          </Link>
        </div>
        <div className="dashboard-header__actions">
          <LanguageSwitcher />
          <NavLink to="/dashboard/notifications" className="dashboard-header__icon-link" aria-label={t("dashboard.header.notifications")}>
            <Icon name="notifications" />
            {unreadCount > 0 && <span className="dashboard-header__unread" aria-hidden="true" />}
          </NavLink>
          <NavLink to="/dashboard/profile" className="dashboard-header__profile" aria-label={t("dashboard.header.profile")}>
            <Icon name="person" className="dashboard-icon--18" />
          </NavLink>
        </div>
      </div>
    </header>
  );
}
