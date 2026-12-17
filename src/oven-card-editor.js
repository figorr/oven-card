import { t } from "./translations.js";
import {
  CAVITY_KEYS,
  ENTITY_SPECS,
  SHARED_KEYS,
  cavityNameKey,
  detectOvenPrefixes,
  prettyPrefix,
  resolveEntities,
  resolveSharedEntities,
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
  textarea.mode-defaults-input {
    width: 100%; padding: 8px 10px; border: 1px solid var(--divider-color, rgba(0,0,0,0.15));
    border-radius: 6px; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    background: var(--card-background-color, var(--ha-card-background, #fff));
    color: var(--primary-text-color, #212121); outline: none; box-sizing: border-box; resize: vertical;
  }
  textarea.mode-defaults-input:focus { border-color: var(--primary-color, #03a9f4); }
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
    }
  }

  _dispatch() {
    this._suppressRender = true;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: this._config },
      bubbles: true,
      composed: true,
    }));
  }

  _detectedPrefixes() {
    return detectOvenPrefixes(this._hass);
  }

  _effectiveCavities() {
    const c = this._config;
    if (Array.isArray(c.cavities) && c.cavities.length) {
      return c.cavities.slice(0, 2).map((def) => ({ ...(def || {}) }));
    }
    const detected = this._detectedPrefixes();
    if (detected.length) {
      return detected.slice(0, 2).map((prefix) => ({ prefix }));
    }
    return [{}];
  }

  _ensureConfigCavities() {
    if (!Array.isArray(this._config.cavities) || !this._config.cavities.length) {
      this._config.cavities = this._effectiveCavities();
    }
    return this._config.cavities;
  }

  _suggestedName(prefix) {
    const key = cavityNameKey(prefix);
    if (key) return t(this._hass, key);
    return prettyPrefix(prefix);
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
    const cavities = this._effectiveCavities();
    const count = cavities.length > 1 ? 2 : 1;
    const showExtras = c.show_extras !== false;
    const glanceMode = c.glance_mode === true;
    const sharedOverrides = c.entities || {};
    const sharedAuto = resolveSharedEntities(hass, cavities, {});
    const sharedHasOverrides = Object.keys(sharedOverrides).length > 0;
    const sharedOpenAttr = this._openAdvanced.shared ? " open" : "";

    const pickerHTML = (key, value, attrs) => {
      const spec = ENTITY_SPECS[key];
      const label = L(`entity_${key}`);
      return `<div class="entity-row">
        <label class="field-label">${esc(label)}</label>
        <ha-entity-picker
          data-entity-key="${esc(key)}"
          data-domain="${esc(spec.domain)}"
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

    const cavityHTML = cavities.map((cav, i) => {
      const prefix = ((cav && cav.prefix) || "").trim();
      const nameValue = (cav && cav.name) || "";
      const autoResolved = resolveEntities(hass, { prefix });
      const overrides = (cav && cav.entities) || {};
      const hasOverrides = Object.keys(overrides).length > 0;
      const openAttr = this._openAdvanced[String(i)] ? " open" : "";

      const entityRows = CAVITY_KEYS.map((key) => {
        const hasOwn = Object.prototype.hasOwnProperty.call(overrides, key);
        const value = hasOwn ? overrides[key] || "" : autoResolved[key] || "";
        return pickerHTML(key, value, `data-cavity="${i}"`);
      }).join("");

      const draft = (cav && cav.draft) || {};
      const draftOpenAttr = this._openAdvanced[`draft-${i}`] ? " open" : "";
      const draftPicker = (field, domain, labelKey) => `<div class="entity-row">
        <label class="field-label">${esc(L(labelKey))}</label>
        <ha-entity-picker
          data-draft-field="${esc(field)}"
          data-cavity="${i}"
          data-domain="${esc(domain)}"
          value="${esc(typeof draft[field] === "string" ? draft[field] : "")}"
        ></ha-entity-picker>
      </div>`;
      const draftRows = [
        draftPicker("mode", "input_text", "editor_draft_mode"),
        draftPicker("temperature", "input_number", "editor_draft_temperature"),
        draftPicker("time", "input_number", "editor_draft_time"),
      ].join("");

      const defaultsOpenAttr = this._openAdvanced[`defaults-${i}`] ? " open" : "";
      const defaultsValue =
        cav && cav.mode_defaults && typeof cav.mode_defaults === "object"
          ? JSON.stringify(cav.mode_defaults, null, 2)
          : "";

      return `<div class="cavity-card">
        <div class="cavity-title">${esc(L("editor_cavity", { n: i + 1 }))}${nameValue ? ` · ${esc(nameValue)}` : ""}</div>
        <div class="field-row">
          <div>
            <label class="field-label">${esc(L("editor_name"))}</label>
            <input type="text" class="name-input" data-cavity="${i}"
              value="${esc(nameValue)}" placeholder="${esc(L("editor_name_placeholder"))}">
          </div>
          <div>
            <label class="field-label">${esc(L("editor_prefix"))}</label>
            <input type="text" class="prefix-input" data-cavity="${i}"
              value="${esc(prefix)}" list="oc-prefixes" autocomplete="off">
          </div>
        </div>
        <div class="hint">${esc(L("editor_prefix_hint"))}</div>
        <div class="hint">${
          detected.length
            ? esc(L("editor_detected", { list: detected.join(", ") }))
            : esc(L("editor_none_detected"))
        }</div>
        <details class="advanced" data-cavity="draft-${i}"${draftOpenAttr}>
          <summary>${esc(L("editor_shared_draft"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_shared_draft_hint"))}</div>
          ${draftRows}
        </details>
        <details class="advanced" data-cavity="defaults-${i}"${defaultsOpenAttr}>
          <summary>${esc(L("editor_mode_defaults"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_mode_defaults_hint"))}</div>
          <textarea class="mode-defaults-input" data-cavity="${i}" rows="4" spellcheck="false">${esc(defaultsValue)}</textarea>
        </details>
        <details class="advanced" data-cavity="${i}"${openAttr}>
          <summary>${esc(L("editor_advanced"))}</summary>
          <div class="hint" style="margin-bottom:8px;">${esc(L("editor_entities_hint"))}</div>
          ${entityRows}
          ${hasOverrides ? `<button type="button" class="reset-btn" data-reset-cavity="${i}">${esc(L("editor_reset_entities"))}</button>` : ""}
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
        const newCount = Number(btn.dataset.count);
        const current = this._effectiveCavities();
        const next = newCount === 2
          ? [current[0] || {}, current[1] || {}]
          : [current[0] || {}];
        this._config.cavities = next;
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

    const glanceMode = root.getElementById("glance-mode");
    if (glanceMode) {
      glanceMode.addEventListener("change", () => {
        if (glanceMode.checked) this._config.glance_mode = true;
        else this._config.glance_mode = false;
        this._dispatch();
      });
    }

    root.querySelectorAll(".mode-defaults-input").forEach((textarea) => {
      textarea.addEventListener("change", () => {
        const i = Number(textarea.dataset.cavity);
        const list = this._ensureConfigCavities();
        if (!list[i]) list[i] = {};
        const raw = textarea.value.trim();
        if (!raw) {
          delete list[i].mode_defaults;
          this._dispatch();
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("mode_defaults must be a JSON object");
          }
          list[i].mode_defaults = parsed;
          this._dispatch();
        } catch (err) {
          // Keep the previous valid config and restore the textarea content.
          const previous =
            list[i].mode_defaults && typeof list[i].mode_defaults === "object"
              ? JSON.stringify(list[i].mode_defaults, null, 2)
              : "";
          textarea.value = previous;
        }
      });
    });

    root.querySelectorAll(".name-input").forEach((input) => {
      input.addEventListener("change", () => {
        const i = Number(input.dataset.cavity);
        const list = this._ensureConfigCavities();
        if (!list[i]) list[i] = {};
        const value = input.value.trim();
        if (value) list[i].name = value;
        else delete list[i].name;
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    root.querySelectorAll(".prefix-input").forEach((input) => {
      input.addEventListener("change", () => {
        const i = Number(input.dataset.cavity);
        const list = this._ensureConfigCavities();
        if (!list[i]) list[i] = {};
        const value = input.value.trim();
        if (value) list[i].prefix = value;
        else delete list[i].prefix;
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
          const i = Number(btn.dataset.resetCavity);
          const list = this._ensureConfigCavities();
          if (list[i]) delete list[i].entities;
        }
        this._dispatch();
        this._suppressRender = false;
        this._render();
      });
    });

    root.querySelectorAll("ha-entity-picker").forEach((picker) => {
      picker.hass = hass;
      const domain = picker.dataset.domain;
      if (domain) picker.includeDomains = [domain];
      picker.addEventListener("value-changed", (e) => {
        const value = (e.detail && e.detail.value) || "";
        if (picker.dataset.draftField) {
          const i = Number(picker.dataset.cavity);
          const field = picker.dataset.draftField;
          const list = this._ensureConfigCavities();
          if (!list[i]) list[i] = {};
          if (value) {
            if (!list[i].draft || typeof list[i].draft !== "object") {
              list[i].draft = {};
            }
            list[i].draft[field] = value;
          } else if (list[i].draft && typeof list[i].draft === "object") {
            delete list[i].draft[field];
            if (!Object.keys(list[i].draft).length) delete list[i].draft;
          }
          this._dispatch();
          return;
        }
        const key = picker.dataset.entityKey;
        if (picker.dataset.shared === "true") {
          if (!this._config.entities) this._config.entities = {};
          this._config.entities[key] = value;
        } else {
          const i = Number(picker.dataset.cavity);
          const list = this._ensureConfigCavities();
          if (!list[i]) list[i] = {};
          if (!list[i].entities) list[i].entities = {};
          list[i].entities[key] = value;
        }
        this._dispatch();
      });
    });
  }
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
