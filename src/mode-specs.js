function modeBlank(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function parseModeSpecs(entries) {
  const toNumber = (value) => {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    if (!text || text === "NotSupported") return null;
    const num = Number(text);
    return Number.isFinite(num) ? num : null;
  };
  const toMinutes = (value) => {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    if (!text || text === "NotSupported") return null;
    const parts = text.split(":").map(Number);
    if (parts.some((n) => !Number.isFinite(n))) return null;
    if (parts.length === 3) {
      return Math.round(parts[0] * 60 + parts[1] + parts[2] / 60);
    }
    if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
    return null;
  };
  const out = {};
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || !entry.mode) continue;
    const control = String(entry.control || "").trim();
    const tempValues = [
      entry.tempDefaultC,
      entry.tempDefaultF,
      entry.tempMinC,
      entry.tempMinF,
      entry.tempMaxC,
      entry.tempMaxF,
    ];
    const temperatureSupported = tempValues.some((value) => toNumber(value) !== null);
    const timeSupported =
      toMinutes(entry.timeDefault) !== null ||
      toMinutes(entry.timeMin) !== null ||
      toMinutes(entry.timeMax) !== null;
    out[entry.mode] = {
      tempC: toNumber(entry.tempDefaultC),
      tempF: toNumber(entry.tempDefaultF),
      minutes: toMinutes(entry.timeDefault),
      cavity: String(entry.cavity || "").trim().toLowerCase(),
      control: control.toLowerCase(),
      startable: !control || control.toLowerCase() === "start&setting",
      temperatureSupported,
      timeSupported,
    };
  }
  return out;
}

/** Look up a modeSpec entry ignoring case and punctuation. */
export function modeSpecForMode(specs, mode) {
  if (!specs || !mode) return null;
  if (specs[mode]) return specs[mode];
  const normalized = modeBlank(mode);
  const matchKey = Object.keys(specs).find((key) => modeBlank(key) === normalized);
  return matchKey ? specs[matchKey] : null;
}

/** Modes declared in modeSpec for a cavity group ("single", "upper", "lower"). */
export function modesForCavity(specs, cavity) {
  if (!specs || !cavity) return [];
  const group = String(cavity).trim().toLowerCase();
  return Object.entries(specs)
    .filter(([, entry]) => entry && entry.cavity === group)
    .map(([mode]) => mode);
}

async function resolveDeviceId(hass, entityId) {
  const display = hass.entities && hass.entities[entityId];
  if (display && display.device_id) return display.device_id;
  if (typeof hass.callWS !== "function") return null;
  try {
    const entry = await hass.callWS({
      type: "config/entity_registry/get",
      entity_id: entityId,
    });
    return entry && entry.device_id ? entry.device_id : null;
  } catch (err) {
    return null;
  }
}

async function readModeSpecsForEntity(hass, entityId) {
  const deviceId = await resolveDeviceId(hass, entityId);
  if (!deviceId) return null;
  try {
    const result = await hass.callService(
      "localthings",
      "read_resource",
      { device_id: deviceId },
      undefined,
      false,
      true
    );
    const payload = result && result.response ? result.response : result;
    const resources = payload && payload.resources;
    if (!resources) return null;
    let modeRep = resources["/mode/vs/0"] || null;
    if (!modeRep) {
      const match = Object.entries(resources).find(
        ([href, rep]) =>
          typeof href === "string" &&
          href.includes("/mode/vs/") &&
          rep &&
          rep["x.com.samsung.da.modeSpec"]
      );
      modeRep = match ? match[1] : null;
    }
    const rawSpec = modeRep && modeRep["x.com.samsung.da.modeSpec"];
    if (!rawSpec) return null;
    const entries = typeof rawSpec === "string" ? JSON.parse(rawSpec) : rawSpec;
    if (!Array.isArray(entries) || !entries.length) return null;
    return parseModeSpecs(entries);
  } catch (err) {
    return null;
  }
}

export async function fetchModeSpecs(hass, entityId, fallbackEntityIds = []) {
  if (!hass || !entityId || typeof hass.callService !== "function") return null;
  const tried = new Set();
  const candidates = [entityId, ...(Array.isArray(fallbackEntityIds) ? fallbackEntityIds : [])];
  for (const candidate of candidates) {
    if (!candidate || tried.has(candidate)) continue;
    tried.add(candidate);
    const specs = await readModeSpecsForEntity(hass, candidate);
    if (specs && Object.keys(specs).length) return specs;
  }
  return null;
}

export function modeDefaultsForUnit(specs, mode, unit) {
  if (!specs || !mode) return null;
  const defaults = modeSpecForMode(specs, mode);
  if (!defaults) return null;
  let temp = /F/i.test(unit) ? defaults.tempF : defaults.tempC;
  if (typeof temp !== "number") {
    if (/F/i.test(unit) && typeof defaults.tempC === "number") {
      temp = Math.round((defaults.tempC * 9) / 5 + 32);
    } else if (!/F/i.test(unit) && typeof defaults.tempF === "number") {
      temp = Math.round(((defaults.tempF - 32) * 5) / 9);
    }
  }
  return {
    temperature: typeof temp === "number" ? temp : null,
    minutes: typeof defaults.minutes === "number" ? defaults.minutes : null,
  };
}
