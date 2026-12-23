import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import ta from "./locales/ta.json";

const LANG_STORAGE_KEY = "lang";

export function normalizeLanguage(lng) {
  return typeof lng === "string" && lng.toLowerCase().startsWith("ta") ? "ta" : "en";
}

function getInitialLanguage() {
  try {
    return normalizeLanguage(localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return "en";
  }
}

function syncDocumentLanguage(lng) {
  const normalized = normalizeLanguage(lng);
  if (typeof document !== "undefined") {
    document.documentElement.lang = normalized;
  }
  try {
    localStorage.setItem(LANG_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
}

const initialLanguage = getInitialLanguage();

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ta: { translation: ta },
    },
    lng: initialLanguage,
    fallbackLng: "en",
    supportedLngs: ["en", "ta"],
    nonExplicitSupportedLngs: true,
    saveMissing: import.meta.env.DEV,
    missingKeyHandler(lngs, ns, key) {
      if (import.meta.env.DEV) {
        console.warn(`[i18n] Missing translation key "${key}" for language(s): ${lngs.join(", ")}`);
      }
    },
    interpolation: {
      escapeValue: false,
    },
  });

syncDocumentLanguage(i18n.resolvedLanguage || initialLanguage);
i18n.on("languageChanged", syncDocumentLanguage);

export default i18n;
