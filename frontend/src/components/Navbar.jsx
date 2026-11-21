import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next"; 
import { navLinks } from "../data/navigation";
import { siteConfig } from "../config/siteConfig";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "./LanguageSwitcher";

export default function Navbar() {
  const { t } = useTranslation(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#home");
  const { isAuthenticated, user, logout } = useAuth();
  const displayName = user?.name?.trim() || user?.email || "Account";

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
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-navy/95 backdrop-blur shadow-lg" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8" aria-label="Main">
        <Link to="/" className="flex items-center gap-2 text-white" onClick={() => handleNav("#home")}>
          <span className="grid place-items-center rounded-xl bg-gold p-1.5 text-navy">
            <GraduationCap size={22} />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">{siteConfig.brand}</span>
        </Link>

        <ul className="hidden items-center gap-8 lg:flex">
          {navLinks.map((l) => (
            <li key={l.href}>
              <button
                onClick={() => handleNav(l.href)}
                className={`text-sm font-medium transition-colors ${
                  active === l.href ? "text-gold" : "text-white/80 hover:text-white"
                }`}
              >
                {t(l.key)} {/* ✅ Now correctly maps to l.key */}
              </button>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />

          <button 
            aria-label={t("nav.search")} 
            className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
          >
            
          </button>
          {isAuthenticated ? (
            <>
              <span className="text-sm text-white/80">
                {t("nav.greeting", { name: displayName })}
              </span>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-sky px-4 py-2 text-sm font-bold text-navy transition hover:bg-electric"
              >
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                <LogOut size={16} /> {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                {t("nav.login")} 
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-gold px-4 py-2 text-sm font-bold text-navy hover:bg-yellow-300"
              >
                {t("nav.signup")} 
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-white lg:hidden"
          aria-label={t("nav.toggleMenu")} 
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="bg-navy px-4 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col gap-4">
            {navLinks.map((l) => (
              <li key={l.href}>
                <button
                  onClick={() => handleNav(l.href)}
                  className="w-full text-left text-base font-medium text-white/90"
                >
                  {t(l.key)} {/* ✅ Now correctly maps to l.key */}
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-start">
            <LanguageSwitcher />
          </div>

          <div className="mt-4 flex gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-sky py-2 font-bold text-navy">
                  <LayoutDashboard size={16} /> Dashboard
                </Link>
                <button onClick={handleLogout} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/30 py-2 text-white">
                  <LogOut size={16} /> {t("nav.logout")}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-white/30 py-2 text-center text-white">
                  {t("nav.login")} 
                </Link>
                <Link to="/signup" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-gold py-2 text-center font-bold text-navy">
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
