import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dashboardNavItems } from "../config/dashboardNav";
import Icon from "./Icon";

const navItemClass = ({ isActive }) => [
  "flex min-h-11 items-center gap-space-md rounded px-space-md py-space-md text-label-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
  isActive ? "bg-surface-container text-primary" : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
].join(" ");

export default function Sidebar({ isOpen, onClose, onLogout }) {
  const { t } = useTranslation();

  return (
    <aside id="dashboard-sidebar" className={`fixed inset-y-0 left-0 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col bg-surface-container-low pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-in-out lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:w-72 lg:max-w-none lg:translate-x-0 lg:pt-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-16 items-center justify-between px-gutter lg:hidden">
        <span className="text-headline-sm text-on-surface">{t("dashboard.navigation")}</span>
        <button type="button" className="flex h-12 w-12 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={onClose} aria-label={t("dashboard.header.closeNavigation")}>
          <Icon name="close" />
        </button>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-space-sm overflow-y-auto px-space-md py-space-md" aria-label={t("dashboard.navigation")}>
        {dashboardNavItems.map((item) => (
          <NavLink key={item.key} to={item.path} className={navItemClass} onClick={onClose}>
            <Icon name={item.icon} />
            <span>{t(item.labelKey)}</span>
          </NavLink>
        ))}
        <button type="button" className="mt-auto flex min-h-11 items-center gap-space-md rounded px-space-md py-space-md text-left text-label-lg text-danger transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger" onClick={onLogout}>
          <Icon name="logout" />
          <span>{t("dashboard.nav.logout")}</span>
        </button>
      </nav>
    </aside>
  );
}
