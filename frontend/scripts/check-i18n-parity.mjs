import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, "../src/i18n/locales");

const en = JSON.parse(fs.readFileSync(path.join(localesDir, "en.json"), "utf8"));
const ta = JSON.parse(fs.readFileSync(path.join(localesDir, "ta.json"), "utf8"));

function flattenKeys(obj, prefix = "") {
  const entries = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(entries, flattenKeys(value, fullKey));
    } else {
      entries[fullKey] = value;
    }
  }
  return entries;
}

function extractPlaceholders(str) {
  const matches = String(str).match(/\{\{[^}]+\}\}/g) || [];
  return [...new Set(matches)].sort();
}

const ALLOW_ASCII_TA_KEYS = new Set([
  "dashboard.ticker.separator",
  "hero.stat1Number",
  "hero.stat3Number",
  "hero.rotatingWord3",
  "auth.emailPlaceholder",
]);

const enFlat = flattenKeys(en);
const taFlat = flattenKeys(ta);

const enKeys = new Set(Object.keys(enFlat));
const taKeys = new Set(Object.keys(taFlat));

const missingInTa = [...enKeys].filter((k) => !taKeys.has(k));
const extraInTa = [...taKeys].filter((k) => !enKeys.has(k));
const emptyInEn = Object.entries(enFlat).filter(([, v]) => typeof v !== "string" || v.trim() === "").map(([k]) => k);
const emptyInTa = Object.entries(taFlat).filter(([, v]) => typeof v !== "string" || v.trim() === "").map(([k]) => k);

const placeholderMismatches = [];
for (const key of enKeys) {
  if (!taKeys.has(key)) continue;
  const enVars = extractPlaceholders(enFlat[key]);
  const taVars = extractPlaceholders(taFlat[key]);
  if (JSON.stringify(enVars) !== JSON.stringify(taVars)) {
    placeholderMismatches.push({ key, enVars, taVars });
  }
}

const asciiOnlyInTa = Object.entries(taFlat)
  .filter(([key, value]) => {
    if (ALLOW_ASCII_TA_KEYS.has(key)) return false;
    if (typeof value !== "string") return false;
    const stripped = value.replace(/\{\{[^}]+\}\}/g, "").replace(/GovtQuest|UPSC|TNPSC|SSC|IBPS/g, "").trim();
    return stripped.length > 0 && /^[\x00-\x7F]+$/.test(stripped);
  })
  .map(([key, value]) => ({ key, value }));

console.log(`Total keys — en: ${enKeys.size}, ta: ${taKeys.size}`);
console.log(`Missing in ta (${missingInTa.length}):`, missingInTa);
console.log(`Extra in ta (${extraInTa.length}):`, extraInTa);
console.log(`Empty in en (${emptyInEn.length}):`, emptyInEn);
console.log(`Empty in ta (${emptyInTa.length}):`, emptyInTa);
console.log(`Placeholder mismatches (${placeholderMismatches.length}):`, placeholderMismatches);
console.log(`Potentially untranslated ASCII-only strings in ta (${asciiOnlyInTa.length}):`, asciiOnlyInTa.map((x) => x.key));

const hasErrors =
  missingInTa.length > 0 ||
  extraInTa.length > 0 ||
  emptyInEn.length > 0 ||
  emptyInTa.length > 0 ||
  placeholderMismatches.length > 0 ||
  asciiOnlyInTa.length > 0;

process.exitCode = hasErrors ? 1 : 0;
