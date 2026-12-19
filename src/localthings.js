/**
 * LocalThings entity knowledge for Samsung ovens.
 *
 * LocalThings derives entity IDs from translated entity names, so the suffix
 * of each entity depends on the Home Assistant language. These tables map
 * each logical entity key used by Oven Card to its domain and the suffixes
 * seen in Spanish and English installations (plus a few aliases for older
 * integration versions).
 */

export const ENTITY_SPECS = {
  machine_state: {
    domain: "sensor",
    suffixes: { es: ["estado_de_la_maquina"], en: ["machine_state"] },
  },
  cycle_active: {
    domain: "binary_sensor",
    suffixes: { es: ["en_funcionamiento"], en: ["running"] },
  },
  oven_state: {
    domain: "sensor",
    suffixes: { es: ["estado_de_la_cavidad"], en: ["cavity_state"] },
  },
  oven_mode: {
    domain: "select",
    suffixes: { es: ["modo_de_coccion"], en: ["cooking_mode", "oven_mode"] },
  },
  oven_setpoint: {
    domain: "number",
    suffixes: { es: ["punto_de_ajuste"], en: ["setpoint"] },
  },
  cook_time: {
    domain: "number",
    suffixes: { es: ["tiempo_de_coccion"], en: ["cook_time"] },
  },
  current_temp: {
    domain: "sensor",
    suffixes: { es: ["temperatura", "temperatura_actual"], en: ["temperature", "current_temp"] },
  },
  progress: {
    domain: "sensor",
    suffixes: {
      es: ["porcentaje_de_progreso", "progreso"],
      en: ["progress_percent", "progress_percentage", "progress"],
    },
  },
  operation_time: {
    domain: "sensor",
    suffixes: { es: ["tiempo_de_funcionamiento"], en: ["operation_time"] },
  },
  finish_time: {
    domain: "sensor",
    suffixes: { es: ["finalizacion_estimada"], en: ["estimated_finish", "finish_time"] },
  },
  start: {
    domain: "button",
    suffixes: { es: ["iniciar_coccion"], en: ["start_cooking"] },
  },
  stop: {
    domain: "button",
    suffixes: { es: ["detener"], en: ["stop"] },
  },
  remote_control: {
    domain: "binary_sensor",
    suffixes: {
      es: ["control_inteligente", "smart_control", "control_remoto"],
      en: ["smart_control", "remote_control"],
    },
  },
  door: {
    domain: "binary_sensor",
    suffixes: { es: ["puerta"], en: ["door"] },
  },
  child_lock: {
    domain: "binary_sensor",
    suffixes: { es: ["bloqueo_infantil"], en: ["child_lock"] },
  },
  divider: {
    domain: "binary_sensor",
    suffixes: { es: ["divisor"], en: ["divider"] },
  },
  power: {
    // Read-only oven/ranges expose power as binary_sensor; writable boards
    // keep it as switch. Old LocalThings Spanish power used "Energía"
    // (energia), current Spanish uses "Encendido" (encendido), English "Power".
    domain: "binary_sensor",
    domains: ["binary_sensor", "switch"],
    suffixes: { es: ["energia", "encendido"], en: ["power"] },
  },
  lamp: {
    domain: "switch",
    suffixes: { es: ["lampara"], en: ["lamp"] },
  },
  fast_preheat: {
    domain: "switch",
    suffixes: { es: ["precalentamiento_rapido"], en: ["fast_preheat"] },
  },
  natural_steam: {
    domain: "switch",
    suffixes: { es: ["vapor_natural"], en: ["natural_steam"] },
  },
  sound: {
    domain: "switch",
    suffixes: { es: ["sonido"], en: ["sound"] },
  },
  energy_saving: {
    domain: "switch",
    suffixes: { es: ["ahorro_de_energia"], en: ["energy_saving"] },
  },
  ambient_light: {
    domain: "switch",
    suffixes: { es: ["luz_ambiental"], en: ["ambient_light"] },
  },
  ambient_light_color: {
    domain: "select",
    suffixes: { es: ["color_de_la_luz_ambiental"], en: ["ambient_light_color"] },
  },
  alarm_code: {
    domain: "sensor",
    suffixes: { es: ["codigo_de_alarma"], en: ["alarm_code"] },
  },
  probe_temp: {
    domain: "sensor",
    suffixes: { es: ["sonda_de_alimentos"], en: ["food_probe"] },
  },
  probe_target: {
    domain: "number",
    suffixes: { es: ["objetivo_de_la_sonda"], en: ["food_probe_target"] },
  },
  probe_setpoint: {
    domain: "sensor",
    suffixes: { es: ["objetivo_de_la_sonda"], en: ["food_probe_target"] },
  },
  reservoir_open: {
    domain: "binary_sensor",
    suffixes: { es: ["deposito_de_agua"], en: ["reservoir"] },
  },
  sync_clock: {
    domain: "button",
    suffixes: { es: ["sincronizar_reloj"], en: ["sync_clock"] },
  },
  diagnosis_start: {
    domain: "button",
    suffixes: { es: ["iniciar_autodiagnostico"], en: ["start_diagnosis"] },
  },
};

