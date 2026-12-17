import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#home");
  const { isAuthenticated, user, logout } = useAuth();
  const displayName = user?.name?.trim() || user?.email || t("nav.accountFallback");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNav = (href) => {
    setActive(href);
    setOpen(false);
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: href } });
      return;
    }
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/", { replace: true });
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
          {navLinks.map((l) => (
            <li key={l.href}>
              <button
                onClick={() => handleNav(l.href)}
                className={`navbar__link ${
                  active === l.href ? "navbar__link--active" : "navbar__link--inactive"
                }`}
              >
                {t(l.key)}
              </button>
            </li>
          ))}
        </ul>

        <div className="navbar__desktop-actions">
          <LanguageSwitcher />
          {isAuthenticated ? (
            <>
              <span className="navbar__greeting">
                {t("nav.greeting", { name: displayName })}
              </span>
              <Link
                to="/dashboard"
                className="navbar__action navbar__action--dashboard"
              >
                <LayoutDashboard size={16} /> {t("nav.dashboard")}
              </Link>
              <button
                onClick={handleLogout}
                className="navbar__action navbar__action--logout"
              >
                <LogOut size={16} /> {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="navbar__action navbar__action--login"
              >
                {t("nav.login")} 
              </Link>
              <Link
                to="/signup"
                className="navbar__action navbar__action--signup"
              >
                {t("nav.signup")} 
              </Link>
            </>
          )}
        </div>

        <button
          className="navbar__menu-button"
          aria-label={t("nav.toggleMenu")} 
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="navbar__mobile-menu">
          <ul className="navbar__mobile-links">
            {navLinks.map((l) => (
              <li key={l.href}>
                <button
                  onClick={() => handleNav(l.href)}
                  className="navbar__mobile-link"
                >
                  {t(l.key)} {/* ✅ Now correctly maps to l.key */}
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
                <Link to="/dashboard" onClick={() => setOpen(false)} className="navbar__mobile-action navbar__mobile-action--dashboard">
                  <LayoutDashboard size={16} /> {t("nav.dashboard")}
                </Link>
                <button onClick={handleLogout} className="navbar__mobile-action navbar__mobile-action--logout">
                  <LogOut size={16} /> {t("nav.logout")}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="navbar__mobile-action navbar__mobile-action--login">
                  {t("nav.login")} 
                </Link>
                <Link to="/signup" onClick={() => setOpen(false)} className="navbar__mobile-action navbar__mobile-action--signup">
                  {t("nav.signup")} 
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
