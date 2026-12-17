import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, Mail, Phone } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { navLinks } from "../data/navigation";
import { useTranslation } from "react-i18next";
import "../styles/footer.css";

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
    <footer className="footer">
      <div className="footer__container">
        <div className="footer__brand-column">
          <Link to="/" className="footer__brand">
            <span className="footer__brand-mark">
              <GraduationCap size={22} />
            </span>
            <span className="footer__brand-name">{siteConfig.brand}</span>
          </Link>

          <p className="footer__description">
            {t("footer.brandDesc")}
          </p>
        </div>

        <div className="footer__column">
          <h3 className="footer__heading">
            {t("footer.exploreTitle")}
          </h3>
          <ul className="footer__links">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={`/${l.href}`}
                  onClick={(event) => handleSectionLink(event, l.href)}
                  className="footer__link"
                >
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__column">
          <h3 className="footer__heading">
            {t("footer.contactTitle")}
          </h3>
          <ul className="footer__contacts">
            <li className="footer__contact"><Mail size={16} aria-hidden="true" /> {siteConfig.contact.email}</li>
            <li className="footer__contact"><Phone size={16} aria-hidden="true" /> {siteConfig.contact.phone}</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