/** Keys considered when looking for oven prefixes in hass.states. */
const DETECTION_KEYS = ["machine_state", "oven_state"];

const DEFAULT_LANG_ORDER = ["es", "en"];

function baseLanguage(hass) {
  const lang = (hass && hass.language) || "en";
  return String(lang).toLowerCase().split("-")[0];
}

function languageOrder(hass) {
  const lang = baseLanguage(hass);
  return [lang, ...DEFAULT_LANG_ORDER.filter((l) => l !== lang)];
}

function allSuffixes(spec) {
  const out = [];
  for (const list of Object.values(spec.suffixes || {})) {
    for (const suffix of list) {
      if (!out.includes(suffix)) out.push(suffix);
    }
  }
  return out;
}

function suffixesFor(hass, spec) {
  const order = languageOrder(hass);
  const out = [];
  for (const lang of order) {
    for (const suffix of spec.suffixes[lang] || []) {
      if (!out.includes(suffix)) out.push(suffix);
    }
  }
  return out;
}

export function specDomains(spec) {
  if (!spec) return [];
  if (Array.isArray(spec.domains) && spec.domains.length) {
    return spec.domains.filter(Boolean);
  }
  return spec.domain ? [spec.domain] : [];
}

/** Resolve one entity key from a prefix by checking existing hass states. */
export function resolveBySuffix(hass, prefix, key) {
  const spec = ENTITY_SPECS[key];
  if (!spec || !hass || !hass.states || !prefix) return null;
  for (const domain of specDomains(spec)) {
    for (const suffix of suffixesFor(hass, spec)) {
      const id = `${domain}.${prefix}_${suffix}`;
      if (hass.states[id]) return id;
    }
  }
  return null;
}

/**
 * Resolve every logical entity for a cavity definition.
 *
 * `cavity.entities` overrides auto-detection per key: a non-empty entity ID
 * forces that entity, while an empty string explicitly disables it.
 */
export function resolveEntities(hass, cavity) {
  const overrides = (cavity && cavity.entities) || {};
  const prefix = ((cavity && cavity.prefix) || "").trim();
  const result = {};
  for (const key of Object.keys(ENTITY_SPECS)) {
    if (Object.prototype.hasOwnProperty.call(overrides, key)) {
      const value = overrides[key];
      result[key] = typeof value === "string" && value.trim() ? value.trim() : null;
      continue;
    }
    result[key] = prefix ? resolveBySuffix(hass, prefix, key) : null;
  }
  return result;
}

/**
 * Entities that belong to the oven as a whole rather than to one cavity.
 * LocalThings exposes most of these only on the main device (the one that
 * usually carries the upper cavity prefix), so the card resolves them once
 * and renders them outside the cavity sections.
 */
export const SHARED_KEYS = [
  "door",
  "divider",
  "power",
  "remote_control",
  "child_lock",
  "reservoir_open",
  "lamp",
  "fast_preheat",
  "natural_steam",
  "sound",
  "energy_saving",
  "ambient_light",
  "ambient_light_color",
  "sync_clock",
  "diagnosis_start",
];

const SHARED_SET = new Set(SHARED_KEYS);

/** Logical keys that are rendered inside each cavity section. */
export const CAVITY_KEYS = Object.keys(ENTITY_SPECS).filter(
  (key) => !SHARED_SET.has(key)
);

