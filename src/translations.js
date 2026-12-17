import en from "./translations/en.json";
import es from "./translations/es.json";
import ca from "./translations/ca.json";

const TRANSLATIONS = { en, es, ca };

function baseLanguage(hass) {
  const lang = (hass && hass.language) || "en";
  return String(lang).toLowerCase().split("-")[0];
}

export function tOptional(hass, key) {
  const lang = baseLanguage(hass);
  const map = TRANSLATIONS[lang] || TRANSLATIONS.en;
  if (map[key] !== undefined) return map[key];
  if (TRANSLATIONS.en[key] !== undefined) return TRANSLATIONS.en[key];
  return undefined;
}

export function t(hass, key, vars) {
  let text = tOptional(hass, key);
  if (text === undefined) text = key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replace(`{${name}}`, value);
    }
  }
  return text;
}
