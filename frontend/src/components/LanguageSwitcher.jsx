import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Globe, Check, ChevronDown } from "lucide-react";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ta", label: "தமிழ்", flag: "🇮🇳" },
];

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const currentCode = i18n.language?.startsWith("ta") ? "ta" : "en";
  const current = LANGUAGES.find((l) => l.code === currentCode) ?? LANGUAGES[0];

  // Persist language + set <html lang>
  useEffect(() => {
    localStorage.setItem("lang", i18n.language);
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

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
    <div ref={wrapperRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change language"
        className="group flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-2 text-sm font-semibold text-white shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
      >
        <Globe className="h-4 w-4 text-gold transition-transform duration-300 group-hover:rotate-12" />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="sm:hidden">{current.flag}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-white/60 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      <div
        className={`absolute right-0 z-50 mt-2 w-44 origin-top-right overflow-hidden rounded-2xl border border-white/15 bg-navy/95 shadow-2xl shadow-black/30 backdrop-blur-md transition-all duration-200 ${
          open
            ? "pointer-events-auto scale-100 opacity-100 translate-y-0"
            : "pointer-events-none scale-95 opacity-0 -translate-y-1"
        }`}
        role="listbox"
        aria-label="Select language"
      >
        <ul className="p-1.5">
          {LANGUAGES.map((lang) => {
            const active = lang.code === currentCode;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(lang.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors duration-150 ${
                    active
                      ? "bg-gold/15 text-gold"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-base leading-none">{lang.flag}</span>
                    <span className={lang.code === "ta" ? "font-tamil" : ""}>
                      {lang.label}
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}