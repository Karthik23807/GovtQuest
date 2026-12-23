import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next"; 
import { navLinks } from "../data/navigation";
import { siteConfig } from "../config/siteConfig";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "./LanguageSwitcher";
import "../styles/navbar.css";

export default function Navbar() {
  const { t } = useTranslation(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuState, setMenuState] = useState(() => ({
    isOpen: false,
    locationKey: location.key,
  }));
  const [active, setActive] = useState("#home");
  const isLoggingOutRef = useRef(false);
  const { isAuthenticated, user, logout } = useAuth();
  const displayName = user?.name?.trim() || user?.email || t("nav.accountFallback");
  const open = menuState.isOpen && menuState.locationKey === location.key;

  const closeMenu = () => setMenuState({ isOpen: false, locationKey: location.key });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuState((current) => ({ ...current, isOpen: false }));
      }
    };
    const mediaQuery = window.matchMedia("(min-width: 64rem)");
    const onBreakpointChange = (event) => {
      if (event.matches) {
        setMenuState((current) => ({ ...current, isOpen: false }));
      }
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
  }, [open]);

  const handleNav = (href) => {
    setActive(href);
    closeMenu();
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: href } });
      return;
    }
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleLogout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logout();
      closeMenu();
      navigate("/", { replace: true });
    } finally {
      isLoggingOutRef.current = false;
    }
  };

  return (
    <header
      className={`navbar ${
        scrolled ? "navbar--scrolled" : "navbar--top"
      }`}
    >
      <nav className="navbar__content" aria-label={t("nav.mainAriaLabel")}>
        <Link to="/" className="navbar__brand" onClick={() => handleNav("#home")}>
          <span className="navbar__brand-mark">
            <GraduationCap size={22} />
          </span>
          <span className="navbar__brand-name">{siteConfig.brand}</span>
        </Link>

        <ul className="navbar__links">
          {navLinks.map((l) => {
            const isActiveSection = location.pathname === "/" && active === l.href;
            return (
              <li key={l.href}>
                <button
                  type="button"
                  onClick={() => handleNav(l.href)}
                  aria-current={isActiveSection ? "location" : undefined}
                  className={`navbar__link ${
                    isActiveSection ? "navbar__link--active" : "navbar__link--inactive"
                  }`}
                >
                  {t(l.key)}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="navbar__desktop-actions">
          <LanguageSwitcher />
          {isAuthenticated ? (
            <>
              <span className="navbar__greeting">
                {t("nav.greeting", { name: displayName })}
              </span>
              <NavLink
                to="/dashboard"
                className="navbar__action navbar__action--dashboard"
              >
                <LayoutDashboard size={16} aria-hidden="true" /> {t("nav.dashboard")}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="navbar__action navbar__action--logout"
              >
                <LogOut size={16} aria-hidden="true" /> {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="navbar__action navbar__action--login"
              >
                {t("nav.login")}
              </NavLink>
              <NavLink
                to="/signup"
                className="navbar__action navbar__action--signup"
              >
                {t("nav.signup")}
              </NavLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="navbar__menu-button"
          aria-controls="navbar-mobile-menu"
          aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
          aria-expanded={open}
          onClick={() => setMenuState({ isOpen: !open, locationKey: location.key })}
        >
          {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </nav>

      {open && (
        <>
          <div
            className="navbar__backdrop"
            aria-hidden="true"
            onClick={closeMenu}
          />
          <div id="navbar-mobile-menu" className="navbar__mobile-menu">
            <ul className="navbar__mobile-links">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <button
                    type="button"
                    onClick={() => handleNav(l.href)}
                    className="navbar__mobile-link"
                  >
                    {t(l.key)}
                  </button>
                </li>
              ))}
            </ul>

            <div className="navbar__mobile-language">
              <LanguageSwitcher />
            </div>

            <div className="navbar__mobile-actions">
              {isAuthenticated ? (
                <>
                  <NavLink to="/dashboard" onClick={closeMenu} className="navbar__mobile-action navbar__mobile-action--dashboard">
                    <LayoutDashboard size={16} aria-hidden="true" /> {t("nav.dashboard")}
                  </NavLink>
                  <button type="button" onClick={handleLogout} className="navbar__mobile-action navbar__mobile-action--logout">
                    <LogOut size={16} aria-hidden="true" /> {t("nav.logout")}
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" onClick={closeMenu} className="navbar__mobile-action navbar__mobile-action--login">
                    {t("nav.login")}
                  </NavLink>
                  <NavLink to="/signup" onClick={closeMenu} className="navbar__mobile-action navbar__mobile-action--signup">
                    {t("nav.signup")}
                  </NavLink>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
