import { tOptional } from "./translations.js";

// Preferred display order for cooking modes, following the oven's own panel.
// Prefixes (Upper/Lower) are stripped before ranking.
export const MODE_ORDER = [
  "convection",
  "top_convection",
  "conventional",
  "large_grill",
  "small_grill",
  "bottom_convection",
  "bottom_heat_plus_convection",
  "top_heat_plus_convection",
  "plate_warm",
  "keep_warm",
  "bottom",
  "air_fry",
  "air_fryer",
  "autocook",
  "convection_bake",
  "convection_broil",
  "convection_roast",
  "broil",
  "steam_bake",
  "steam_roast",
  "frozen_pizza_plus",
  "slow_cook",
  "bread_proof",
  "dehydrate",
  "self_clean",
  "descale",
  "drain",
  "healthycook1",
  "healthycook2",
  "healthycook3",
  "healthycook4",
  "healthycook5",
  "healthycook6",
];

export function modeOrderRank(value) {
  const snake = String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
  const base = snake.replace(/^(upper|lower)_?/, "");
  const idx = MODE_ORDER.indexOf(base);
  return idx === -1 ? MODE_ORDER.length : idx;
}

export function isAutocookMode(value) {
  const snake = String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
  const base = snake.replace(/^(upper|lower)_?/, "");
  return base.startsWith("autocook");
}

export function translateMode(hass, value) {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  const snake = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
  const sideMatch = raw.match(/^(upper|lower)[\s_-]*(.+)$/i);
  if (sideMatch) {
    const sideKey = sideMatch[1].toLowerCase();
    const restSnake = sideMatch[2]
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/[\s-]+/g, "_")
      .toLowerCase();
    const sideSpecific = tOptional(hass, `mode_${sideKey}_${restSnake}`);
    if (sideSpecific) return sideSpecific;
    const base = tOptional(hass, `mode_${restSnake}`);
    if (base) return base;
  } else {
    const own = tOptional(hass, `mode_${snake}`);
    if (own) return own;
  }
  try {
    const loc =
      hass && typeof hass.localize === "function"
        ? hass.localize.bind(hass)
        : null;
    if (loc) {
      for (const candidate of [raw, raw.toLowerCase(), snake]) {
        const localized = loc(
          `component.localthings.entity.select.oven_mode.state.${candidate}`
        );
        if (localized) return localized;
      }
    }
  } catch (err) {
    // Fall through to prettified value.
  }
  const text = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();
  return text.replace(/^./, (c) => c.toUpperCase());
}
