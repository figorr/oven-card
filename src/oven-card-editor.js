import { t } from "./translations.js";
import { modeOrderRank, isAutocookMode, translateMode } from "./modes.js";
import {
  fetchModeSpecs,
  modeDefaultsForUnit,
  modeSpecForMode,
  modesForCavity,
} from "./mode-specs.js";
import {
  CAVITY_KEYS,
  ENTITY_SPECS,
  SHARED_KEYS,
  detectOvenPrefixes,
  resolveEntities,
  resolveSharedEntities,
  specDomains,
} from "./localthings.js";

const EDITOR_STYLE = `
  :host { display: block; }
  .editor { padding: 8px 0; }
  .field-row { display: flex; gap: 12px; margin-bottom: 10px; flex-wrap: wrap; }
  .field-row > * { flex: 1; min-width: 150px; }
  .field-label {
    font-size: 11px; font-weight: 500; color: var(--secondary-text-color, #727272);
    text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px;
  }
  input[type="text"], select {
    width: 100%; padding: 8px 10px; border: 1px solid var(--divider-color, rgba(0,0,0,0.15));
    border-radius: 6px; font-size: 14px; font-family: inherit;
    background: var(--card-background-color, var(--ha-card-background, #fff));
    color: var(--primary-text-color, #212121); outline: none; box-sizing: border-box;
  }
  input[type="text"]:focus, select:focus { border-color: var(--primary-color, #03a9f4); }
  .mode-defaults-table { display: flex; flex-direction: column; gap: 6px; }
  .mode-defaults-head, .mode-default-row {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(86px, 112px) minmax(86px, 112px);
    gap: 8px; align-items: center;
  }
  .mode-defaults-head {
    font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px;
    color: var(--secondary-text-color, #727272);
  }
  .mode-default-name { font-size: 13px; color: var(--primary-text-color, #212121); min-width: 0; }
  .mode-default-field { display: flex; align-items: center; gap: 4px; min-width: 0; }
  .mode-default-field input[type="number"] {
    width: 100%; min-width: 0; padding: 7px 8px; border: 1px solid var(--divider-color, rgba(0,0,0,0.15));
    border-radius: 6px; font-size: 13px; font-family: inherit;
    background: var(--card-background-color, var(--ha-card-background, #fff));
    color: var(--primary-text-color, #212121); outline: none; box-sizing: border-box;
  }
  .mode-default-field input[type="number"]:focus { border-color: var(--primary-color, #03a9f4); }
  .mode-default-unit {
    font-size: 11px; color: var(--secondary-text-color, #727272); flex-shrink: 0; min-width: 18px;
  }
  .hint { font-size: 12px; color: var(--secondary-text-color, #727272); margin-top: 4px; line-height: 1.35; }
  .segmented {
    display: inline-flex; border: 1px solid var(--divider-color, rgba(0,0,0,0.15));
    border-radius: 8px; overflow: hidden;
  }
  .segmented button {
    padding: 7px 14px; border: none; cursor: pointer; font-family: inherit; font-size: 13px;
    font-weight: 600; background: transparent; color: var(--secondary-text-color, #727272);
  }
  .segmented button + button { border-left: 1px solid var(--divider-color, rgba(0,0,0,0.15)); }
  .segmented button.selected {
    background: var(--primary-color, #03a9f4); color: #fff;
  }
  .toggle-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 8px 0; cursor: pointer;
  }
  .toggle-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--primary-color, #03a9f4); cursor: pointer; }
  .toggle-title { font-size: 14px; color: var(--primary-text-color, #212121); font-weight: 500; }
  .cavity-card {
    border: 1px solid var(--divider-color, rgba(0,0,0,0.12));
    border-radius: 10px; padding: 12px; margin-bottom: 12px;
    background: var(--secondary-background-color, rgba(0,0,0,0.02));
  }
  .cavity-title {
    font-size: 13px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;
    color: var(--primary-text-color, #212121); margin-bottom: 10px;
  }
  details.advanced {
    margin-top: 8px; border-top: 1px solid var(--divider-color, rgba(0,0,0,0.1)); padding-top: 8px;
  }
  details.advanced summary {
    font-size: 13px; font-weight: 600; color: var(--primary-color, #03a9f4);
    cursor: pointer; user-select: none; margin-bottom: 6px;
  }
  .shared-card .advanced { margin-top: 0; border-top: none; padding-top: 0; }
  .entity-row { margin-bottom: 8px; }
  .entity-row .field-label { text-transform: none; letter-spacing: 0; font-size: 12px; }
  ha-entity-picker { display: block; width: 100%; }
  .reset-btn {
    margin-top: 4px; padding: 6px 10px; border: 1px solid var(--divider-color, rgba(0,0,0,0.15));
    border-radius: 6px; background: transparent; color: var(--secondary-text-color, #727272);
    font-family: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .reset-btn:hover { color: var(--primary-text-color, #212121); }
`;

class OvenCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._rendered = false;
    this._suppressRender = false;
    this._openAdvanced = {};
    this._modeSpecs = new Map();
    this._modeSpecsLoading = new Set();
    this.shadowRoot.addEventListener("toggle", (e) => {
      const details = e.target;
      if (details && details.classList && details.classList.contains("advanced")) {
        this._openAdvanced[details.dataset.cavity] = details.open;
      }
    }, true);
  }

  setConfig(config) {
    this._config = JSON.parse(JSON.stringify(config || {}));
    if (this._hass && !this._suppressRender) {
      this._render();
    }
    this._suppressRender = false;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._rendered) {
      this._rendered = true;
      this._render();
      return;
    }
    if (this._hassSignature(hass) !== this._hassSig) this._render();
  }

  _hassSignature(hass) {
    if (!hass) return "";
    return this._activeSlots()
      .map(({ cavity: cav }) => {
        const prefix = ((cav && cav.prefix) || "").trim();
        const auto = resolveEntities(hass, { prefix });
        const overrides = (cav && cav.entities) || {};
        const modeEntity = Object.prototype.hasOwnProperty.call(overrides, "oven_mode")
          ? overrides.oven_mode
          : auto.oven_mode;
        const stateObj = modeEntity && hass.states[modeEntity];
        const options =
          stateObj && stateObj.attributes && Array.isArray(stateObj.attributes.options)
            ? stateObj.attributes.options.join("|")
            : "";
        return `${modeEntity || ""}:${options}`;
      })
      .join(";");
  }

  _dispatch() {
    this._suppressRender = true;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: this._config },
      bubbles: true,
      composed: true,
    }));
  }

  _ensureModeSpecs(entityId) {
    if (
      !entityId ||
      !this._hass ||
      this._modeSpecs.has(entityId) ||
      this._modeSpecsLoading.has(entityId)
    ) {
      return;
    }
    this._modeSpecsLoading.add(entityId);
    const fallbackModes = this._activeSlots()
      .map(({ cavity: cav }) => {
        const prefix = ((cav && cav.prefix) || "").trim();
        const auto = resolveEntities(this._hass, { prefix });
        const overrides = (cav && cav.entities) || {};
        return Object.prototype.hasOwnProperty.call(overrides, "oven_mode")
          ? overrides.oven_mode
          : auto.oven_mode;
      })
      .filter((id) => !!id && id !== entityId);
    fetchModeSpecs(this._hass, entityId, fallbackModes)
      .then((specs) => {
        this._modeSpecs.set(entityId, specs || {});
        this._modeSpecsLoading.delete(entityId);
        if (this.isConnected) this._render();
      })
      .catch(() => {
        this._modeSpecs.set(entityId, {});
        this._modeSpecsLoading.delete(entityId);
      });
  }

  _detectedPrefixes() {
    return detectOvenPrefixes(this._hass);
  }

  _isSingleMode() {
    const c = this._config;
    if (typeof c.single_cavity === "boolean") return c.single_cavity;
    if (Array.isArray(c.cavities) && c.cavities.length) {
      return c.cavities.length === 1;
    }
    return this._detectedPrefixes().length <= 1;
  }

  /**
   * Legacy single-cavity configs stored the Principal name/draft/defaults in
   * cavities[0]. Move those fields into main_cavity, keeping only the
   * physical prefix/entities in cavities[0] so Superior and Principal stay
   * independent.
   */
  _migrateLegacyMain() {
    const c = this._config;
    if (isPlainObject(c.main_cavity)) return c.main_cavity;
    const first =
      Array.isArray(c.cavities) && isPlainObject(c.cavities[0])
        ? c.cavities[0]
        : null;
    const main = {};
    if (first) {
      for (const key of ["name", "draft", "mode_defaults"]) {
        if (first[key] !== undefined) {
          main[key] = JSON.parse(JSON.stringify(first[key]));
          delete first[key];
        }
      }
    }
    c.main_cavity = main;
    return main;
  }

  _ensureMainCavity() {
    const main = this._migrateLegacyMain();
    this._config.single_cavity = true;
    return main;
  }

  _superiorViewDef(detected) {
    const list = Array.isArray(this._config.cavities) ? this._config.cavities : [];
    if (isPlainObject(list[0])) return list[0];
    const prefix = detected[0] || "";
    return prefix ? { prefix } : {};
  }

  _activeSlots() {
    const c = this._config;
    const detected = this._detectedPrefixes();
    if (this._isSingleMode()) {
      const superior = this._superiorViewDef(detected);
      // When main_cavity is absent (legacy config), Principal temporarily
      // reads the main-only fields from the Superior slot. Once main_cavity
      // exists (even as {}), Principal is independent from Superior.
      const main = isPlainObject(c.main_cavity) ? c.main_cavity : superior;
      return [
        {
          key: "main",
          cavity: {
            ...superior,
            name: main.name,
            draft: main.draft,
            mode_defaults: main.mode_defaults,
          },
        },
      ];
    }
    let defs;
    if (Array.isArray(c.cavities) && c.cavities.length) {
      defs = [c.cavities[0] || {}, c.cavities[1] || {}];
    } else {
      defs = [
        detected[0] ? { prefix: detected[0] } : {},
        detected[1] ? { prefix: detected[1] } : {},
      ];
    }
    return defs.map((cavity, i) => ({ key: String(i), cavity }));
  }

  _ensureConfigCavities() {
    const c = this._config;
    const single = this._isSingleMode();
    if (!Array.isArray(c.cavities)) c.cavities = [];
    const list = c.cavities;
    const want = single ? 1 : 2;
    while (list.length < want) {
      const detected = this._detectedPrefixes();
      const idx = list.length;
      const used = new Set(
        list
          .map((def) => (def && typeof def.prefix === "string" ? def.prefix.trim() : ""))
          .filter(Boolean)
      );
      const candidate = detected.find((prefix) => !used.has(prefix)) || detected[idx] || "";
      list.push(candidate ? { prefix: candidate } : {});
    }
    if (!single && list.length > 2) list.length = 2;
    return list;
  }

  _storageForMainFields(slot) {
    if (slot === "main") return this._ensureMainCavity();
    const list = this._ensureConfigCavities();
    const i = Number(slot);
    if (!list[i]) list[i] = {};
    return list[i];
  }

  _storageForPhysical(slot) {
    const list = this._ensureConfigCavities();
    const i = slot === "main" ? 0 : Number(slot);
    if (!list[i]) list[i] = {};
    return list[i];
  }

  _render() {
    const root = this.shadowRoot;
    const hass = this._hass;
    const L = (key, vars) => t(hass, key, vars);

    if (!hass) {
      root.innerHTML = `<div style="padding:16px;color:var(--secondary-text-color,#727272);">${L("editor_loading")}</div>`;
      return;
    }

    const c = this._config;
    const detected = this._detectedPrefixes();
    const slots = this._activeSlots();
    const count = slots.length > 1 ? 2 : 1;
    const showExtras = c.show_extras !== false;
    const showSyncClock = c.show_sync_clock !== false;
    const glanceMode = c.glance_mode === true;
    const sharedOverrides = c.entities || {};
    const sharedAuto = resolveSharedEntities(
      hass,
      slots.map((slot) => slot.cavity),
      {}
    );
    const sharedHasOverrides = Object.keys(sharedOverrides).length > 0;
    const sharedOpenAttr = this._openAdvanced.shared ? " open" : "";

    const pickerHTML = (key, value, attrs) => {
      const spec = ENTITY_SPECS[key];
      const label = L(`entity_${key}`);
      return `<div class="entity-row">
        <label class="field-label">${esc(label)}</label>
        <ha-entity-picker
          data-entity-key="${esc(key)}"
          data-domain="${esc(specDomains(spec).join(","))}"
          ${attrs}
          value="${esc(value)}"
        ></ha-entity-picker>
      </div>`;
    };

    const sharedRows = SHARED_KEYS.map((key) => {
      const hasOwn = Object.prototype.hasOwnProperty.call(sharedOverrides, key);
      const value = hasOwn ? sharedOverrides[key] || "" : sharedAuto[key] || "";
      return pickerHTML(key, value, 'data-shared="true"');
    }).join("");

    const cavityHTML = slots.map((slot, i) => {
      const cav = slot.cavity;
      const slotKey = slot.key;
      const prefix = ((cav && cav.prefix) || "").trim();
      const nameValue = (cav && cav.name) || "";
      const autoResolved = resolveEntities(hass, { prefix });
      const overrides = (cav && cav.entities) || {};
      const hasOverrides = Object.keys(overrides).length > 0;
      const openAttr = this._openAdvanced[slotKey] ? " open" : "";

      const entityRows = CAVITY_KEYS.map((key) => {
        const hasOwn = Object.prototype.hasOwnProperty.call(overrides, key);
        const value = hasOwn ? overrides[key] || "" : autoResolved[key] || "";
        return pickerHTML(key, value, `data-cavity="${esc(slotKey)}"`);
      }).join("");

      const draft = (cav && cav.draft) || {};
      const draftOpenAttr = this._openAdvanced[`draft-${slotKey}`] ? " open" : "";
      const draftPicker = (field, domain, labelKey) => `<div class="entity-row">
        <label class="field-label">${esc(L(labelKey))}</label>
        <ha-entity-picker
          data-draft-field="${esc(field)}"
          data-cavity="${esc(slotKey)}"
          data-domain="${esc(domain)}"
          value="${esc(typeof draft[field] === "string" ? draft[field] : "")}"
        ></ha-entity-picker>
      </div>`;
      const draftRows = [
        draftPicker("mode", "input_text", "editor_draft_mode"),
        draftPicker("temperature", "input_number", "editor_draft_temperature"),
        draftPicker("time", "input_number", "editor_draft_time"),
        draftPicker("timer", "timer", "editor_draft_timer"),
        draftPicker("schedule_finish", "input_text", "editor_draft_schedule_finish"),
      ].join("");

      const defaultsOpenAttr = this._openAdvanced[`defaults-${slotKey}`] ? " open" : "";
      const configuredDefaults =
        cav && cav.mode_defaults && typeof cav.mode_defaults === "object"
          ? cav.mode_defaults
          : {};
      const modeEntity = Object.prototype.hasOwnProperty.call(overrides, "oven_mode")
        ? overrides.oven_mode
        : autoResolved.oven_mode;
      const modeState = modeEntity ? hass.states[modeEntity] : null;
      this._ensureModeSpecs(modeEntity);
      const modeSpecs = modeEntity ? this._modeSpecs.get(modeEntity) : null;
      const rawModeOptions = Array.isArray(modeState && modeState.attributes && modeState.attributes.options)
        ? modeState.attributes.options.filter((option) => {
            const k = String(option).toLowerCase();
            return k !== "no_operation" && k !== "nooperation" && !isAutocookMode(option);
          })
        : [];
      const expectedGroup = slotKey === "main" ? "single" : slotKey === "0" ? "upper" : "lower";
      let allModes = [...rawModeOptions];
      if (modeSpecs) {
        const optionGroups = new Set();
        for (const option of rawModeOptions) {
          const entry = modeSpecForMode(modeSpecs, option);
          if (entry && entry.cavity) optionGroups.add(entry.cavity);
        }
        const expectedModes = modesForCavity(modeSpecs, expectedGroup).filter(
          (mode) => !isAutocookMode(mode)
        );
        // The select entity only exposes the mode set for the current divider
        // state. When editing the other tab (Principal vs Superior), use the
        // modeSpec's cavity group so all three configurations stay editable.
        if (optionGroups.size && !optionGroups.has(expectedGroup) && expectedModes.length) {
          allModes = expectedModes;
        }
        allModes = allModes.filter((mode) => {
          const entry = modeSpecForMode(modeSpecs, mode);
          if (!entry || !entry.control) return true;
          return entry.temperatureSupported || entry.timeSupported;
        });
      }
      allModes.sort((a, b) => modeOrderRank(a) - modeOrderRank(b));

      const setpointEntity = Object.prototype.hasOwnProperty.call(overrides, "oven_setpoint")
        ? overrides.oven_setpoint
        : autoResolved.oven_setpoint;
      const timeEntity = Object.prototype.hasOwnProperty.call(overrides, "cook_time")
        ? overrides.cook_time
        : autoResolved.cook_time;
      const spAttrs =
        (setpointEntity && hass.states[setpointEntity] && hass.states[setpointEntity].attributes) || {};
      const timeAttrs =
        (timeEntity && hass.states[timeEntity] && hass.states[timeEntity].attributes) || {};
      const numAttr = (attrs, name) => {
        const value = Number(attrs[name]);
        return attrs[name] !== null && attrs[name] !== undefined && Number.isFinite(value) ? value : null;
      };
      const attrText = (attrs, name) => {
        const value = numAttr(attrs, name);
        return value !== null ? ` ${name}="${esc(value)}"` : "";
      };
      const spStep = numAttr(spAttrs, "step") || 5;
      const timeStep = numAttr(timeAttrs, "step") || 5;
      const spUnit = spAttrs.unit_of_measurement || "°C";
      const timeUnit = timeAttrs.unit_of_measurement || L("minutes_short");
      const defaultRows = allModes.map((mode) => {
        const rawEntry = configuredDefaults[mode];
        const entry =
          typeof rawEntry === "number"
            ? { temperature: rawEntry }
            : rawEntry && typeof rawEntry === "object"
              ? rawEntry
              : {};
        const defaults = modeSpecs
          ? modeDefaultsForUnit(modeSpecs, mode, spUnit)
          : null;
        const defaultTemp =
          defaults && typeof defaults.temperature === "number"
            ? defaults.temperature
            : null;
        const defaultTime =
          defaults && typeof defaults.minutes === "number"
            ? defaults.minutes
            : null;
        const tempValue =
          typeof entry.temperature === "number"
            ? entry.temperature
            : defaultTemp !== null
              ? defaultTemp
              : "";
        const timeValue =
          typeof entry.time === "number"
            ? entry.time
            : defaultTime !== null
              ? defaultTime
              : "";
        const defaultTempAttr = defaultTemp !== null ? defaultTemp : "";
        const defaultTimeAttr = defaultTime !== null ? defaultTime : "";
        return `<div class="mode-default-row" data-mode="${esc(mode)}">
          <span class="mode-default-name" title="${esc(mode)}">${esc(translateMode(hass, mode))}</span>
          <div class="mode-default-field">
            <input type="number" class="mode-default-input" data-cavity="${esc(slotKey)}" data-mode="${esc(mode)}" data-mode-field="temperature" data-default-temperature="${esc(defaultTempAttr)}" value="${esc(tempValue)}" placeholder="—" step="${spStep}"${attrText(spAttrs, "min")}${attrText(spAttrs, "max")} aria-label="${esc(translateMode(hass, mode))} ${esc(L("editor_mode_defaults_temperature"))}">
            <span class="mode-default-unit">${esc(spUnit)}</span>
          </div>
          <div class="mode-default-field">
            <input type="number" class="mode-default-input" data-cavity="${esc(slotKey)}" data-mode="${esc(mode)}" data-mode-field="time" data-default-time="${esc(defaultTimeAttr)}" value="${esc(timeValue)}" placeholder="—" step="${timeStep}"${attrText(timeAttrs, "min")}${attrText(timeAttrs, "max")} aria-label="${esc(translateMode(hass, mode))} ${esc(L("editor_mode_defaults_time"))}">
            <span class="mode-default-unit">${esc(timeUnit)}</span>
          </div>
        </div>`;
      }).join("");
      const defaultsTableHTML = allModes.length
        ? `<div class="mode-defaults-table">
            <div class="mode-defaults-head">
              <span>${esc(L("editor_mode_defaults_mode"))}</span>
              <span>${esc(L("editor_mode_defaults_temperature"))}</span>
              <span>${esc(L("editor_mode_defaults_time"))}</span>
            </div>
            ${defaultRows}
          </div>`
        : `<div class="hint">${esc(L("editor_mode_defaults_empty"))}</div>`;

      return `<div class="cavity-card">
        <div class="cavity-title">${esc(L("editor_cavity", { n: i + 1 }))}${nameValue ? ` · ${esc(nameValue)}` : ""}</div>
        <div class="field-row">
          <div>
            <label class="field-label">${esc(L("editor_name"))}</label>
            <input type="text" class="name-input" data-cavity="${esc(slotKey)}"
              value="${esc(nameValue)}" placeholder="${esc(L(count === 1 ? "editor_name_placeholder_main" : "editor_name_placeholder"))}">
          </div>
          <div>
            <label class="field-label">${esc(L("editor_prefix"))}</label>
            <input type="text" class="prefix-input" data-cavity="${esc(slotKey)}"
              value="${esc(prefix)}" list="oc-prefixes" autocomplete="off">
          </div>
        </div>
        <div class="hint">${esc(L("editor_prefix_hint"))}</div>
        <div class="hint">${
          detected.length
            ? esc(L("editor_detected", { list: detected.join(", ") }))
            : esc(L("editor_none_detected"))
        }</div>
        <details class="advanced" data-cavity="draft-${esc(slotKey)}"${draftOpenAttr}>
          <summary>${esc(L("editor_shared_draft"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_shared_draft_hint"))}</div>
          ${draftRows}
        </details>
        <details class="advanced" data-cavity="defaults-${esc(slotKey)}"${defaultsOpenAttr}>
          <summary>${esc(L("editor_mode_defaults"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_mode_defaults_hint"))}</div>
          ${defaultsTableHTML}
        </details>
        <details class="advanced" data-cavity="${esc(slotKey)}"${openAttr}>
          <summary>${esc(L("editor_advanced"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_entities_hint"))}</div>
          ${entityRows}
          ${hasOverrides ? `<button type="button" class="reset-btn" data-reset-cavity="${esc(slotKey)}">${esc(L("editor_reset_entities"))}</button>` : ""}
        </details>
      </div>`;
    }).join("");

    root.innerHTML = `<style>${EDITOR_STYLE}</style>
      <div class="editor">
        <datalist id="oc-prefixes">
          ${detected.map((p) => `<option value="${esc(p)}"></option>`).join("")}
        </datalist>
        <div class="field-row">
          <div>
            <label class="field-label">${esc(L("editor_title"))}</label>
            <input type="text" id="title-input" value="${esc(c.title || "")}"
              placeholder="${esc(L("title_default"))}">
          </div>
          <div>
            <span class="field-label">${esc(L("editor_cavities"))}</span>
            <div class="segmented">
              <button type="button" data-count="1" class="${count === 1 ? "selected" : ""}">${esc(L("editor_one_cavity"))}</button>
              <button type="button" data-count="2" class="${count === 2 ? "selected" : ""}">${esc(L("editor_two_cavities"))}</button>
            </div>
          </div>
        </div>
        <label class="toggle-row">
          <span class="toggle-title">${esc(L("editor_show_extras"))}</span>
          <input type="checkbox" id="show-extras" ${showExtras ? "checked" : ""}>
        </label>
        <label class="toggle-row">
          <span class="toggle-title">${esc(L("editor_show_sync_clock"))}</span>
          <input type="checkbox" id="show-sync-clock" ${showSyncClock ? "checked" : ""}>
        </label>
        <label class="toggle-row">
          <span class="toggle-title">${esc(L("editor_glance_mode"))}</span>
          <input type="checkbox" id="glance-mode" ${glanceMode ? "checked" : ""}>
        </label>
        <div class="cavity-card shared-card">
          <details class="advanced" data-cavity="shared"${sharedOpenAttr}>
            <summary>${esc(L("editor_shared_entities"))}</summary>
            <div class="hint" style="margin-bottom:8px;">${esc(L("editor_shared_entities_hint"))}</div>
            ${sharedRows}
            ${sharedHasOverrides ? `<button type="button" class="reset-btn" data-reset-shared="true">${esc(L("editor_reset_entities"))}</button>` : ""}
          </details>
        </div>
        ${cavityHTML}
      </div>`;

    this._attachListeners(root);
    this._hassSig = this._hassSignature(hass);
  }

  _attachListeners(root) {
    const hass = this._hass;

    const titleInput = root.getElementById("title-input");
    if (titleInput) {
      titleInput.addEventListener("change", () => {
        const value = titleInput.value.trim();
        if (value) this._config.title = value;
        else delete this._config.title;
        this._dispatch();
      });
    }

    root.querySelectorAll(".segmented button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetSingle = Number(btn.dataset.count) === 1;
        const wasSingle = this._isSingleMode();
        if (wasSingle) {
          // Preserve legacy Principal fields before switching to two cavities.
          this._migrateLegacyMain();
        } else {
          // Materialize Superior and Inferior before switching to one cavity.
          this._ensureConfigCavities();
        }
        if (targetSingle) {
          this._config.single_cavity = true;
          if (!isPlainObject(this._config.main_cavity)) this._config.main_cavity = {};
        } else {
          this._config.single_cavity = false;
          this._ensureConfigCavities();
        }
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    const showExtras = root.getElementById("show-extras");
    if (showExtras) {
      showExtras.addEventListener("change", () => {
        if (showExtras.checked) this._config.show_extras = true;
        else this._config.show_extras = false;
        this._dispatch();
      });
    }

    const showSyncClock = root.getElementById("show-sync-clock");
    if (showSyncClock) {
      showSyncClock.addEventListener("change", () => {
        if (showSyncClock.checked) this._config.show_sync_clock = true;
        else this._config.show_sync_clock = false;
        this._dispatch();
      });
    }

    const glanceMode = root.getElementById("glance-mode");
    if (glanceMode) {
      glanceMode.addEventListener("change", () => {
        if (glanceMode.checked) this._config.glance_mode = true;
        else this._config.glance_mode = false;
        this._dispatch();
      });
    }

    root.querySelectorAll(".mode-default-input").forEach((input) => {
      input.addEventListener("change", () => {
        const slot = input.dataset.cavity;
        const mode = input.dataset.mode;
        const field = input.dataset.modeField;
        if (!mode || !["temperature", "time"].includes(field)) return;
        const raw = input.value.trim();
        let value = null;
        if (raw !== "" && Number.isFinite(Number(raw))) {
          let result = Number(raw);
          const minAttr = input.getAttribute("min");
          const maxAttr = input.getAttribute("max");
          const stepAttr = input.getAttribute("step");
          const min = minAttr !== null && minAttr !== "" ? Number(minAttr) : -Infinity;
          const max = maxAttr !== null && maxAttr !== "" ? Number(maxAttr) : Infinity;
          if (Number.isFinite(min)) result = Math.max(min, result);
          if (Number.isFinite(max)) result = Math.min(max, result);
          const step = stepAttr !== null && stepAttr !== "" && stepAttr !== "any" ? Number(stepAttr) : 0;
          if (Number.isFinite(step) && step > 0) {
            const base = Number.isFinite(min) ? min : 0;
            result = base + Math.round((result - base) / step) * step;
          }
          result = Math.round(result * 1000) / 1000;
          if (Number.isFinite(min)) result = Math.max(min, result);
          if (Number.isFinite(max)) result = Math.min(max, result);
          value = result;
        }
        const target = this._storageForMainFields(slot);
        if (!target.mode_defaults || typeof target.mode_defaults !== "object") {
          target.mode_defaults = {};
        }
        const defaults = target.mode_defaults;
        const existing = defaults[mode];
        const entry =
          typeof existing === "number"
            ? { temperature: existing }
            : existing && typeof existing === "object"
              ? { ...existing }
              : {};
        if (value === null) delete entry[field];
        else entry[field] = value;
        if (Object.keys(entry).length) defaults[mode] = entry;
        else delete defaults[mode];
        if (!Object.keys(defaults).length) delete target.mode_defaults;
        if (value === null) {
          const fallback =
            field === "temperature"
              ? input.dataset.defaultTemperature
              : input.dataset.defaultTime;
          input.value = fallback !== undefined && fallback !== "" ? fallback : "";
        } else {
          input.value = String(value);
        }
        this._dispatch();
      });
    });

    root.querySelectorAll(".name-input").forEach((input) => {
      input.addEventListener("change", () => {
        const target = this._storageForMainFields(input.dataset.cavity);
        const value = input.value.trim();
        if (value) target.name = value;
        else delete target.name;
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    root.querySelectorAll(".prefix-input").forEach((input) => {
      input.addEventListener("change", () => {
        const target = this._storageForPhysical(input.dataset.cavity);
        const value = input.value.trim();
        if (value) target.prefix = value;
        else delete target.prefix;
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    root.querySelectorAll(".reset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.hasAttribute("data-reset-shared")) {
          delete this._config.entities;
        } else {
          const target = this._storageForPhysical(btn.dataset.resetCavity);
          if (target) delete target.entities;
        }
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    root.querySelectorAll("ha-entity-picker").forEach((picker) => {
      picker.hass = hass;
      const domains = String(picker.dataset.domain || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      if (domains.length) picker.includeDomains = domains;
      picker.addEventListener("value-changed", (e) => {
        const value = (e.detail && e.detail.value) || "";
        if (picker.dataset.draftField) {
          const target = this._storageForMainFields(picker.dataset.cavity);
          const field = picker.dataset.draftField;
          if (value) {
            if (!target.draft || typeof target.draft !== "object") {
              target.draft = {};
            }
            target.draft[field] = value;
          } else if (target.draft && typeof target.draft === "object") {
            delete target.draft[field];
            if (!Object.keys(target.draft).length) delete target.draft;
          }
          this._dispatch();
          return;
        }
        const key = picker.dataset.entityKey;
        if (picker.dataset.shared === "true") {
          if (!this._config.entities) this._config.entities = {};
          this._config.entities[key] = value;
        } else {
          const target = this._storageForPhysical(picker.dataset.cavity);
          if (!target.entities) target.entities = {};
          target.entities[key] = value;
        }
        this._dispatch();
      });
    });
  }
}

function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function esc(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

if (!customElements.get("oven-card-editor")) {
  customElements.define("oven-card-editor", OvenCardEditor);
}
