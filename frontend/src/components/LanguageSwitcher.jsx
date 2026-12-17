import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Globe, Check, ChevronDown } from "lucide-react";
import "../styles/language-switcher.css";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ta", label: "தமிழ்", flag: "🇮🇳" },
];

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const currentCode = i18n.language?.startsWith("ta") ? "ta" : "en";
  const current = LANGUAGES.find((l) => l.code === currentCode) ?? LANGUAGES[0];

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleSelect = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem("lang", code);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="language-switcher">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("common.changeLanguage")}
        className="language-switcher__trigger"
      >
        <Globe className="language-switcher__globe" />
        <span className="language-switcher__current-label">{current.label}</span>
        <span className="language-switcher__current-flag">{current.flag}</span>
        <ChevronDown
          className={`language-switcher__chevron${
            open ? " language-switcher__chevron--open" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      <div
        className={`language-switcher__menu ${
          open
            ? "language-switcher__menu--open"
            : "language-switcher__menu--closed"
        }`}
        role="listbox"
        aria-label={t("common.selectLanguage")}
      >
        <ul className="language-switcher__options">
          {LANGUAGES.map((lang) => {
            const active = lang.code === currentCode;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(lang.code)}
                  className={`language-switcher__option ${
                    active
                      ? "language-switcher__option--active"
                      : "language-switcher__option--inactive"
                  }`}
                >
                  <span className="language-switcher__option-copy">
                    <span className="language-switcher__flag">{lang.flag}</span>
                    <span className={lang.code === "ta" ? "language-switcher__label language-switcher__label--tamil" : "language-switcher__label"}>
                      {lang.label}
                    </span>
                  </span>
                  {active && <Check className="language-switcher__check" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