/**
 * Resolve the oven-wide entities once for the whole card.
 *
 * Precedence per key:
 *   1. top-level `entities` override (non-empty forces, empty string hides);
 *   2. legacy cavity-level `entities` override (first non-empty wins; an
 *      explicit empty string alone hides the entity);
 *   3. first cavity prefix that contains a matching LocalThings entity.
 */
export function resolveSharedEntities(hass, cavityDefs, overrides) {
  const defs = Array.isArray(cavityDefs) ? cavityDefs : [];
  const sharedOverrides = overrides || {};
  const result = {};
  for (const key of SHARED_KEYS) {
    if (Object.prototype.hasOwnProperty.call(sharedOverrides, key)) {
      const raw = sharedOverrides[key];
      result[key] = typeof raw === "string" && raw.trim() ? raw.trim() : null;
      continue;
    }
    let explicit = null;
    let sawExplicit = false;
    for (const def of defs) {
      const ents = (def && def.entities) || {};
      if (!Object.prototype.hasOwnProperty.call(ents, key)) continue;
      sawExplicit = true;
      const raw = ents[key];
      if (typeof raw === "string" && raw.trim()) {
        explicit = raw.trim();
        break;
      }
    }
    if (explicit) {
      result[key] = explicit;
      continue;
    }
    if (sawExplicit) {
      result[key] = null;
      continue;
    }
    let auto = null;
    const candidatePrefixes = [];
    for (const def of defs) {
      const prefix = ((def && def.prefix) || "").trim();
      if (prefix && !candidatePrefixes.includes(prefix)) {
        candidatePrefixes.push(prefix);
      }
    }
    // Shared entities such as the divider may live on a sibling prefix
    // (e.g. horno_inferior_divisor) even when the card is configured for a
    // single cavity with only the upper prefix.
    for (const detected of detectOvenPrefixes(hass)) {
      if (!candidatePrefixes.includes(detected)) {
        candidatePrefixes.push(detected);
      }
    }
    for (const prefix of candidatePrefixes) {
      const found = resolveBySuffix(hass, prefix, key);
      if (found) {
        auto = found;
        break;
      }
    }
    result[key] = auto;
  }
  return result;
}

/** Resolve shared entities plus per-cavity (non-shared) entities. */
export function resolveCardEntities(hass, cavityDefs, sharedOverrides) {
  const defs = Array.isArray(cavityDefs) ? cavityDefs : [];
  const shared = resolveSharedEntities(hass, defs, sharedOverrides);
  const cavities = defs.map((def) => {
    const all = resolveEntities(hass, def || {});
    const entities = {};
    for (const key of CAVITY_KEYS) {
      entities[key] = all[key] || null;
    }
    return entities;
  });
  return { shared, cavities };
}

function prefixRank(prefix) {
  const p = String(prefix).toLowerCase();
  if (p.includes("superior") || p.includes("upper")) return 0;
  if (p.includes("inferior") || p.includes("lower")) return 1;
  return 2;
}

/** Detect all oven prefixes present in hass.states (upper cavity first). */
export function detectOvenPrefixes(hass) {
  const prefixes = new Set();
  if (!hass || !hass.states) return [];
  for (const id of Object.keys(hass.states)) {
    for (const key of DETECTION_KEYS) {
      const spec = ENTITY_SPECS[key];
      const marker = `${spec.domain}.`;
      if (!id.startsWith(marker)) continue;
      for (const suffix of allSuffixes(spec)) {
        const tail = `_${suffix}`;
        if (!id.endsWith(tail)) continue;
        const prefix = id.slice(marker.length, id.length - tail.length);
        if (prefix) prefixes.add(prefix);
      }
    }
  }
  return Array.from(prefixes).sort((a, b) => {
    const diff = prefixRank(a) - prefixRank(b);
    return diff !== 0 ? diff : a.localeCompare(b);
  });
}

/** Returns the translation key ("upper"/"lower") guessed from the prefix. */
export function cavityNameKey(prefix) {
  if (!prefix) return null;
  const rank = prefixRank(prefix);
  if (rank === 0) return "upper";
  if (rank === 1) return "lower";
  return null;
}

/** Turn an entity prefix such as "horno_superior" into "Horno superior". */
export function prettyPrefix(prefix) {
  const text = String(prefix || "").replace(/_/g, " ").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}
