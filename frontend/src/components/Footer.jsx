import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, Mail, Phone } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { navLinks } from "../data/navigation";
import { useTranslation } from "react-i18next";

export default function Footer() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (event, href) => {
    event.preventDefault();
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: href } });
      return;
    }
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-3 md:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="grid place-items-center rounded-xl bg-gold p-1.5 text-navy">
              <GraduationCap size={22} />
            </span>
            <span className="font-display text-xl font-extrabold">{siteConfig.brand}</span>
          </Link>

          <p className="mt-4 max-w-xs text-sm text-white/70">
            {t("footer.brandDesc")}
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-gold">
            {t("footer.exploreTitle")}
          </h3>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={`/${l.href}`}
                  onClick={(event) => handleSectionLink(event, l.href)}
                  className="hover:text-white"
                >
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-gold">
            {t("footer.contactTitle")}
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-2"><Mail size={16} aria-hidden="true" /> {siteConfig.contact.email}</li>
            <li className="flex items-center gap-2"><Phone size={16} aria-hidden="true" /> {siteConfig.contact.phone}</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
