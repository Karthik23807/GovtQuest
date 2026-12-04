import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/siteConfig";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Icon from "./Icon";

export default function DashboardHeader({ isMenuOpen, menuButtonRef, onMenuToggle, unreadCount }) {
  const { t } = useTranslation();

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-surface/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between px-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-space-sm">
          <button ref={menuButtonRef} type="button" className="flex h-12 w-12 shrink-0 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden" aria-controls="dashboard-sidebar" aria-expanded={isMenuOpen} aria-label={t("dashboard.header.openNavigation")} onClick={onMenuToggle}>
            <Icon name="menu" />
          </button>
          <Link to="/dashboard" className="flex min-w-0 items-center gap-space-sm rounded text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-primary text-on-primary" aria-hidden="true"><Icon name="school" className="text-[18px]" /></span>
            <span className="truncate text-headline-sm uppercase tracking-[0.12em]">{siteConfig.brand}</span>
          </Link>
        </div>
        <div className="flex items-center gap-space-xs">
          <LanguageSwitcher />
          <Link to="/dashboard/notifications" className="relative flex h-12 w-12 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={t("dashboard.header.notifications")}>
            <Icon name="notifications" />
            {unreadCount > 0 && <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-secondary ring-2 ring-surface" aria-hidden="true" />}
          </Link>
          <Link to="/dashboard/profile" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed" aria-label={t("dashboard.header.profile")}>
            <Icon name="person" className="text-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
