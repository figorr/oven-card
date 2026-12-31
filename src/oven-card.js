import "./oven-card-editor.js";
import { t } from "./translations.js";
import { modeOrderRank, translateMode } from "./modes.js";
import {
  fetchModeSpecs,
  modeDefaultsForUnit,
  modeSpecForMode,
} from "./mode-specs.js";
import {
  detectOvenPrefixes,
  resolveCardEntities,
  resolveSharedEntities,
  cavityNameKey,
  prettyPrefix,
} from "./localthings.js";

const STYLE = `
  :host {
    --oc-gap: 12px;
    --oc-radius: 16px;
    --oc-accent: var(--primary-color, #ff7043);
    --oc-green: #4caf50;
    --oc-blue: #1e88e5;
    --oc-brand: #ea580c;
    --oc-brand-grad: linear-gradient(135deg, #fb923c, #ea580c 55%, #9a3412);
    --oc-amber: #ff9800;
    --oc-red: #ff5722;
    --oc-muted: var(--secondary-text-color, #727272);
    --oc-text: var(--primary-text-color, #212121);
    --oc-border: var(--divider-color, rgba(0, 0, 0, 0.08));
    --oc-surface: var(--secondary-background-color, #f5f5f5);
    --oc-input-bg: var(--card-background-color, var(--ha-card-background, #fff));
    --oc-transition: 0.2s ease;
  }
  .oven-card {
    position: relative;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border-radius: var(--oc-radius);
    padding: 18px;
    box-shadow: var(--ha-card-box-shadow, 0 2px 4px rgba(0, 0, 0, 0.08));
    border: 1px solid var(--ha-card-border-color, rgba(0, 0, 0, 0.04));
    color: var(--oc-text);
    container-type: inline-size;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .brand-icon {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 42px;
    height: 42px;
    border-radius: 14px;
    color: #fff;
    background: var(--oc-brand-grad);
    box-shadow: 0 6px 16px rgba(234, 88, 12, 0.34);
    box-shadow: 0 6px 16px color-mix(in srgb, #ea580c 34%, transparent);
  }
  .brand-icon ha-icon {
    --mdc-icon-size: 24px;
    pointer-events: none;
  }
  .header-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .sync-clock {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: var(--oc-gap);
    padding: 8px 10px 8px 12px;
    border-radius: 14px;
    background: var(--oc-surface);
    border: 1px solid var(--oc-border);
  }
  .sync-clock-info {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .sync-clock-info > ha-icon {
    --mdc-icon-size: 18px;
    color: var(--oc-muted);
    flex: none;
  }
  .sync-clock-text {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 2px 7px;
    min-width: 0;
  }
  .clock-time {
    font-size: 15px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.3px;
    color: var(--oc-text);
  }
  .clock-last-sync {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.2px;
    color: var(--oc-muted);
    white-space: nowrap;
  }
  .clock-sync {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex: none;
    min-height: 32px;
    padding: 6px 10px;
    border: 1px solid color-mix(in srgb, var(--oc-accent) 24%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--oc-accent) 12%, transparent);
    color: var(--oc-accent);
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    transition: background var(--oc-transition), transform 0.08s ease;
  }
  .clock-sync:hover { background: color-mix(in srgb, var(--oc-accent) 22%, transparent); }
  .clock-sync:active { transform: scale(0.97); }
  .clock-sync ha-icon { --mdc-icon-size: 16px; pointer-events: none; }
  .clock-sync span { pointer-events: none; }
  .clock-sync:disabled { opacity: 0.4; cursor: default; }
  .titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .title {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.2px;
    line-height: 1.2;
    color: var(--oc-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .subtitle {
    margin-top: 1px;
    font-size: 12px;
    line-height: 1.3;
    color: var(--oc-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .header-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    color: color-mix(in srgb, var(--oc-status) 74%, var(--oc-text));
    background: color-mix(in srgb, var(--oc-status) 13%, transparent);
    border: 1px solid color-mix(in srgb, var(--oc-status) 22%, transparent);
  }
  .header-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--oc-status);
    flex: none;
  }
  .header-status.status-ready { --oc-status: var(--oc-accent); }
  .header-status.status-preheat { --oc-status: var(--oc-amber); }
  .header-status.status-scheduled { --oc-status: var(--oc-blue); }
  .header-status.status-cooking { --oc-status: var(--oc-red); }
  .header-status.status-pause { --oc-status: var(--oc-amber); }
  .header-status.status-finish { --oc-status: var(--oc-green); }
  .header-status.status-unavailable,
  .header-status.status-idle { --oc-status: var(--oc-muted); }
  .header-status.status-cooking .header-status-dot,
  .header-status.status-preheat .header-status-dot {
    animation: oc-pulse 1.6s ease-in-out infinite;
  }
  .shared-bar {
    background: var(--oc-surface);
    border: 1px solid var(--oc-border);
    border-radius: 14px;
    padding: 10px 12px;
    margin-bottom: var(--oc-gap);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .shared-status {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .shared-controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .shared-color { max-width: 230px; }
  .cavities {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: var(--oc-gap);
    align-items: start;
  }
  .cavity {
    --oc-state: var(--oc-muted);
    background: var(--oc-surface);
    border: 1px solid var(--oc-border);
    border-radius: 14px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    transition: background-color var(--oc-transition), border-color var(--oc-transition), box-shadow var(--oc-transition);
  }
  .cavity.status-ready { --oc-state: var(--oc-accent); }
  .cavity.status-preheat { --oc-state: var(--oc-amber); }
  .cavity.status-scheduled { --oc-state: var(--oc-blue); }
  .cavity.status-cooking { --oc-state: var(--oc-red); }
  .cavity.status-pause { --oc-state: var(--oc-amber); }
  .cavity.status-finish { --oc-state: var(--oc-green); }
  .cavity.status-unavailable { --oc-state: var(--oc-muted); opacity: 0.8; }
  .cavity.is-active {
    background: color-mix(in srgb, var(--oc-state) 18%, var(--oc-surface));
    border-color: color-mix(in srgb, var(--oc-state) 60%, transparent);
    box-shadow:
      inset 0 4px 0 var(--oc-state),
      0 8px 22px color-mix(in srgb, var(--oc-state) 22%, transparent);
  }
  .cavity.is-active .cavity-name {
    color: color-mix(in srgb, var(--oc-state) 78%, var(--oc-text));
  }
  .cavity.is-active .status-pill {
    background: color-mix(in srgb, var(--oc-state) 28%, var(--oc-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--oc-state) 42%, transparent);
  }
  .cavity.status-cooking .status-pill ha-icon,
  .cavity.status-preheat .status-pill ha-icon {
    animation: oc-pulse 1.6s ease-in-out infinite;
  }
  @keyframes oc-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.35; }
  }
  @media (prefers-reduced-motion: reduce) {
    .cavity.status-cooking .status-pill ha-icon,
    .cavity.status-preheat .status-pill ha-icon,
    .header-status.status-cooking .header-status-dot,
    .header-status.status-preheat .header-status-dot { animation: none; }
    .gauge .gauge-progress, .progress-fill { transition: none; }
  }
  .cavity-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .cavity-name {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--oc-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px 4px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.2px;
    white-space: nowrap;
    color: var(--oc-state);
    background: color-mix(in srgb, var(--oc-state) 14%, transparent);
  }
  .status-pill ha-icon { --mdc-icon-size: 15px; }
  .alert {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 7px 9px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    background: color-mix(in srgb, var(--oc-red) 12%, transparent);
    color: var(--oc-red);
  }
  .alert ha-icon { --mdc-icon-size: 16px; flex-shrink: 0; }
  .cavity-main {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .gauge {
    position: relative;
    width: 122px;
    height: 122px;
    flex: 0 0 122px;
    cursor: pointer;
  }
  .gauge svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .gauge circle {
    fill: none;
    stroke-width: 8;
    transform: rotate(-90deg);
    transform-origin: 50% 50%;
    transform-box: fill-box;
  }
  .gauge .gauge-bg {
    stroke: color-mix(in srgb, var(--oc-muted) 16%, transparent);
  }
  .gauge .gauge-progress {
    stroke: var(--oc-state);
    stroke-linecap: round;
    transition: stroke-dashoffset 0.6s ease, stroke 0.3s ease;
  }
  .gauge-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }
  .gauge-temp {
    display: flex;
    align-items: baseline;
    gap: 1px;
    font-size: 27px;
    font-weight: 800;
    line-height: 1;
    color: var(--oc-text);
    font-variant-numeric: tabular-nums;
  }
  .gauge-temp .unit {
    font-size: 12px;
    font-weight: 600;
    color: var(--oc-muted);
  }
  .gauge-label {
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    color: var(--oc-muted);
    margin-top: 5px;
  }
  .facts {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .fact {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    font-size: 12.5px;
    color: var(--oc-text);
  }
  .fact.fact-col {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
  }
  .fact-line {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .fact ha-icon {
    --mdc-icon-size: 17px;
    color: var(--oc-state);
    flex-shrink: 0;
  }
  .fact-label {
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: var(--oc-muted);
    white-space: nowrap;
  }
  .fact-value {
    margin-left: auto;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .oven-schedule-times {
    display: grid;
    grid-template-columns: 17px auto auto minmax(0, 1fr);
    grid-template-rows: auto auto;
    column-gap: 7px;
    row-gap: 6px;
    align-items: center;
    min-width: 0;
  }
  .oven-schedule-times .fact {
    display: contents;
  }
  .oven-schedule-times .fact > ha-icon { grid-column: 1; }
  .oven-schedule-times .fact > .fact-label { grid-column: 2; }
  .oven-schedule-times .fact > .fact-value {
    grid-column: 4;
    margin-left: 0;
    justify-self: end;
  }
  .oven-schedule-start > ha-icon,
  .oven-schedule-start > .fact-label,
  .oven-schedule-start > .fact-value { grid-row: 1; }
  .oven-schedule-finish > ha-icon,
  .oven-schedule-finish > .fact-label,
  .oven-schedule-finish > .fact-value { grid-row: 2; }
  .oven-schedule-times .oven-schedule-edit-btn {
    grid-column: 3;
    grid-row: 1 / span 2;
    align-self: stretch;
    justify-self: center;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 30px;
    padding: 3px 6px;
    border: 1px dashed color-mix(in srgb, var(--oc-blue) 45%, transparent);
    border-radius: 8px;
    background: transparent;
    color: var(--oc-text);
    cursor: pointer;
  }
  .oven-schedule-edit-btn:hover {
    border-color: var(--oc-blue);
    color: var(--oc-blue);
    background: color-mix(in srgb, var(--oc-blue) 10%, transparent);
  }
  .oven-schedule-edit-btn ha-icon {
    --mdc-icon-size: 17px;
    color: currentColor;
    flex-shrink: 0;
  }
  .progress-track {
    height: 4px;
    border-radius: 2px;
    background: color-mix(in srgb, var(--oc-muted) 16%, transparent);
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    border-radius: 2px;
    background: var(--oc-state);
    transition: width 0.5s ease, background 0.3s ease;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 7px;
    border-radius: 6px;
    font-size: 10.5px;
    font-weight: 600;
    white-space: nowrap;
    background: color-mix(in srgb, var(--oc-muted) 10%, transparent);
    color: var(--oc-muted);
  }
  .chip ha-icon { --mdc-icon-size: 13px; }
  .chip.warn {
    background: color-mix(in srgb, var(--oc-amber) 18%, transparent);
    color: var(--oc-amber);
  }
  .chip.danger {
    background: color-mix(in srgb, var(--oc-red) 16%, transparent);
    color: var(--oc-red);
  }
  .chip.ok {
    background: color-mix(in srgb, var(--oc-green) 14%, transparent);
    color: var(--oc-green);
  }
  .controls {
    border-top: 1px solid var(--oc-border);
    padding-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .control-error {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 7px 9px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--oc-red) 12%, transparent);
    color: var(--oc-red);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.35;
  }
  .control-error ha-icon { --mdc-icon-size: 16px; flex-shrink: 0; }
  .control-hint {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 7px 9px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--oc-amber) 12%, transparent);
    color: var(--oc-amber);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.35;
  }
  .control-hint ha-icon { --mdc-icon-size: 16px; flex-shrink: 0; }
  .control-label {
    display: block;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.7px;
    color: var(--oc-muted);
    margin-bottom: 4px;
  }
  .control-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-height: 30px;
    margin-bottom: 4px;
  }
  .control-head .control-label { margin-bottom: 0; }
  .control-head-actions {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }
  .timer-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 30px;
    padding: 4px 7px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    font-family: inherit;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.2px;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    box-sizing: border-box;
    transition: background var(--oc-transition), color var(--oc-transition), border-color var(--oc-transition), opacity var(--oc-transition), transform 0.1s ease;
  }
  .timer-toggle ha-icon,
  .timer-toggle-label { pointer-events: none; }
  .timer-toggle ha-icon { --mdc-icon-size: 14px; }
  .timer-toggle.is-timed {
    color: var(--oc-green);
    background: color-mix(in srgb, var(--oc-green) 12%, transparent);
    border-color: color-mix(in srgb, var(--oc-green) 28%, transparent);
  }
  .timer-toggle.is-indefinite {
    color: var(--oc-red);
    background: color-mix(in srgb, var(--oc-red) 13%, transparent);
    border-color: color-mix(in srgb, var(--oc-red) 32%, transparent);
  }
  .timer-toggle.is-disabled {
    color: var(--oc-muted);
    background: color-mix(in srgb, var(--oc-muted) 9%, transparent);
    border-color: var(--oc-border);
  }
  .timer-toggle:not(:disabled):hover {
    background: color-mix(in srgb, currentColor 18%, transparent);
  }
  .timer-toggle:not(:disabled):active { transform: scale(0.96); }
  .timer-toggle:disabled { cursor: default; opacity: 1; }
  .timer-toggle.edit-toggle {
    color: var(--oc-blue);
    background: color-mix(in srgb, var(--oc-blue) 12%, transparent);
    border-color: color-mix(in srgb, var(--oc-blue) 28%, transparent);
  }
  .timer-toggle.edit-toggle:not(:disabled):hover {
    background: color-mix(in srgb, var(--oc-blue) 22%, transparent);
  }
  .active-edit-actions {
    display: flex;
    gap: 6px;
    margin-top: 5px;
  }
  .active-edit-actions .reset-btn,
  .oven-schedule-buttons .reset-btn {
    flex: 1;
    min-height: 30px;
    margin-top: 0;
    padding: 5px 10px;
    border: 1px solid color-mix(in srgb, var(--oc-blue) 28%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--oc-blue) 12%, transparent);
    color: var(--oc-blue);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
    text-align: center;
    cursor: pointer;
  }
  .active-edit-actions .reset-btn:hover,
  .oven-schedule-buttons .reset-btn:hover {
    background: color-mix(in srgb, var(--oc-blue) 22%, transparent);
    color: var(--oc-blue);
  }
  .active-edit-actions .reset-btn ha-icon,
  .oven-schedule-buttons .reset-btn ha-icon { --mdc-icon-size: 15px; pointer-events: none; }
  .active-edit-actions .active-edit-confirm ha-icon,
  .oven-schedule-buttons .active-edit-confirm ha-icon { color: var(--oc-green); }
  .active-edit-actions .active-edit-cancel ha-icon,
  .oven-schedule-buttons .active-edit-cancel ha-icon { color: var(--oc-red); }
  .oven-schedule-buttons .reset-btn,
  .stop-confirm-actions .reset-btn {
    background: var(--oc-input-bg);
    border-color: color-mix(in srgb, var(--oc-blue) 45%, var(--oc-border));
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  }
  .oven-schedule-buttons .reset-btn:hover,
  .stop-confirm-actions .reset-btn:hover {
    background: color-mix(in srgb, var(--oc-blue) 16%, var(--oc-input-bg));
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.24);
  }
  .mode-select {
    width: 100%;
    padding: 9px 10px;
    border-radius: 9px;
    border: 1px solid var(--oc-border);
    background: var(--oc-input-bg);
    color: var(--oc-text);
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 600;
    outline: none;
    cursor: pointer;
    box-sizing: border-box;
  }
  .mode-select:focus {
    border-color: var(--oc-accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--oc-accent) 20%, transparent);
  }
  .mode-select:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .steppers {
    display: grid;
    grid-template-columns: minmax(0, 0.86fr) minmax(0, 1.14fr);
    gap: 8px;
  }
  .time-split {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .time-part {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0;
    height: 38px;
    padding: 0 2px;
    border: 1px solid var(--oc-border);
    border-radius: 9px;
    background: var(--oc-input-bg);
    box-sizing: border-box;
  }
  .time-step-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    width: 18px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--oc-accent);
    cursor: pointer;
    flex-shrink: 0;
    transition: background var(--oc-transition);
  }
  .time-step-btn ha-icon { --mdc-icon-size: 14px; pointer-events: none; }
  .time-step-btn:not(:disabled):hover { background: color-mix(in srgb, var(--oc-accent) 10%, transparent); }
  .time-step-btn:not(:disabled):active { background: color-mix(in srgb, var(--oc-accent) 20%, transparent); }
  .time-step-btn:disabled { opacity: 0.3; cursor: default; }
  .time-part:focus-within {
    border-color: var(--oc-accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--oc-accent) 20%, transparent);
  }
  .time-input {
    width: 100%;
    min-width: 0;
    max-width: 28px;
    height: 32px;
    border: none;
    background: transparent;
    outline: none;
    text-align: center;
    font-family: inherit;
    font-size: 15px;
    font-weight: 700;
    line-height: 32px;
    color: var(--oc-text);
    padding: 0;
    font-variant-numeric: tabular-nums;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .time-input::-webkit-outer-spin-button,
  .time-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .time-input:focus { color: var(--oc-accent); }
  .time-input:disabled { opacity: 0.5; }
  .time-unit {
    font-size: 11px;
    font-weight: 600;
    color: var(--oc-muted);
    flex-shrink: 0;
  }
  .stepper-box {
    display: flex;
    align-items: center;
    border-radius: 9px;
    border: 1px solid var(--oc-border);
    background: var(--oc-input-bg);
    overflow: hidden;
  }
  .step-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 38px;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    border: none;
    background: transparent;
    color: var(--oc-accent);
    cursor: pointer;
    flex-shrink: 0;
    transition: background var(--oc-transition);
  }
  .step-btn:hover { background: color-mix(in srgb, var(--oc-accent) 10%, transparent); }
  .step-btn:active { background: color-mix(in srgb, var(--oc-accent) 20%, transparent); }
  .step-btn ha-icon { --mdc-icon-size: 18px; pointer-events: none; }
  .step-btn:disabled { opacity: 0.35; cursor: default; background: transparent; }
  .stepper-value {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 3px;
  }
  .stepper-input {
    width: 100%;
    min-width: 0;
    max-width: 64px;
    border: none;
    background: transparent;
    outline: none;
    text-align: right;
    font-family: inherit;
    font-size: 16px;
    font-weight: 700;
    color: var(--oc-text);
    padding: 0;
    font-variant-numeric: tabular-nums;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .stepper-input::-webkit-outer-spin-button,
  .stepper-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .stepper-input:focus { color: var(--oc-accent); }
  .stepper-input:disabled { opacity: 0.5; }
  .stepper-unit {
    font-size: 11px;
    font-weight: 600;
    color: var(--oc-muted);
    flex-shrink: 0;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .btn-action {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 12px;
    border-radius: 10px;
    border: none;
    cursor: pointer;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    transition: all var(--oc-transition);
  }
  .btn-action ha-icon { --mdc-icon-size: 18px; pointer-events: none; }
  .btn-action:not(:disabled):active { transform: scale(0.97); }
  .btn-start {
    background: var(--oc-accent);
    color: #fff;
    box-shadow: 0 2px 6px color-mix(in srgb, var(--oc-accent) 30%, transparent);
  }
  .btn-start:not(:disabled):hover { filter: brightness(1.06); }
  .btn-start:disabled {
    background: color-mix(in srgb, var(--oc-muted) 18%, transparent);
    color: var(--oc-muted);
    box-shadow: none;
    cursor: default;
  }
  .btn-stop {
    background: color-mix(in srgb, var(--oc-red) 12%, transparent);
    color: var(--oc-red);
  }
  .btn-stop:not(:disabled):hover {
    background: var(--oc-red);
    color: #fff;
  }
  .btn-stop:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .btn-schedule {
    background: color-mix(in srgb, var(--oc-blue) 12%, transparent);
    color: var(--oc-blue);
  }
  .btn-schedule:not(:disabled):hover {
    background: var(--oc-blue);
    color: #fff;
  }
  .btn-schedule:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .btn-schedule.is-pending {
    background: var(--oc-blue);
    color: #fff;
  }
  .schedule-editor {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--oc-blue) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--oc-blue) 30%, transparent);
  }
  .schedule-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: var(--oc-muted);
  }
  .schedule-time-controls {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .schedule-time-part {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 38px;
    padding: 0 4px 0 6px;
    border-radius: 9px;
    border: 1px solid var(--oc-border);
    background: var(--oc-input-bg);
    box-sizing: border-box;
  }
  .schedule-time-part:focus-within {
    border-color: var(--oc-blue);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--oc-blue) 20%, transparent);
  }
  .schedule-time-input {
    width: 28px;
    border: none;
    background: transparent;
    color: var(--oc-text);
    font-family: inherit;
    font-size: 15px;
    font-weight: 700;
    text-align: center;
    outline: none;
    padding: 0;
    font-variant-numeric: tabular-nums;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .schedule-time-input::-webkit-outer-spin-button,
  .schedule-time-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .schedule-time-arrows {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .schedule-arrow {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 15px;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--oc-accent);
    cursor: pointer;
  }
  .schedule-arrow ha-icon { --mdc-icon-size: 15px; pointer-events: none; }
  .schedule-arrow:hover { background: color-mix(in srgb, var(--oc-accent) 12%, transparent); }
  .schedule-arrow:active { background: color-mix(in srgb, var(--oc-accent) 22%, transparent); }
  .schedule-time-unit {
    font-size: 11px;
    font-weight: 600;
    color: var(--oc-muted);
  }
  .oven-schedule-editor { margin-top: 8px; }
  .oven-schedule-buttons {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 100%;
  }
  .stop-confirm-editor {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--oc-red) 10%, var(--oc-input-bg));
    border: 1px solid color-mix(in srgb, var(--oc-red) 38%, transparent);
  }
  .stop-confirm-head {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .stop-confirm-head ha-icon {
    --mdc-icon-size: 16px;
    color: var(--oc-red);
    flex-shrink: 0;
  }
  .stop-confirm-title {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
    color: var(--oc-red);
  }
  .stop-confirm-countdown {
    margin-left: auto;
    font-size: 10px;
    font-weight: 600;
    color: var(--oc-muted);
    white-space: nowrap;
  }
  .stop-confirm-editor .active-edit-actions { margin-top: 0; }
  .edit-layer {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
    border-radius: var(--oc-radius);
    overflow: hidden;
  }
  .edit-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.42);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    cursor: pointer;
  }
  .edit-dialog {
    position: relative;
    width: 100%;
    max-width: 360px;
    max-height: 100%;
    overflow: auto;
    padding: 16px;
    border-radius: 20px;
    background: var(--oc-input-bg);
    border: 1px solid var(--oc-border);
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
    outline: none;
    box-sizing: border-box;
  }
  .edit-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  .edit-title-wrap {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
  }
  .edit-title-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 11px;
    color: #fff;
    background: var(--oc-brand-grad);
    box-shadow: 0 4px 12px rgba(234, 88, 12, 0.3);
  }
  .edit-title-icon ha-icon { --mdc-icon-size: 19px; pointer-events: none; }
  .edit-title {
    font-size: 15px;
    font-weight: 700;
    line-height: 1.25;
    color: var(--oc-text);
  }
  .edit-hint {
    margin-top: 2px;
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--oc-muted);
  }
  .edit-close {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--oc-muted);
    cursor: pointer;
  }
  .edit-close:hover {
    background: color-mix(in srgb, var(--oc-muted) 12%, transparent);
    color: var(--oc-text);
  }
  .edit-close ha-icon { --mdc-icon-size: 16px; pointer-events: none; }
  .edit-body { margin-top: 14px; }
  .edit-dialog .field .control-head { display: none; }
  .edit-dialog .stepper-box,
  .edit-dialog .time-part,
  .edit-dialog .schedule-time-part {
    background: color-mix(in srgb, var(--oc-text) 4%, transparent);
  }
  .edit-dialog .schedule-editor {
    background: color-mix(in srgb, var(--oc-text) 4%, transparent);
    border-color: var(--oc-border);
  }
  .edit-dialog .step-btn,
  .edit-dialog .time-step-btn,
  .edit-dialog .schedule-arrow {
    color: var(--oc-brand);
  }
  .edit-dialog .step-btn:hover,
  .edit-dialog .time-step-btn:not(:disabled):hover,
  .edit-dialog .schedule-arrow:hover {
    background: color-mix(in srgb, var(--oc-brand) 10%, transparent);
  }
  .edit-dialog .step-btn:active,
  .edit-dialog .time-step-btn:not(:disabled):active,
  .edit-dialog .schedule-arrow:active {
    background: color-mix(in srgb, var(--oc-brand) 20%, transparent);
  }
  .edit-dialog .time-part:focus-within,
  .edit-dialog .stepper-box:focus-within,
  .edit-dialog .schedule-time-part:focus-within {
    border-color: var(--oc-brand);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--oc-brand) 20%, transparent);
  }
  .edit-dialog .oven-schedule-editor { margin-top: 0; }
  .edit-dialog .active-edit-actions { margin-top: 14px; }
  .edit-dialog .edit-dialog-actions { gap: 8px; }
  .edit-dialog .oven-schedule-buttons { gap: 8px; }
  .edit-dialog .reset-btn {
    flex: 1;
    min-height: 40px;
    margin-top: 0;
    padding: 10px 12px;
    border: none;
    border-radius: 10px;
    background: color-mix(in srgb, var(--oc-muted) 12%, transparent);
    color: var(--oc-text);
    box-shadow: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0;
    text-align: center;
    cursor: pointer;
  }
  .edit-dialog .reset-btn ha-icon {
    --mdc-icon-size: 18px;
    pointer-events: none;
    color: inherit;
  }
  .edit-dialog .reset-btn:active { transform: scale(0.97); }
  .edit-dialog .active-edit-confirm {
    background: color-mix(in srgb, var(--oc-green) 14%, transparent);
    color: var(--oc-green);
  }
  .edit-dialog .active-edit-confirm:hover {
    background: var(--oc-green);
    color: #fff;
  }
  .edit-dialog .active-edit-cancel {
    background: color-mix(in srgb, var(--oc-red) 12%, transparent);
    color: var(--oc-red);
  }
  .edit-dialog .active-edit-cancel:hover {
    background: var(--oc-red);
    color: #fff;
  }
  .cavity.is-active .btn-stop:not(:disabled) {
    background: var(--oc-red);
    color: #fff;
  }
  .extras {
    border-top: 1px solid var(--oc-border);
    padding-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .extras-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(104px, 1fr));
    gap: 6px;
  }
  .extra-tile {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: color-mix(in srgb, var(--oc-muted) 9%, transparent);
    color: var(--oc-muted);
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--oc-transition);
    text-align: left;
    min-width: 0;
  }
  .extra-tile ha-icon { --mdc-icon-size: 16px; flex-shrink: 0; pointer-events: none; }
  .extra-tile span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }
  .extra-tile.action { color: var(--oc-text); }
  .extra-tile:not(:disabled):hover {
    border-color: color-mix(in srgb, var(--oc-accent) 40%, transparent);
    color: var(--oc-accent);
  }
  .extra-tile.on {
    background: color-mix(in srgb, var(--oc-accent) 16%, transparent);
    color: var(--oc-accent);
    border-color: color-mix(in srgb, var(--oc-accent) 35%, transparent);
  }
  .extra-tile:not(:disabled):active { transform: scale(0.96); }
  .extra-tile:disabled { opacity: 0.4; cursor: default; }
  .empty-state {
    padding: 26px 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    color: var(--oc-muted);
    font-size: 13px;
  }
  .empty-state ha-icon { --mdc-icon-size: 38px; opacity: 0.5; }
  .empty-state small { font-size: 11.5px; opacity: 0.85; max-width: 320px; }
  @container (max-width: 370px) {
    .steppers { grid-template-columns: 1fr; }
    .time-step-btn { width: 28px; }
    .time-input { max-width: 46px; font-size: 16px; }
    .btn-action { padding: 9px 8px; font-size: 12px; gap: 4px; }
    .btn-action ha-icon { --mdc-icon-size: 16px; }
    .gauge { width: 102px; height: 102px; flex-basis: 102px; }
    .gauge-temp { font-size: 23px; }
  }
`;

const PROGRESS_RADIUS = 52;
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;
const NONE_OPTION = "__none__";
const INDEFINITE_MINUTES = 1439;
const HOLD_REPEAT_DELAY_MS = 450;
const HOLD_REPEAT_INTERVAL_MS = 120;
const STOP_CONFIRM_TIMEOUT_MS = 8000;
const STOP_CONFIRM_COUNTDOWN_INTERVAL_MS = 250;
const OVEN_SCHEDULE_STORAGE_PREFIX = "oven-card:oven-schedule:";
const OVEN_SCHEDULE_STORAGE_MAX_AGE_MS = 48 * 60 * 60 * 1000;

const EXTRA_TOGGLES = [
  { key: "lamp", icon: "mdi:lightbulb", activeIcon: "mdi:lightbulb-on" },
  { key: "fast_preheat", icon: "mdi:fire" },
  { key: "natural_steam", icon: "mdi:kettle-steam" },
  { key: "sound", icon: "mdi:volume-high" },
  { key: "energy_saving", icon: "mdi:leaf" },
  { key: "ambient_light", icon: "mdi:led-strip-variant" },
];

const EXTRA_BUTTONS = [
  { key: "diagnosis_start", icon: "mdi:stethoscope" },
];

const STATUS_ICONS = {
  idle: "mdi:power-standby",
  ready: "mdi:check-circle-outline",
  scheduled: "mdi:calendar-clock",
  preheat: "mdi:thermometer-chevron-up",
  cooking: "mdi:fire",
  pause: "mdi:pause-circle-outline",
  finish: "mdi:check-circle",
  unavailable: "mdi:alert-circle-outline",
};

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

class OvenCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._preview = false;
    this._lastSignature = null;
    this._clockTimer = null;
    this._drafts = new Map();
    this._modeSpecs = new Map();
    this._modeSpecsPromises = new Map();
    this._sharedDraftTokens = new Map();
    this._timerTokens = new Map();
    this._scheduleUI = new Map();
    this._ovenScheduleTimes = new Map();
    this._ovenScheduleUI = new Map();
    this._editTempUI = new Map();
    this._editTimeUI = new Map();
    this._sharedActiveClearing = new Set();
    this._deviceIdCache = new Map();
    this._startingKeys = new Set();
    this._startError = null;
    this._repeatState = null;
    this._repeatPointerActive = false;
    this._repeatClickResetTimer = null;
    this._repeatEndHandler = () => this._handleRepeatPointerEnd();
    this._ovenScheduleSyncHandler = null;
    this._inOvenScheduleSyncRender = false;
    this._scheduleHelperClearing = new Set();
    this._ovenScheduleHelperPending = new Map();
    this._stopConfirmUI = new Map();

    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("input", (e) => this._onInput(e));
    this.shadowRoot.addEventListener("keydown", (e) => this._onKeydown(e));
    this.shadowRoot.addEventListener("pointerdown", (e) => this._onPointerDown(e));
  }

  static async getConfigElement() {
    await customElements.whenDefined("oven-card-editor");
    return document.createElement("oven-card-editor");
  }

  static getStubConfig() {
    return { title: "HORNO" };
  }

  setConfig(config) {
    this._config = config ? JSON.parse(JSON.stringify(config)) : {};
    this._lastSignature = null;
    this._render();
  }

  get preview() {
    return this._preview;
  }

  set preview(value) {
    const next = value === true;
    if (this._preview === next) return;
    this._preview = next;
    if (this._hass) {
      this._lastSignature = null;
      this._render();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (this._signature() === this._lastSignature) return;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    if (this._hass && !this.shadowRoot.innerHTML) {
      this._lastSignature = null;
      this._render();
    }
    this._bindOvenScheduleSync();
    this._startClock();
  }

  disconnectedCallback() {
    if (this._clockTimer) {
      clearInterval(this._clockTimer);
      this._clockTimer = null;
    }
    this._unbindOvenScheduleSync();
    this._clearAllStopConfirms();
    this._clearRepeat();
    this._repeatPointerActive = false;
    clearTimeout(this._repeatClickResetTimer);
    this._repeatClickResetTimer = null;
  }

  _bindOvenScheduleSync() {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    if (!this._ovenScheduleSyncHandler) {
      this._ovenScheduleSyncHandler = (event) =>
        this._handleOvenScheduleStorageEvent(event);
    }
    window.addEventListener("oven-card-schedule-change", this._ovenScheduleSyncHandler);
    window.addEventListener("storage", this._ovenScheduleSyncHandler);
  }

  _unbindOvenScheduleSync() {
    if (typeof window === "undefined" || typeof window.removeEventListener !== "function") return;
    if (!this._ovenScheduleSyncHandler) return;
    window.removeEventListener("oven-card-schedule-change", this._ovenScheduleSyncHandler);
    window.removeEventListener("storage", this._ovenScheduleSyncHandler);
  }

  _startClock() {
    if (this._clockTimer) return;
    this._clockTimer = setInterval(() => this._updateClock(), 15000);
  }

  _updateClock() {
    const now = new Date();
    const el = this.shadowRoot.querySelector(".clock-time");
    if (el) el.textContent = this._formatClockTime(now);
    this.shadowRoot.querySelectorAll(".remaining-time[data-finish]").forEach((node) => {
      const finishMs = Date.parse(node.dataset.finish || "");
      if (!Number.isFinite(finishMs)) return;
      const minutes = Math.max(0, Math.ceil((finishMs - now.getTime()) / 60000));
      node.textContent = this._formatDuration(minutes);
    });
  }

  _formatClockTime(date) {
    try {
      return new Intl.DateTimeFormat(this._lang(), {
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch (err) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  }

  _formatLastSync(raw) {
    if (!raw || raw === "unknown" || raw === "unavailable") return null;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return null;
    return this._formatClockTime(date);
  }

  getCardSize() {
    const { cavities, shared } = this._resolveState();
    if (this._config && this._config.glance_mode) {
      const active = cavities.filter((cavity) => this._isCavityActive(cavity)).length;
      if (active > 1) return 14;
      if (active === 1) return 9;
      return 3;
    }
    if (cavities.length > 1) return 14;
    if (Object.values(shared).some(Boolean)) return 10;
    return cavities.length ? 9 : 6;
  }

  _isCavityActive(cavity) {
    if (!this._hass || !cavity || !cavity.entities) return false;
    const timerId = cavity.draft && cavity.draft.timer;
    if (timerId) {
      const timerObj = this._hass.states[timerId];
      if (
        timerObj &&
        (timerObj.state === "active" || timerObj.state === "paused")
      ) {
        return true;
      }
    }
    const ents = cavity.entities;
    const val = (key) => {
      const id = ents[key];
      const stateObj = id ? this._hass.states[id] : null;
      return stateObj ? stateObj.state : null;
    };
    const ovenRaw = val("oven_state");
    const machineRaw = val("machine_state");
    const cycleRaw = val("cycle_active");
    const ovenLower = String(ovenRaw || "").toLowerCase();
    return (
      ovenLower === "end" ||
      ovenLower === "preheat" ||
      ovenLower === "cooking" ||
      machineRaw === "active" ||
      cycleRaw === "on" ||
      machineRaw === "pause"
    );
  }

  _lang() {
    return ((this._hass && this._hass.language) || "en").toLowerCase();
  }

  _resolveState() {
    const hass = this._hass;
    if (!hass) return { cavities: [], shared: {} };
    const config = this._config || {};
    const detected = detectOvenPrefixes(hass);
    const rawCavities =
      Array.isArray(config.cavities) && config.cavities.length
        ? config.cavities
        : null;
    const baseDefs = rawCavities
      ? rawCavities.slice(0, 2)
      : detected.map((prefix) => ({ prefix }));
    const sharedPreview = resolveSharedEntities(
      hass,
      baseDefs,
      config.entities || {}
    );
    const dividerId = sharedPreview.divider;
    const dividerStateObj = dividerId ? hass.states[dividerId] : null;
    const dividerRaw = String(
      (dividerStateObj && dividerStateObj.state) || ""
    ).toLowerCase();
    const configSingle =
      typeof config.single_cavity === "boolean"
        ? config.single_cavity
        : rawCavities
          ? rawCavities.length === 1
          : detected.length <= 1;
    // The divider decides which view is active on the dashboard: fitted
    // ("on") = Superior + Inferior, removed ("off") = single Principal
    // whole-oven cavity. When the divider is missing or not yet known, fall
    // back to the configured/legacy mode. While the card is shown as the
    // card-editor preview (`preview === true`), follow the editor tab
    // (`single_cavity`) instead so editing 1 or 2 cavities previews that tab.
    const single = this._preview
      ? configSingle
      : dividerRaw === "off"
        ? true
        : dividerRaw === "on"
          ? false
          : configSingle;
    let defs;
    if (single) {
      // Principal uses Superior's physical prefix/entities, but keeps its
      // own name, draft helpers and per-mode defaults in main_cavity.
      const superiorRaw =
        rawCavities && rawCavities[0]
          ? rawCavities[0]
          : detected[0]
            ? { prefix: detected[0] }
            : {};
      // Backward compatibility: old single-cavity configs stored the
      // Principal fields directly on cavities[0].
      const mainRaw = isPlainObject(config.main_cavity)
        ? config.main_cavity
        : isPlainObject(superiorRaw)
          ? superiorRaw
          : {};
      defs = [
        {
          ...(isPlainObject(superiorRaw) ? superiorRaw : {}),
          name: mainRaw.name,
          draft: mainRaw.draft,
          mode_defaults: mainRaw.mode_defaults,
        },
      ];
    } else {
      defs = rawCavities
        ? rawCavities.slice(0, 2)
        : detected.map((prefix) => ({ prefix }));
    }
    const resolved = resolveCardEntities(hass, defs, config.entities || {});
    const cavities = defs
      .map((def, i) => {
        const prefix = ((def && def.prefix) || "").trim();
        const entities = resolved.cavities[i] || {};
        let name = ((def && def.name) || "").trim();
        if (!name) {
          const nameKey = cavityNameKey(prefix);
          if (nameKey === "upper" && single) name = t(hass, "main");
          else if (nameKey) name = t(hass, nameKey);
          else if (prefix) name = prettyPrefix(prefix);
          else name = t(hass, "cavity");
        }
        const rawDraft = (def && def.draft) || {};
        const draft = {
          mode: typeof rawDraft.mode === "string" ? rawDraft.mode.trim() : "",
          temperature:
            typeof rawDraft.temperature === "string"
              ? rawDraft.temperature.trim()
              : typeof rawDraft.setpoint === "string"
                ? rawDraft.setpoint.trim()
                : "",
          time:
            typeof rawDraft.time === "string"
              ? rawDraft.time.trim()
              : typeof rawDraft.cook_time === "string"
                ? rawDraft.cook_time.trim()
                : "",
          timer:
            typeof rawDraft.timer === "string" ? rawDraft.timer.trim() : "",
          schedule_finish:
            typeof rawDraft.schedule_finish === "string"
              ? rawDraft.schedule_finish.trim()
              : "",
        };
        const hasSharedDraft = !!(draft.mode && draft.temperature && draft.time);
        const scheduleHelper = draft.schedule_finish;
        const rawModeDefaults =
          def && def.mode_defaults && typeof def.mode_defaults === "object"
            ? def.mode_defaults
            : null;
        const modeDefaults = {};
        if (rawModeDefaults) {
          for (const [modeName, raw] of Object.entries(rawModeDefaults)) {
            if (!modeName || raw === null || raw === undefined) continue;
            const entry = {};
            if (typeof raw === "number" && Number.isFinite(raw)) {
              entry.temperature = raw;
            } else if (typeof raw === "object") {
              const temp = Number(raw.temperature);
              if (raw.temperature !== null && raw.temperature !== undefined && Number.isFinite(temp)) {
                entry.temperature = temp;
              }
              const rawTime = raw.time !== undefined ? raw.time : raw.minutes;
              const mins = Number(rawTime);
              if (rawTime !== null && rawTime !== undefined && Number.isFinite(mins)) {
                entry.minutes = mins;
              }
            }
            if (Object.keys(entry).length) {
              modeDefaults[modeName] = entry;
            }
          }
        }
        return {
          name,
          prefix,
          entities,
          draft: hasSharedDraft ? draft : null,
          scheduleHelper,
          modeDefaults: Object.keys(modeDefaults).length ? modeDefaults : null,
        };
      })
      .filter((cavity) => Object.values(cavity.entities).some((id) => !!id));
    return { cavities, shared: resolved.shared };
  }

  _signature() {
    const hass = this._hass;
    if (!hass) return "";
    const parts = [JSON.stringify(this._config || {}), hass.language || ""];
    const { cavities, shared } = this._resolveState();
    const scopes = [["shared", shared]];
    for (const cavity of cavities) {
      scopes.push(["cavity", cavity.entities]);
      if (cavity.draft) scopes.push(["draft", cavity.draft]);
      if (cavity.scheduleHelper) {
        const helperState = hass.states[cavity.scheduleHelper];
        parts.push(
          "schedule",
          cavity.scheduleHelper,
          helperState ? helperState.state : ""
        );
      }
    }
    for (const [scope, entities] of scopes) {
      for (const [key, entityId] of Object.entries(entities)) {
        if (!entityId) continue;
        const stateObj = hass.states[entityId];
        parts.push(scope, key, entityId, stateObj ? stateObj.state : "");
        if (!stateObj || !stateObj.attributes) continue;
        const attrs = stateObj.attributes;
        if (key === "oven_mode" || key === "ambient_light_color") {
          parts.push((attrs.options || []).join("|"));
        }
        if (
          key === "oven_setpoint" ||
          key === "cook_time" ||
          key === "probe_target"
        ) {
          parts.push(attrs.step, attrs.min, attrs.max, attrs.unit_of_measurement);
        }
        if (key === "current_temp" || key === "probe_temp") {
          parts.push(attrs.unit_of_measurement);
        }
      }
    }
    return parts.join("::");
  }

  _cavityStatusKey(cavity) {
    const hass = this._hass;
    if (!hass || !cavity) return "idle";
    const ents = cavity.entities || {};
    const val = (key) => {
      const id = ents[key];
      const stateObj = id ? hass.states[id] : null;
      return stateObj ? stateObj.state : null;
    };
    const ovenRaw = val("oven_state");
    const machineRaw = val("machine_state");
    const cycleRaw = val("cycle_active");
    const ovenRawLower = String(ovenRaw || "").toLowerCase();
    const scheduledByOven = ovenRawLower === "end";
    const timerId = cavity.draft && cavity.draft.timer ? cavity.draft.timer : "";
    const timerObj = timerId ? hass.states[timerId] : null;
    const timerState = timerObj ? timerObj.state : "";
    const timerActive =
      !!timerId && (timerState === "active" || timerState === "paused");
    const scheduled = scheduledByOven || timerActive;
    const running =
      !scheduled &&
      (ovenRawLower === "preheat" ||
        ovenRawLower === "cooking" ||
        machineRaw === "active" ||
        cycleRaw === "on");
    const paused = !scheduled && !running && machineRaw === "pause";
    const knownStates = [machineRaw, ovenRaw, cycleRaw].filter((v) => v !== null);
    const allUnavailable =
      knownStates.length > 0 &&
      knownStates.every((v) => v === "unavailable" || v === "unknown");
    if (allUnavailable) return "unavailable";
    if (scheduled) return "scheduled";
    if (paused) return "pause";
    if (ovenRawLower === "preheat") return "preheat";
    if (running) return "cooking";
    if (ovenRawLower === "finish") return "finish";
    if (ovenRawLower === "ready") return "ready";
    return "idle";
  }

  _aggregateStatusKey(cavities) {
    if (!Array.isArray(cavities) || !cavities.length) return "";
    const keys = cavities.map((cavity) => this._cavityStatusKey(cavity));
    const valid = keys.filter((key) => key !== "unavailable");
    if (!valid.length) return "unavailable";
    const priority = [
      "cooking",
      "preheat",
      "pause",
      "scheduled",
      "finish",
      "ready",
      "idle",
    ];
    return priority.find((key) => valid.includes(key)) || valid[0];
  }

  _headerHTML(title, subtitle = "", statusKey = "") {
    const hass = this._hass;
    const statusLabel = statusKey ? t(hass, `status_${statusKey}`) : "";
    const statusHTML = statusKey
      ? `<span class="header-status status-${esc(statusKey)}" role="status"><span class="header-status-dot"></span>${esc(statusLabel)}</span>`
      : "";
    return `<div class="header">
      <div class="header-left">
        <div class="brand-icon" aria-hidden="true"><ha-icon icon="mdi:stove"></ha-icon></div>
        <div class="titles">
          <span class="title">${esc(title)}</span>
          ${subtitle ? `<span class="subtitle">${esc(subtitle)}</span>` : ""}
        </div>
      </div>
      <div class="header-right">
        ${statusHTML}
      </div>
    </div>`;
  }

  _syncClockHTML(shared) {
    const hass = this._hass;
    const L = (key, vars) => t(hass, key, vars);
    const syncId = shared && shared.sync_clock;
    let syncBtn = "";
    let lastSync = null;
    if (syncId) {
      const syncObj = hass.states[syncId] || null;
      lastSync = this._formatLastSync(syncObj ? syncObj.state : null);
      const titleText =
        L("sync_clock") +
        (lastSync ? ` · ${L("last_sync", { time: lastSync })}` : "");
      const disabled = !syncObj || syncObj.state === "unavailable";
      syncBtn = `<button type="button" class="clock-sync" data-action="press" data-entity="${esc(syncId)}" title="${esc(titleText)}" aria-label="${esc(titleText)}"${disabled ? " disabled" : ""}>
        <ha-icon icon="mdi:clock-check-outline"></ha-icon>
        <span>${esc(L("sync_clock"))}</span>
      </button>`;
    }
    const lastSyncHTML = lastSync
      ? `<span class="clock-last-sync">${esc(L("last_sync_short", { time: lastSync }))}</span>`
      : "";
    return `<div class="sync-clock" title="${esc(L("clock_tooltip"))}">
      <div class="sync-clock-info">
        <ha-icon icon="mdi:clock-outline"></ha-icon>
        <div class="sync-clock-text">
          <span class="clock-time">${esc(this._formatClockTime(new Date()))}</span>
          ${lastSyncHTML}
        </div>
      </div>
      ${syncBtn}
    </div>`;
  }

  _render() {
    const root = this.shadowRoot;
    const hass = this._hass;

    if (!hass) {
      root.innerHTML = `<style>${STYLE}</style>
        <div class="oven-card">
          <div class="empty-state">
            <ha-icon icon="mdi:stove"></ha-icon>
            <span>${esc(t(null, "no_hass"))}</span>
          </div>
        </div>`;
      return;
    }

    this._lastSignature = this._signature();
    this._pendingEditOverlays = [];
    const config = this._config || {};
    const title = String(config.title || config.name || t(hass, "title_default"));
    const { cavities, shared } = this._resolveState();
    const hasShared = Object.values(shared).some((id) => !!id);
    const hasCavities = cavities.some((c) =>
      Object.values(c.entities).some((id) => !!id)
    );
    const subtitle =
      cavities.length > 1
        ? t(hass, "subtitle_dual")
        : cavities.length === 1
          ? t(hass, "subtitle_single")
          : "";
    const statusKey = this._aggregateStatusKey(cavities);
    const headerHTML = this._headerHTML(title, subtitle, statusKey);
    const showSyncClock = config.show_sync_clock !== false;
    const syncClockHTML = showSyncClock ? this._syncClockHTML(shared) : "";

    if (!hasShared && !hasCavities) {
      root.innerHTML = `<style>${STYLE}</style>
        <div class="oven-card">
          ${headerHTML}
          ${syncClockHTML}
          <div class="empty-state">
            <ha-icon icon="mdi:stove-off"></ha-icon>
            <span>${esc(t(hass, "no_entities"))}</span>
            <small>${esc(t(hass, "no_entities_hint"))}</small>
          </div>
        </div>`;
      return;
    }

    const glanceMode = config.glance_mode === true;
    const anyActiveCavity = cavities.some(
      (cavity) =>
        Object.values(cavity.entities).some((id) => !!id) &&
        this._isCavityActive(cavity)
    );
    const sharedHTML = this._sharedHTML(shared, {
      glanceIdle: glanceMode && !anyActiveCavity,
    });
    const visibleCavities = cavities
      .filter((cavity) => Object.values(cavity.entities).some((id) => !!id))
      .filter((cavity) => !glanceMode || this._isCavityActive(cavity));
    const cavitiesHTML = visibleCavities
      .map((cavity) => this._cavityHTML(cavity, shared))
      .join("");
    const editOverlaysHTML = this._pendingEditOverlays.join("");
    this._pendingEditOverlays = [];

    root.innerHTML = `<style>${STYLE}</style>
      <div class="oven-card">
        ${headerHTML}
        ${syncClockHTML}
        ${sharedHTML}
        ${cavitiesHTML ? `<div class="cavities">${cavitiesHTML}</div>` : ""}
        ${editOverlaysHTML}
      </div>`;
  }

  _focusEditDialog() {
    const dialog = this.shadowRoot.querySelector(".edit-dialog");
    if (dialog && typeof dialog.focus === "function") {
      try {
        dialog.focus({ preventScroll: true });
      } catch (err) {
        dialog.focus();
      }
    }
  }

  _editDialogHTML({
    draftKey,
    icon,
    title,
    hint,
    bodyHTML,
    footerHTML = "",
    cancelAction,
  }) {
    const L = (key) => t(this._hass, key);
    return `<div class="edit-layer">
      <div class="edit-backdrop" data-action="${esc(cancelAction)}" data-draft-key="${esc(draftKey)}"></div>
      <div class="edit-dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
        <div class="edit-head">
          <div class="edit-title-wrap">
            <span class="edit-title-icon"><ha-icon icon="${esc(icon)}"></ha-icon></span>
            <div>
              <div class="edit-title">${esc(title)}</div>
              <div class="edit-hint">${esc(hint)}</div>
            </div>
          </div>
          <button type="button" class="edit-close" data-action="${esc(cancelAction)}" data-draft-key="${esc(draftKey)}" title="${esc(L("edit_close"))}" aria-label="${esc(L("edit_close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        <div class="edit-body">${bodyHTML}</div>
        ${footerHTML}
      </div>
    </div>`;
  }

  _sharedHTML(shared, options = {}) {
    const hass = this._hass;
    if (!hass) return "";
    const L = (key, vars) => t(hass, key, vars);
    const statusOf = (key) => {
      const id = shared[key];
      const stateObj = id ? hass.states[id] : null;
      return stateObj ? stateObj.state : null;
    };

    const chips = [];
    const addChip = (icon, text, cls) => {
      chips.push(`<span class="chip${cls ? ` ${cls}` : ""}"><ha-icon icon="${esc(icon)}"></ha-icon>${esc(text)}</span>`);
    };

    if (shared.door) {
      const doorRaw = statusOf("door");
      if (doorRaw === "on") addChip("mdi:door-open", L("door_open"), "warn");
      else if (doorRaw === "off") addChip("mdi:door-closed", L("door_closed"), "ok");
    }
    if (shared.divider) {
      const dividerRaw = statusOf("divider");
      if (dividerRaw === "on") addChip("mdi:view-split-horizontal", L("divider_on"), "ok");
      else if (dividerRaw === "off") addChip("mdi:view-split-horizontal", L("divider_off"), "warn");
    }
    if (shared.power && String(shared.power).startsWith("binary_sensor.")) {
      const powerRaw = statusOf("power");
      if (powerRaw === "on") addChip("mdi:power", L("power_on"), "ok");
      else if (powerRaw === "off") addChip("mdi:power", L("power_off"), "");
    }
    if (shared.remote_control) {
      const remoteRaw = statusOf("remote_control");
      if (remoteRaw === "off") {
        addChip("mdi:link-off", L("remote_off"), "warn");
      } else if (remoteRaw === "on") {
        addChip("mdi:remote", L("remote_on"), "ok");
      }
    }
    if (shared.child_lock) {
      const lockRaw = statusOf("child_lock");
      // LocalThings' child_lock binary sensor is inverted from its label:
      // "off" means the lock is engaged and "on" means it is released.
      if (lockRaw === "off") {
        addChip("mdi:lock", L("child_lock"), "ok");
      } else if (lockRaw === "on") {
        addChip("mdi:lock-open-variant", L("child_lock"), "danger");
      }
    }
    if (shared.reservoir_open && statusOf("reservoir_open") === "on") {
      addChip("mdi:cup-water", L("reservoir_open"), "warn");
    }

    const controlsHTML = this._sharedControlsHTML(shared, L, options);
    if (!chips.length && !controlsHTML) return "";
    return `<div class="shared-bar">
      ${chips.length ? `<div class="shared-status">${chips.join("")}</div>` : ""}
      ${controlsHTML}
    </div>`;
  }

  _sharedControlsHTML(shared, L, options = {}) {
    if (this._config && this._config.show_extras === false) return "";
    if (!this._hass) return "";

    const tiles = [];
    const glanceIdle = options.glanceIdle === true;
    const glanceIdleAllowed = new Set(["lamp", "sound", "ambient_light"]);
    const toggleItems =
      shared.power && String(shared.power).startsWith("switch.")
        ? [{ key: "power", labelKey: "power", icon: "mdi:power" }, ...EXTRA_TOGGLES]
        : EXTRA_TOGGLES;
    for (const item of toggleItems) {
      if (glanceIdle && !glanceIdleAllowed.has(item.key)) continue;
      const entityId = shared[item.key];
      if (!entityId) continue;
      const stateObj = this._hass.states[entityId] || null;
      const on = !!stateObj && stateObj.state === "on";
      const disabled = !stateObj || stateObj.state === "unavailable";
      const icon = on && item.activeIcon ? item.activeIcon : item.icon;
      tiles.push(`<button type="button" class="extra-tile${on ? " on" : ""}" data-action="toggle" data-entity="${esc(entityId)}" aria-pressed="${on}"${disabled ? " disabled" : ""}>
        <ha-icon icon="${icon}"></ha-icon>
        <span>${esc(L(item.labelKey || item.key))}</span>
      </button>`);
    }
    if (!glanceIdle) {
      for (const item of EXTRA_BUTTONS) {
        const entityId = shared[item.key];
        if (!entityId) continue;
        const stateObj = this._hass.states[entityId] || null;
        const disabled = !stateObj || stateObj.state === "unavailable";
        tiles.push(`<button type="button" class="extra-tile action" data-action="press" data-entity="${esc(entityId)}"${disabled ? " disabled" : ""}>
          <ha-icon icon="${item.icon}"></ha-icon>
          <span>${esc(L(item.key))}</span>
        </button>`);
      }
    }

    const colorSelect = shared.ambient_light_color
      ? `<div class="shared-color">${this._buildSelect(
          shared.ambient_light_color,
          "ambient_light_color",
          L("ambient_light_color"),
          {}
        )}</div>`
      : "";

    if (!tiles.length && !colorSelect) return "";
    return `<div class="shared-controls">
      ${tiles.length ? `<div class="extras-grid">${tiles.join("")}</div>` : ""}
      ${colorSelect}
    </div>`;
  }

  _cavityHTML(cavity, shared) {
    const hass = this._hass;
    const L = (key, vars) => t(hass, key, vars);
    const ents = cavity.entities;
    const sharedEnts = shared || {};

    const st = (key) => {
      const id = ents[key];
      return id ? hass.states[id] || null : null;
    };
    const val = (key) => {
      const stateObj = st(key);
      return stateObj ? stateObj.state : null;
    };

    const ovenRaw = val("oven_state");
    const machineRaw = val("machine_state");
    const cycleRaw = val("cycle_active");
    const ovenRawLower = String(ovenRaw || "").toLowerCase();
    // LocalThings reports "End" on /oven/vs/0 while a delayed/scheduled cook
    // is waiting for its start time, potentially with machine_state active.
    const scheduledByOven = ovenRawLower === "end";
    const sharedDraft = cavity.draft || null;
    const scheduleHelperId = cavity.scheduleHelper || "";
    const scheduleHelperStateObj = scheduleHelperId
      ? hass.states[scheduleHelperId] || null
      : null;
    const scheduleHelperRaw = scheduleHelperStateObj
      ? String(scheduleHelperStateObj.state ?? "").trim()
      : "";
    const scheduleHelperEmpty =
      !scheduleHelperRaw ||
      ["unknown", "unavailable"].includes(scheduleHelperRaw.toLowerCase());
    const timerId = sharedDraft && sharedDraft.timer ? sharedDraft.timer : "";
    const timerStateObj = timerId ? hass.states[timerId] || null : null;
    const timerState = timerStateObj ? timerStateObj.state : "";
    const timerActive =
      !!timerId && (timerState === "active" || timerState === "paused");
    const scheduled = scheduledByOven || timerActive;
    const remoteStateObj = sharedEnts.remote_control
      ? hass.states[sharedEnts.remote_control] || null
      : null;
    const remoteRaw = remoteStateObj ? remoteStateObj.state : null;
    const remoteOff = !!sharedEnts.remote_control && remoteRaw === "off";
    if (
      this._startError &&
      this._startError.key === "start_remote_off" &&
      !remoteOff
    ) {
      this._startError = null;
    }

    const running =
      !scheduled &&
      (ovenRawLower === "preheat" ||
        ovenRawLower === "cooking" ||
        machineRaw === "active" ||
        cycleRaw === "on");
    const paused = !scheduled && !running && machineRaw === "pause";
    const active = running || paused;
    const occupied = active || scheduled;
    const draftKey = this._draftKey(ents);
    if (timerActive) this._scheduleUI.delete(draftKey);
    const useDraft = !active && !scheduledByOven && !!ents.oven_mode;
    if (!useDraft) this._drafts.delete(draftKey);
    if (active || scheduledByOven) {
      if (sharedDraft && !this._sharedActiveClearing.has(sharedDraft.mode)) {
        this._sharedActiveClearing.add(sharedDraft.mode);
        this._writeSharedDraft(sharedDraft, "", 0, 0).catch(() => {});
      }
    } else if (sharedDraft) {
      this._sharedActiveClearing.delete(sharedDraft.mode);
    }
    if (scheduleHelperId) {
      if (scheduledByOven) {
        this._scheduleHelperClearing.delete(scheduleHelperId);
      } else if (
        !this._inOvenScheduleSyncRender &&
        !this._scheduleHelperClearing.has(scheduleHelperId) &&
        !scheduleHelperEmpty
      ) {
        this._scheduleHelperClearing.add(scheduleHelperId);
        this._callHelperValue(scheduleHelperId, "").catch(() => {
          this._scheduleHelperClearing.delete(scheduleHelperId);
        });
      }
    }
    const useSharedDraft = useDraft && !!sharedDraft;
    const draft = useDraft
      ? useSharedDraft
        ? this._readSharedDraft(sharedDraft)
        : this._drafts.get(draftKey) || null
      : null;
    const hasDraftMode = !!(draft && draft.mode);
    const noSelection = useDraft && !hasDraftMode;
    const modeSpecsForCavity = ents.oven_mode
      ? this._modeSpecs.get(ents.oven_mode) || null
      : null;
    if (useDraft && hasDraftMode && ents.oven_mode && !modeSpecsForCavity) {
      this._loadModeSpecs(ents.oven_mode);
    }
    const draftModeSpec =
      hasDraftMode && modeSpecsForCavity
        ? modeSpecForMode(modeSpecsForCavity, draft.mode)
        : null;
    const draftModeHasControlMetadata = !!(draftModeSpec && draftModeSpec.control);
    const draftModeStartBlocked =
      draftModeHasControlMetadata && draftModeSpec.startable === false;
    const draftModeSupportsTemp =
      !draftModeHasControlMetadata || draftModeSpec.temperatureSupported !== false;
    const draftModeSupportsTime =
      !draftModeHasControlMetadata || draftModeSpec.timeSupported !== false;
    const rawCookTimeNum = this._parseNumeric(val("cook_time"));
    const opNum = this._parseNumeric(val("operation_time"));
    const scheduledCookMinutes =
      rawCookTimeNum !== null &&
      rawCookTimeNum > 0 &&
      rawCookTimeNum < INDEFINITE_MINUTES
        ? rawCookTimeNum
        : opNum !== null && opNum > 0 && opNum < INDEFINITE_MINUTES
          ? opNum
          : null;
    const scheduleSignature = [
      String(val("oven_mode") || ""),
      String(val("oven_setpoint") || ""),
      scheduledCookMinutes !== null ? String(scheduledCookMinutes) : "",
    ].join("|");
    const draftIndefinite =
      useDraft &&
      hasDraftMode &&
      draftModeSupportsTime &&
      typeof draft.cookTime === "number" &&
      draft.cookTime >= INDEFINITE_MINUTES;
    // LocalThings reports 0 in cook_time/operation_time when a no-timer cook
    // is started from the oven panel, while card no-timer drafts use the
    // 23:59 sentinel. Treat both 0 and the sentinel (or a missing value) as
    // "Sin tiempo" in active or scheduled states; only a finite positive
    // value below the sentinel means "Con tiempo".
    const effectiveCookMinutes =
      rawCookTimeNum !== null ? rawCookTimeNum : opNum;
    const hasFiniteCookTime =
      effectiveCookMinutes !== null &&
      effectiveCookMinutes > 0 &&
      effectiveCookMinutes < INDEFINITE_MINUTES;
    const activeIndefinite =
      !useDraft && (active || scheduled) && !hasFiniteCookTime;
    const indefinite = draftIndefinite || activeIndefinite;

    let schedulePending = false;
    if (useDraft && !timerActive) {
      const ui = this._scheduleUI.get(draftKey);
      if (ui && ui.open) {
        if (noSelection || indefinite || !hasDraftMode) {
          this._scheduleUI.delete(draftKey);
        } else {
          schedulePending = true;
        }
      }
    }
    const scheduleUI = schedulePending
      ? this._scheduleUI.get(draftKey) || null
      : null;
    let ovenScheduleTimes = null;
    let ovenScheduleUI = null;
    if (!scheduledByOven) {
      if (this._inOvenScheduleSyncRender) {
        // A storage sync event only refreshes the local cache here; the
        // authoritative card for the ended/active cavity owns storage cleanup.
        this._ovenScheduleTimes.delete(draftKey);
      } else {
        this._clearOvenScheduleTimes(draftKey);
      }
      this._ovenScheduleHelperPending.delete(draftKey);
      this._ovenScheduleUI.delete(draftKey);
    } else {
      if (scheduleHelperId) {
        const helperTimes = this._readHelperOvenSchedule(
          draftKey,
          scheduleHelperId,
          scheduleHelperRaw,
          scheduleSignature
        );
        if (helperTimes) {
          this._ovenScheduleTimes.set(draftKey, helperTimes);
          ovenScheduleTimes = helperTimes;
        } else {
          this._ovenScheduleTimes.delete(draftKey);
        }
      } else {
        const stored = this._readStoredOvenSchedule(draftKey, scheduleSignature);
        if (stored.available) {
          if (stored.times) {
            this._ovenScheduleTimes.set(draftKey, stored.times);
            ovenScheduleTimes = stored.times;
          } else {
            this._ovenScheduleTimes.delete(draftKey);
          }
        } else {
          ovenScheduleTimes = this._ovenScheduleTimes.get(draftKey) || null;
        }
      }
      const ui = this._ovenScheduleUI.get(draftKey);
      ovenScheduleUI = ui && ui.open ? ui : null;
      if (ovenScheduleUI) {
        ovenScheduleUI.signature = scheduleSignature;
        ovenScheduleUI.helper = scheduleHelperId;
      }
    }
    if (!active) {
      this._editTempUI.delete(draftKey);
      this._editTimeUI.delete(draftKey);
    }
    const editTempUI = active ? this._editTempUI.get(draftKey) || null : null;
    const editTimeUI = active ? this._editTimeUI.get(draftKey) || null : null;
    const tempEditing = !!(editTempUI && editTempUI.open);
    const timeEditing = !!(editTimeUI && editTimeUI.open);
    const editInProgress = tempEditing || timeEditing;
    const stopConfirmEntry = this._stopConfirmUI.get(draftKey) || null;
    const stopConfirmOpen = !!(
      stopConfirmEntry &&
      active &&
      !editInProgress
    );
    if (stopConfirmEntry && !stopConfirmOpen) {
      this._clearStopConfirm(draftKey);
    }
    const controlsLocked = timerActive;
    const canSchedule =
      useSharedDraft &&
      !!(sharedDraft && sharedDraft.timer) &&
      hasDraftMode &&
      !noSelection &&
      !indefinite &&
      !draftModeStartBlocked &&
      draftModeSupportsTemp &&
      draftModeSupportsTime &&
      typeof draft.cookTime === "number" &&
      draft.cookTime > 0 &&
      draft.cookTime < INDEFINITE_MINUTES &&
      typeof draft.setpoint === "number";

    const statusKey = this._cavityStatusKey(cavity);

    const statusIcon = STATUS_ICONS[statusKey] || STATUS_ICONS.idle;
    const statusEntityId = ents.oven_state || ents.machine_state || "";
    const statusMoreInfo = statusEntityId
      ? ` data-more-info="${esc(statusEntityId)}"`
      : "";

    // Temperature and gauge
    const tempState = st("current_temp");
    const tempUnit = (tempState && tempState.attributes && tempState.attributes.unit_of_measurement) || "°C";
    const tempNum = this._parseNumeric(val("current_temp"));
    const tempDisplay = tempNum === null ? "—" : this._formatNumber(tempNum);

    const progressRaw = val("progress");
    const progressNum = this._parseNumeric(progressRaw);
    const hasProgress = progressNum !== null;
    const progress = hasProgress ? Math.max(0, Math.min(100, Math.round(progressNum))) : 0;

    const setpointState = st("oven_setpoint");
    const setpointUnit = (setpointState && setpointState.attributes && setpointState.attributes.unit_of_measurement) || tempUnit;
    const setpointNum = this._parseNumeric(val("oven_setpoint"));
    let setpointDisplay;
    if (noSelection) {
      setpointDisplay = `0 ${setpointUnit}`;
    } else if (useDraft && hasDraftMode && !draftModeSupportsTemp) {
      setpointDisplay = "-";
    } else if (useDraft && draft && draft.setpoint === null) {
      setpointDisplay = L("auto_value");
    } else if (useDraft && draft && draft.setpoint !== null) {
      setpointDisplay = `${this._formatNumber(draft.setpoint)} ${setpointUnit}`;
    } else if (setpointNum === null) {
      setpointDisplay = "—";
    } else {
      setpointDisplay = `${this._formatNumber(setpointNum)} ${setpointUnit}`;
    }

    const gaugeMoreInfo = ents.current_temp || ents.oven_setpoint || ents.oven_state || "";
    const dashOffset = (
      PROGRESS_CIRCUMFERENCE *
      (1 - progress / 100)
    ).toFixed(2);

    // Facts
    const facts = [];
    if (ents.oven_setpoint) {
      facts.push(`<div class="fact">
        <ha-icon icon="mdi:thermometer-chevron-up"></ha-icon>
        <span class="fact-label">${esc(L("target"))}</span>
        <span class="fact-value">${esc(setpointDisplay)}</span>
      </div>`);
    }
    if (ents.progress) {
      facts.push(`<div class="fact fact-col">
        <div class="fact-line">
          <ha-icon icon="mdi:percent"></ha-icon>
          <span class="fact-label">${esc(L("progress"))}</span>
          <span class="fact-value">${hasProgress ? `${progress}%` : "—"}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width: ${progress}%"></div></div>
      </div>`);
    }
    const finishRaw = ents.finish_time ? val("finish_time") : null;
    let finishDate = null;
    if (
      finishRaw &&
      !["unknown", "unavailable"].includes(String(finishRaw).toLowerCase())
    ) {
      const parsed = new Date(finishRaw);
      if (!Number.isNaN(parsed.getTime())) finishDate = parsed;
    }
    const ovenFinishText = finishDate ? this._formatFinishTime(finishRaw) : null;
    if (ents.operation_time) {
      let opLabel = running ? L("remaining") : L("duration");
      let opValue = null;
      let opRemainingIso = "";
      if (indefinite) {
        opLabel = L("duration");
        opValue = L("indefinite");
      } else if (useDraft && noSelection) {
        // Ignore a stale operation_time left behind by LocalThings stop:
        // with no mode selected the duration is reset to 0.
        opLabel = L("duration");
        opValue = this._formatDuration(0);
      } else if (useDraft && hasDraftMode) {
        opLabel = L("duration");
        opValue = !draftModeSupportsTime
          ? "-"
          : typeof draft.cookTime === "number" && draft.cookTime > 0
            ? this._formatDuration(draft.cookTime)
            : L("auto_value");
      } else if (running) {
        // LocalThings' operation_time_minutes is the configured cook time,
        // not a countdown. Its finish_time timestamp is derived from
        // remainingTime, so calculate the remaining duration from it.
        opLabel = L("remaining");
        if (finishDate) {
          const remainingMinutes = Math.max(
            0,
            Math.ceil((finishDate.getTime() - Date.now()) / 60000)
          );
          opValue = this._formatDuration(remainingMinutes);
          opRemainingIso = finishRaw;
        } else if (opNum !== null) {
          opValue = this._formatDuration(opNum);
        }
      } else if (opNum !== null) {
        opValue = this._formatDuration(opNum);
      }
      if (opValue !== null) {
        facts.push(`<div class="fact">
          <ha-icon icon="mdi:timer-outline"></ha-icon>
          <span class="fact-label">${esc(opLabel)}</span>
          <span class="fact-value${opRemainingIso ? " remaining-time" : ""}"${opRemainingIso ? ` data-finish="${esc(opRemainingIso)}"` : ""}>${esc(opValue)}</span>
        </div>`);
      }
    }
    if (ovenFinishText && !scheduledByOven && (running || paused)) {
      facts.push(`<div class="fact">
        <ha-icon icon="mdi:clock-outline"></ha-icon>
        <span class="fact-label">${esc(L("finish_at_time"))}</span>
        <span class="fact-value">${esc(ovenFinishText)}</span>
      </div>`);
    }
    if (scheduledByOven) {
      const finishValue =
        ovenScheduleTimes && ovenScheduleTimes.finish
          ? ovenScheduleTimes.finish
          : "";
      const finishMinutes = this._parseClockTimeMinutes(finishValue);
      const startValue =
        finishMinutes !== null && scheduledCookMinutes !== null
          ? this._clockTimeFromMinutes(finishMinutes - scheduledCookMinutes)
          : "";
      const startTitle = startValue
        ? L("oven_schedule_start_inferred")
        : L("schedule_time_unknown");
      const editTitle = L("oven_schedule_time_edit");
      const finishDisplay = finishValue || "-";
      facts.push(`<div class="oven-schedule-times">
        <div class="fact oven-schedule-start" title="${esc(startTitle)}">
          <ha-icon icon="mdi:play-circle-outline"></ha-icon>
          <span class="fact-label">${esc(L("start_at"))}</span>
          <span class="fact-value">${esc(startValue || "-")}</span>
        </div>
        <div class="fact oven-schedule-finish">
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span class="fact-label">${esc(L("finish_at"))}</span>
          <span class="fact-value">${esc(finishDisplay)}</span>
        </div>
        <button type="button" class="oven-schedule-edit-btn" data-action="edit-oven-schedule" data-draft-key="${esc(draftKey)}" data-cook-minutes="${esc(scheduledCookMinutes !== null ? scheduledCookMinutes : "")}" data-schedule-signature="${esc(scheduleSignature)}" data-schedule-helper="${esc(scheduleHelperId)}" title="${esc(editTitle)}" aria-label="${esc(`${L("finish_at")}: ${finishDisplay}. ${editTitle}`)}">
          <ha-icon icon="mdi:pencil-outline"></ha-icon>
        </button>
      </div>`);
    }
    if (timerActive && timerStateObj) {
      const finishesRaw =
        timerStateObj.attributes && timerStateObj.attributes.finishes_at;
      if (typeof finishesRaw === "string") {
        const startAt = new Date(finishesRaw);
        if (!Number.isNaN(startAt.getTime())) {
          const roundedStart = new Date(startAt.getTime());
          if (roundedStart.getSeconds() >= 30) {
            roundedStart.setMinutes(roundedStart.getMinutes() + 1);
          }
          roundedStart.setSeconds(0, 0);
          const startText = this._formatScheduledTime(startAt);
          if (startText) {
            facts.push(`<div class="fact">
              <ha-icon icon="mdi:play-circle-outline"></ha-icon>
              <span class="fact-label">${esc(L("start_at"))}</span>
              <span class="fact-value">${esc(startText)}</span>
            </div>`);
          }
          const cookMinutes =
            draft && typeof draft.cookTime === "number" ? draft.cookTime : 0;
          const finishAt = new Date(
            roundedStart.getTime() + cookMinutes * 60000
          );
          const finishText = this._formatScheduledTime(finishAt);
          if (finishText) {
            facts.push(`<div class="fact">
              <ha-icon icon="mdi:calendar-clock"></ha-icon>
              <span class="fact-label">${esc(L("finish_at"))}</span>
              <span class="fact-value">${esc(finishText)}</span>
            </div>`);
          }
        }
      }
    }

    // Chips (secondary status)
    const chips = [];
    const addChip = (icon, text, cls) => {
      chips.push(`<span class="chip${cls ? ` ${cls}` : ""}"><ha-icon icon="${esc(icon)}"></ha-icon>${esc(text)}</span>`);
    };
    if (ents.probe_temp) {
      const probeNum = this._parseNumeric(val("probe_temp"));
      if (probeNum !== null) {
        const probeState = st("probe_temp");
        const probeUnit =
          (probeState && probeState.attributes && probeState.attributes.unit_of_measurement) ||
          tempUnit;
        let probeTarget = this._parseNumeric(val("probe_target"));
        if (probeTarget === null) probeTarget = this._parseNumeric(val("probe_setpoint"));
        const probeText =
          `${L("probe")}: ${this._formatNumber(probeNum)} ${probeUnit}` +
          (probeTarget !== null ? ` / ${this._formatNumber(probeTarget)} ${probeUnit}` : "");
        addChip("mdi:thermometer-probe", probeText, "");
      }
    }

    // Alarm banner
    const alarmRaw = val("alarm_code");
    let alarmHTML = "";
    if (
      ents.alarm_code &&
      alarmRaw !== null &&
      !["unknown", "unavailable", "", "0", "none", "no_alarm", "off"].includes(
        String(alarmRaw).toLowerCase()
      )
    ) {
      alarmHTML = `<div class="alert">
        <ha-icon icon="mdi:alert-octagon-outline"></ha-icon>
        <span>${esc(L("alarm"))}: ${esc(alarmRaw)}</span>
      </div>`;
    }

    // Controls
    const hasMode = !!ents.oven_mode;
    const hasSetpoint = !!ents.oven_setpoint;
    const hasCookTime = !!ents.cook_time;
    const showSetpoint =
      hasSetpoint && !(useDraft && hasDraftMode && !draftModeSupportsTemp);
    const showCookTime =
      hasCookTime && !(useDraft && hasDraftMode && !draftModeSupportsTime);
    const hasStart = !!ents.start;
    const hasStop = !!ents.stop;
    const hasControls = hasMode || hasSetpoint || hasCookTime || hasStart || hasStop;

    let controlsHTML = "";
    let overlayHTML = "";
    if (hasControls) {
      const modeHTML = hasMode
        ? this._buildSelect(ents.oven_mode, "oven_mode", L("mode"), {
            hideIdle: true,
            includeNone: useDraft,
            noneSelected: noSelection,
            selectedValue: useDraft
              ? hasDraftMode
                ? draft.mode
                : NONE_OPTION
              : undefined,
            noneLabel: L("mode_none"),
            placeholder: L("mode_placeholder"),
            draftKey: useDraft ? draftKey : null,
            setpointEntity: ents.oven_setpoint || "",
            helperMode: useSharedDraft ? sharedDraft.mode : "",
            helperTemperature: useSharedDraft ? sharedDraft.temperature : "",
            helperTime: useSharedDraft ? sharedDraft.time : "",
            disabled: controlsLocked || occupied,
          })
        : "";
      const steppers = [];
      if (showSetpoint) {
        const helperEntity = useSharedDraft ? sharedDraft.temperature : "";
        let spOptions;
        if (!useDraft) {
          if (active) {
            const tempEditPill = `<button type="button" class="timer-toggle edit-toggle" data-action="edit-active-temp" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.oven_setpoint)}" title="${esc(L("edit"))}" aria-label="${esc(`${L("setpoint")} ${L("edit")}`)}"><ha-icon icon="mdi:thermometer"></ha-icon><span class="timer-toggle-label">${esc(L("edit"))}</span></button>`;
            spOptions = {
              locked: true,
              headerAction: tempEditPill,
            };
          } else {
            spOptions = {};
          }
        } else {
          const spValue = noSelection
            ? 0
            : draft && draft.setpoint !== null
              ? draft.setpoint
              : "";
          spOptions = {
            locked: controlsLocked || noSelection,
            displayValue: spValue,
            draftKey,
            helperEntity,
          };
          if (!spOptions.locked) spOptions.placeholder = L("auto_value");
        }
        steppers.push(
          this._stepperHTML(
            ents.oven_setpoint,
            "oven_setpoint",
            L("setpoint"),
            setpointUnit,
            spOptions
          )
        );
        if (active && tempEditing && ents.oven_setpoint) {
          const pendingTemp =
            editTempUI.value !== null && editTempUI.value !== undefined
              ? editTempUI.value
              : "";
          const tempDialogField = this._stepperHTML(
            ents.oven_setpoint,
            "oven_setpoint",
            L("setpoint"),
            setpointUnit,
            {
              locked: false,
              activeEditKey: draftKey,
              displayValue: pendingTemp,
            }
          );
          const tempFooter = `<div class="active-edit-actions edit-dialog-actions">
            <button type="button" class="reset-btn active-edit-confirm" data-action="confirm-active-temp" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.oven_setpoint)}"><ha-icon icon="mdi:check"></ha-icon><span>${esc(L("schedule_confirm"))}</span></button>
            <button type="button" class="reset-btn active-edit-cancel" data-action="cancel-active-temp" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.oven_setpoint)}"><ha-icon icon="mdi:close"></ha-icon><span>${esc(L("cancel"))}</span></button>
          </div>`;
          overlayHTML = this._editDialogHTML({
            draftKey,
            icon: "mdi:thermometer",
            title: L("edit_temperature_title"),
            hint: L("edit_temperature_hint"),
            bodyHTML: tempDialogField,
            footerHTML: tempFooter,
            cancelAction: "cancel-active-temp",
          });
        }
      }
      if (showCookTime) {
        const helperEntity = useSharedDraft ? sharedDraft.time : "";
        const timerDisabled =
          controlsLocked ||
          (useDraft ? noSelection : scheduled || !indefinite || (active && timeEditing));
        const timerClass = noSelection
          ? "is-disabled"
          : indefinite
            ? "is-indefinite"
            : "is-timed";
        const timerIcon = noSelection
          ? "mdi:timer-outline"
          : indefinite
            ? "mdi:timer-off"
            : "mdi:timer";
        const timerLabel =
          noSelection || indefinite ? L("timer_no_time") : L("timer_timed");
        let timerTitle;
        if (useDraft) {
          timerTitle = controlsLocked
            ? L("timer_locked")
            : noSelection
              ? L("timer_no_time")
              : indefinite
                ? L("timer_set_time")
                : L("timer_no_time");
        } else {
          timerTitle =
            indefinite && !scheduled ? L("timer_set_time") : L("timer_locked");
        }
        const timerAction = `<button type="button" class="timer-toggle ${timerClass}" data-action="toggle-timer" data-draft="${useDraft ? "true" : "false"}" data-indefinite="${indefinite ? "true" : "false"}" data-draft-key="${esc(draftKey)}" data-helper-mode="${esc(useSharedDraft ? sharedDraft.mode : "")}" data-helper-time="${esc(useSharedDraft ? sharedDraft.time : "")}" data-mode-entity="${esc(ents.oven_mode || "")}" data-setpoint-entity="${esc(ents.oven_setpoint || "")}" data-time-entity="${esc(ents.cook_time || "")}" aria-pressed="${indefinite ? "true" : "false"}" aria-label="${esc(timerTitle)}" title="${esc(timerTitle)}"${timerDisabled ? " disabled" : ""}>
          <ha-icon icon="${timerIcon}"></ha-icon>
          <span class="timer-toggle-label">${esc(timerLabel)}</span>
        </button>`;
        let timeHours = "";
        let timeMinutes = "";
        if (indefinite || noSelection) {
          timeHours = "0";
          timeMinutes = "0";
        } else {
          const totalMinutes =
            useDraft
              ? draft && draft.mode && typeof draft.cookTime === "number"
                ? draft.cookTime
                : null
              : rawCookTimeNum;
          if (typeof totalMinutes === "number" && Number.isFinite(totalMinutes)) {
            const clamped = Math.max(
              0,
              Math.min(INDEFINITE_MINUTES, Math.round(totalMinutes))
            );
            timeHours = String(Math.floor(clamped / 60));
            timeMinutes = String(clamped % 60);
          }
        }
        let timeHeaderAction = timerAction;
        if (active) {
          const timeEditPill = `<button type="button" class="timer-toggle edit-toggle" data-action="edit-active-time" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.cook_time)}" data-finish-entity="${esc(ents.finish_time || "")}" title="${esc(L("edit"))}" aria-label="${esc(`${L("cook_time")} ${L("edit")}`)}"><ha-icon icon="mdi:timer-outline"></ha-icon><span class="timer-toggle-label">${esc(L("edit"))}</span></button>`;
          timeHeaderAction = `<div class="control-head-actions">${timerAction}${timeEditPill}</div>`;
        }
        const timeOptions = {
          locked: active ? true : controlsLocked || indefinite || noSelection,
          draftKey: useDraft ? draftKey : null,
          helperEntity,
          hoursValue: timeHours,
          minutesValue: timeMinutes,
          headerAction: timeHeaderAction,
        };
        steppers.push(
          this._timeStepperHTML(ents.cook_time, L("cook_time"), timeOptions)
        );
        if (active && timeEditing && ents.cook_time) {
          const pending = editTimeUI.value;
          let dialogHours = "";
          let dialogMinutes = "";
          if (pending !== null && pending !== undefined && Number.isFinite(Number(pending))) {
            const clamped = Math.max(
              0,
              Math.min(INDEFINITE_MINUTES, Math.round(Number(pending)))
            );
            dialogHours = String(Math.floor(clamped / 60));
            dialogMinutes = String(clamped % 60);
          }
          const timeDialogField = this._timeStepperHTML(
            ents.cook_time,
            L("cook_time"),
            {
              locked: false,
              activeEditKey: draftKey,
              hoursValue: dialogHours,
              minutesValue: dialogMinutes,
            }
          );
          const timeFooter = `<div class="active-edit-actions edit-dialog-actions">
            <button type="button" class="reset-btn active-edit-confirm" data-action="confirm-active-time" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.cook_time)}"><ha-icon icon="mdi:check"></ha-icon><span>${esc(L("schedule_confirm"))}</span></button>
            <button type="button" class="reset-btn active-edit-cancel" data-action="cancel-active-time" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.cook_time)}"><ha-icon icon="mdi:close"></ha-icon><span>${esc(L("cancel"))}</span></button>
          </div>`;
          overlayHTML = this._editDialogHTML({
            draftKey,
            icon: "mdi:timer-outline",
            title: L("edit_time_title"),
            hint: L("edit_time_hint"),
            bodyHTML: timeDialogField,
            footerHTML: timeFooter,
            cancelAction: "cancel-active-time",
          });
        }
      }
      const actions = [];
      const helperAttrs = useSharedDraft
        ? ` data-helper-mode="${esc(sharedDraft.mode)}" data-helper-temperature="${esc(sharedDraft.temperature)}" data-helper-time="${esc(sharedDraft.time)}"`
        : "";
      if (hasStart) {
        const startState = hass.states[ents.start];
        const startDisabled =
          !startState ||
          active ||
          scheduled ||
          noSelection ||
          draftModeStartBlocked;
        const startTitle = draftModeStartBlocked
          ? ` title="${esc(L("start_mode_not_supported"))}"`
          : "";
        actions.push(`<button type="button" class="btn-action btn-start" data-action="start" data-entity="${esc(ents.start)}" data-draft-key="${esc(draftKey)}" data-mode-entity="${esc(ents.oven_mode || "")}" data-setpoint-entity="${esc(ents.oven_setpoint || "")}" data-time-entity="${esc(ents.cook_time || "")}"${helperAttrs}${startTitle} ${startDisabled ? "disabled" : ""}>
          <ha-icon icon="mdi:play"></ha-icon>
          <span>${esc(L("start"))}</span>
        </button>`);
      }
      if (sharedDraft && sharedDraft.timer) {
        const scheduleDisabled = timerActive || !canSchedule;
        actions.push(`<button type="button" class="btn-action btn-schedule" data-action="schedule-finish" data-draft-key="${esc(draftKey)}" data-timer="${esc(timerId)}" data-helper-time="${esc(useSharedDraft ? sharedDraft.time : "")}" data-cook-minutes="${esc(draft && typeof draft.cookTime === "number" ? draft.cookTime : "")}" ${scheduleDisabled ? "disabled" : ""}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>${esc(L("schedule_finish"))}</span>
        </button>`);
      }
      if (hasStop) {
        const draftCancel =
          useDraft && hasDraftMode && !timerActive;
        if (draftCancel) {
          actions.push(`<button type="button" class="btn-action btn-stop btn-cancel-draft" data-action="cancel-draft" data-draft-key="${esc(draftKey)}"${helperAttrs}>
            <ha-icon icon="mdi:close"></ha-icon>
            <span>${esc(L("cancel"))}</span>
          </button>`);
        } else {
          const stopState = hass.states[ents.stop];
          const stopDisabled =
            !stopState || !occupied || editInProgress || stopConfirmOpen;
          const stopLabel = scheduled ? L("cancel") : L("stop");
          const stopIcon = scheduled ? "mdi:close" : "mdi:stop";
          let cancelAttrs;
          if (timerActive) {
            cancelAttrs = ` data-action="cancel-schedule" data-timer-active="true" data-timer="${esc(timerId)}" data-draft-key="${esc(draftKey)}"${helperAttrs}`;
          } else if (active) {
            cancelAttrs = ` data-action="stop-request" data-draft-key="${esc(draftKey)}" data-entity="${esc(ents.stop)}"`;
          } else {
            cancelAttrs = ` data-action="press" data-entity="${esc(ents.stop)}"`;
          }
          actions.push(`<button type="button" class="btn-action btn-stop"${cancelAttrs} ${stopDisabled ? "disabled" : ""}>
            <ha-icon icon="${stopIcon}"></ha-icon>
            <span>${esc(stopLabel)}</span>
          </button>`);
        }
      }
      const startErrorKey =
        this._startError &&
        this._startError.entity === ents.start &&
        (this._startError.key !== "start_remote_off" || remoteOff)
          ? this._startError.key
          : null;
      let scheduleHours = "0";
      let scheduleMinutes = "0";
      if (schedulePending && scheduleUI) {
        const validTime = /^\d{2}:\d{2}$/.test(String(scheduleUI.time || ""))
          ? String(scheduleUI.time)
          : this._defaultScheduleTime(
              draft && typeof draft.cookTime === "number" ? draft.cookTime : 30
            );
        const [h, m] = validTime.split(":").map(Number);
        scheduleHours = String(Math.max(0, Math.min(23, h || 0)));
        scheduleMinutes = String(Math.max(0, Math.min(59, m || 0)));
      }
      if (schedulePending && scheduleUI) {
        const scheduleEditorHTML = `<div class="schedule-editor" data-draft-key="${esc(draftKey)}">
          <span class="schedule-label">${esc(L("schedule_finish_at"))}</span>
          <div class="schedule-time-controls">
            <div class="schedule-time-part">
              <input type="number" class="schedule-time-input" data-part="hours" min="0" max="23" step="1" value="${esc(scheduleHours)}" aria-label="${esc(L("schedule_finish_at"))} (${esc(L("hours_short"))})">
              <div class="schedule-time-arrows">
                <button type="button" class="schedule-arrow" data-action="schedule-time-step" data-part="hours" data-dir="1" aria-label="${esc(L("schedule_finish_at"))} ${esc(L("hours_short"))} +"><ha-icon icon="mdi:chevron-up"></ha-icon></button>
                <button type="button" class="schedule-arrow" data-action="schedule-time-step" data-part="hours" data-dir="-1" aria-label="${esc(L("schedule_finish_at"))} ${esc(L("hours_short"))} −"><ha-icon icon="mdi:chevron-down"></ha-icon></button>
              </div>
              <span class="schedule-time-unit">${esc(L("hours_short"))}</span>
            </div>
            <div class="schedule-time-part">
              <input type="number" class="schedule-time-input" data-part="minutes" min="0" max="59" step="1" value="${esc(scheduleMinutes)}" aria-label="${esc(L("schedule_finish_at"))} (${esc(L("minutes_short"))})">
              <div class="schedule-time-arrows">
                <button type="button" class="schedule-arrow" data-action="schedule-time-step" data-part="minutes" data-dir="1" aria-label="${esc(L("schedule_finish_at"))} ${esc(L("minutes_short"))} +"><ha-icon icon="mdi:chevron-up"></ha-icon></button>
                <button type="button" class="schedule-arrow" data-action="schedule-time-step" data-part="minutes" data-dir="-1" aria-label="${esc(L("schedule_finish_at"))} ${esc(L("minutes_short"))} −"><ha-icon icon="mdi:chevron-down"></ha-icon></button>
              </div>
              <span class="schedule-time-unit">${esc(L("minutes_short"))}</span>
            </div>
          </div>
        </div>`;
        const scheduleDialogError = scheduleUI.error
          ? `<div class="control-error schedule-error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><span>${esc(L(scheduleUI.error))}</span></div>`
          : "";
        const scheduleFooter = `<div class="active-edit-actions edit-dialog-actions">
          <button type="button" class="reset-btn active-edit-confirm" data-action="confirm-schedule" data-draft-key="${esc(draftKey)}" data-timer="${esc(timerId)}" data-helper-time="${esc(useSharedDraft ? sharedDraft.time : "")}"><ha-icon icon="mdi:check"></ha-icon><span>${esc(L("schedule_confirm"))}</span></button>
          <button type="button" class="reset-btn active-edit-cancel" data-action="cancel-schedule" data-draft-key="${esc(draftKey)}" data-timer-active="false" data-timer="${esc(timerId)}"><ha-icon icon="mdi:close"></ha-icon><span>${esc(L("cancel"))}</span></button>
        </div>`;
        overlayHTML = this._editDialogHTML({
          draftKey,
          icon: "mdi:calendar-clock",
          title: L("schedule_finish"),
          hint: L("schedule_finish_hint"),
          bodyHTML: scheduleEditorHTML + scheduleDialogError,
          footerHTML: scheduleFooter,
          cancelAction: "cancel-schedule",
        });
      }
      if (scheduledByOven && ovenScheduleUI) {
        const splitTime = (value) => {
          const text = String(value || "");
          if (!/^\d{2}:\d{2}$/.test(text)) return ["", ""];
          const [h, m] = text.split(":").map(Number);
          return [
            String(Math.max(0, Math.min(23, h || 0))),
            String(Math.max(0, Math.min(59, m || 0))),
          ];
        };
        const [finishH, finishM] = splitTime(ovenScheduleUI.finish);
        const label = L("schedule_finish_at");
        const scheduleEditorHTML = `<div class="schedule-editor oven-schedule-editor" data-draft-key="${esc(draftKey)}" data-schedule-helper="${esc(scheduleHelperId)}">
          <span class="schedule-label">${esc(label)}</span>
          <div class="schedule-time-controls">
            <div class="schedule-time-part">
              <input type="number" class="schedule-time-input oven-schedule-input" data-field="finish" data-part="hours" min="0" max="23" step="1" value="${esc(finishH)}" aria-label="${esc(label)} (${esc(L("hours_short"))})">
              <div class="schedule-time-arrows">
                <button type="button" class="schedule-arrow oven-schedule-arrow" data-action="oven-schedule-step" data-part="hours" data-dir="1" aria-label="${esc(label)} ${esc(L("hours_short"))} +"><ha-icon icon="mdi:chevron-up"></ha-icon></button>
                <button type="button" class="schedule-arrow oven-schedule-arrow" data-action="oven-schedule-step" data-part="hours" data-dir="-1" aria-label="${esc(label)} ${esc(L("hours_short"))} -"><ha-icon icon="mdi:chevron-down"></ha-icon></button>
              </div>
              <span class="schedule-time-unit">${esc(L("hours_short"))}</span>
            </div>
            <div class="schedule-time-part">
              <input type="number" class="schedule-time-input oven-schedule-input" data-field="finish" data-part="minutes" min="0" max="59" step="1" value="${esc(finishM)}" aria-label="${esc(label)} (${esc(L("minutes_short"))})">
              <div class="schedule-time-arrows">
                <button type="button" class="schedule-arrow oven-schedule-arrow" data-action="oven-schedule-step" data-part="minutes" data-dir="1" aria-label="${esc(label)} ${esc(L("minutes_short"))} +"><ha-icon icon="mdi:chevron-up"></ha-icon></button>
                <button type="button" class="schedule-arrow oven-schedule-arrow" data-action="oven-schedule-step" data-part="minutes" data-dir="-1" aria-label="${esc(label)} ${esc(L("minutes_short"))} -"><ha-icon icon="mdi:chevron-down"></ha-icon></button>
              </div>
              <span class="schedule-time-unit">${esc(L("minutes_short"))}</span>
            </div>
          </div>
          <div class="oven-schedule-buttons">
            <button type="button" class="reset-btn active-edit-confirm" data-action="confirm-oven-schedule"><ha-icon icon="mdi:check"></ha-icon><span>${esc(L("schedule_confirm"))}</span></button>
            <button type="button" class="reset-btn active-edit-cancel" data-action="cancel-oven-schedule"><ha-icon icon="mdi:close"></ha-icon><span>${esc(L("cancel"))}</span></button>
          </div>
        </div>`;
        overlayHTML = this._editDialogHTML({
          draftKey,
          icon: "mdi:calendar-clock",
          title: L("edit_schedule_title"),
          hint: L("edit_schedule_hint"),
          bodyHTML: scheduleEditorHTML,
          cancelAction: "cancel-oven-schedule",
        });
      }
      const stopConfirmHTML =
        stopConfirmOpen && stopConfirmEntry
          ? `<div class="stop-confirm-editor" data-draft-key="${esc(draftKey)}">
              <div class="stop-confirm-head">
                <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                <span class="stop-confirm-title">${esc(L("stop_confirm_title"))}</span>
                <span class="stop-confirm-countdown" data-stop-countdown="${esc(draftKey)}">${esc(L("stop_confirm_countdown", { seconds: Math.max(0, stopConfirmEntry.remaining) }))}</span>
              </div>
              <div class="active-edit-actions stop-confirm-actions">
                <button type="button" class="reset-btn active-edit-confirm" data-action="confirm-stop" data-draft-key="${esc(draftKey)}" data-entity="${esc(stopConfirmEntry.entity)}"><ha-icon icon="mdi:check"></ha-icon><span>${esc(L("schedule_confirm"))}</span></button>
                <button type="button" class="reset-btn active-edit-cancel" data-action="cancel-stop" data-draft-key="${esc(draftKey)}"><ha-icon icon="mdi:close"></ha-icon><span>${esc(L("cancel"))}</span></button>
              </div>
            </div>`
          : "";
      const modeHintHTML =
        useDraft && hasDraftMode && draftModeStartBlocked
          ? `<div class="control-hint"><ha-icon icon="mdi:information-outline"></ha-icon><span>${esc(L("start_mode_not_supported"))}</span></div>`
          : "";
      controlsHTML = `<div class="controls">
        ${modeHTML}
        ${steppers.length ? `<div class="steppers">${steppers.join("")}</div>` : ""}
        ${actions.length ? `<div class="actions">${actions.join("")}</div>` : ""}
        ${stopConfirmHTML}
        ${modeHintHTML}
        ${startErrorKey ? `<div class="control-error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><span>${esc(L(startErrorKey))}</span></div>` : ""}
      </div>`;
    }

    if (overlayHTML) {
      this._pendingEditOverlays = this._pendingEditOverlays || [];
      this._pendingEditOverlays.push(overlayHTML);
    }

    return `<section class="cavity status-${statusKey}${occupied ? " is-active" : ""}">
      <div class="cavity-head">
        <span class="cavity-name">${esc(cavity.name)}</span>
        <span class="status-pill"${statusMoreInfo}>
          <ha-icon icon="${statusIcon}"></ha-icon>
          <span>${esc(L(`status_${statusKey}`))}</span>
        </span>
      </div>
      ${alarmHTML}
      <div class="cavity-main">
        <div class="gauge"${gaugeMoreInfo ? ` data-more-info="${esc(gaugeMoreInfo)}"` : ""}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="gauge-bg" cx="60" cy="60" r="${PROGRESS_RADIUS}"></circle>
            <circle class="gauge-progress" cx="60" cy="60" r="${PROGRESS_RADIUS}" stroke-dasharray="${PROGRESS_CIRCUMFERENCE.toFixed(2)}" stroke-dashoffset="${hasProgress ? dashOffset : PROGRESS_CIRCUMFERENCE.toFixed(2)}"></circle>
          </svg>
          <div class="gauge-center">
            <div class="gauge-temp">${esc(tempDisplay)}${tempDisplay !== "—" ? `<span class="unit">${esc(tempUnit)}</span>` : ""}</div>
            <div class="gauge-label">${esc(L("actual"))}</div>
          </div>
        </div>
        <div class="facts">${facts.join("")}</div>
      </div>
      ${chips.length ? `<div class="chips">${chips.join("")}</div>` : ""}
      ${controlsHTML}
    </section>`;
  }

  _buildSelect(entityId, translationKey, labelText, options = {}) {
    const stateObj = this._hass.states[entityId] || null;
    const rawState = stateObj ? stateObj.state : "";
    const selectedRaw =
      options.selectedValue !== undefined ? options.selectedValue : rawState;
    const allOptions = Array.isArray(stateObj && stateObj.attributes && stateObj.attributes.options)
      ? stateObj.attributes.options.slice()
      : [];
    const list = options.hideIdle
      ? allOptions.filter((o) => {
          const k = String(o).toLowerCase();
          return k !== "no_operation" && k !== "nooperation";
        })
      : allOptions;
    if (translationKey === "oven_mode" && options.hideIdle) {
      list.sort((a, b) => modeOrderRank(a) - modeOrderRank(b));
    }

    const current = list.find((o) => o === selectedRaw);
    const invalidRaw = ["", "unknown", "unavailable"].includes(selectedRaw);
    let optsHTML = "";
    if (options.includeNone) {
      const noneSelected =
        options.noneSelected === true || selectedRaw === NONE_OPTION;
      optsHTML += `<option value="${NONE_OPTION}"${noneSelected ? " selected" : ""}>${esc(options.noneLabel || "")}</option>`;
      if (!noneSelected && current === undefined && !invalidRaw) {
        optsHTML += `<option value="${esc(selectedRaw)}" selected>${esc(this._displayOption(translationKey, selectedRaw))}</option>`;
      }
    } else if (current === undefined) {
      if (rawState && !["", "unknown", "unavailable"].includes(rawState)) {
        optsHTML += `<option value="${esc(rawState)}" selected>${esc(this._displayOption(translationKey, rawState))}</option>`;
      } else if (options.placeholder) {
        optsHTML += `<option value="" selected>${esc(options.placeholder)}</option>`;
      }
    }
    const noneActive =
      options.includeNone &&
      (options.noneSelected === true || selectedRaw === NONE_OPTION);
    optsHTML += list
      .map(
        (o) =>
          `<option value="${esc(o)}"${o === current && !noneActive ? " selected" : ""}>${esc(this._displayOption(translationKey, o))}</option>`
      )
      .join("");

    const disabled =
      !stateObj || rawState === "unavailable" || options.disabled === true;
    const helperAttrs = options.helperMode
      ? ` data-helper-mode="${esc(options.helperMode)}" data-helper-temperature="${esc(options.helperTemperature || "")}" data-helper-time="${esc(options.helperTime || "")}"`
      : "";
    const draftAttrs = options.draftKey
      ? ` data-draft="true" data-draft-key="${esc(options.draftKey)}"${options.setpointEntity ? ` data-setpoint-entity="${esc(options.setpointEntity)}"` : ""}${helperAttrs}`
      : "";
    return `<div class="field">
      <label class="control-label">${esc(labelText)}</label>
      <select class="mode-select" data-entity="${esc(entityId)}" data-translation-key="${esc(translationKey || "")}"${draftAttrs} aria-label="${esc(labelText)}"${disabled ? " disabled" : ""}>
        ${optsHTML}
      </select>
    </div>`;
  }

  _stepperHTML(entityId, key, labelText, unitFallback, options = {}) {
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const num = this._parseNumeric(stateObj ? stateObj.state : null);
    const unit = attrs.unit_of_measurement || unitFallback || "";
    const step = this._defaultStep(key, attrs);
    const locked = options.locked === true;
    const displayValue =
      options.displayValue !== undefined ? options.displayValue : null;
    const placeholder = options.placeholder || "—";
    const minAttr = Number.isFinite(Number(attrs.min)) && attrs.min !== null && attrs.min !== undefined
      ? ` min="${esc(attrs.min)}"`
      : "";
    const maxAttr = Number.isFinite(Number(attrs.max)) && attrs.max !== null && attrs.max !== undefined
      ? ` max="${esc(attrs.max)}"`
      : "";
    const disabled =
      !stateObj || stateObj.state === "unavailable" || locked === true;
    const inputValue =
      displayValue !== null && displayValue !== undefined
        ? String(displayValue)
        : num === null
          ? ""
          : String(num);
    const helperAttr = options.helperEntity
      ? ` data-helper-entity="${esc(options.helperEntity)}"`
      : "";
    const draftAttrs = options.draftKey
      ? ` data-draft="true" data-draft-key="${esc(options.draftKey)}"${helperAttr}`
      : "";
    const activeEditAttr = options.activeEditKey
      ? ` data-active-edit="${esc(options.activeEditKey)}"`
      : "";

    const headerAction = options.headerAction || "";
    const footerHTML = options.footerHTML || "";
    return `<div class="field">
      <div class="control-head">
        <label class="control-label">${esc(labelText)}</label>
        ${headerAction}
      </div>
      <div class="stepper-box">
        <button type="button" class="step-btn" data-action="step" data-entity="${esc(entityId)}" data-key="${key}" data-dir="-1"${draftAttrs}${activeEditAttr} aria-label="${esc(labelText)} -"${disabled ? " disabled" : ""}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <div class="stepper-value">
          <input class="stepper-input" type="number" inputmode="decimal" data-number-entity="${esc(entityId)}" data-key="${key}"${draftAttrs}${activeEditAttr} value="${inputValue}" placeholder="${esc(placeholder)}" step="${step}"${minAttr}${maxAttr}${disabled ? " disabled" : ""} aria-label="${esc(labelText)}">
          <span class="stepper-unit">${esc(unit)}</span>
        </div>
        <button type="button" class="step-btn" data-action="step" data-entity="${esc(entityId)}" data-key="${key}" data-dir="1"${draftAttrs}${activeEditAttr} aria-label="${esc(labelText)} +"${disabled ? " disabled" : ""}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      ${footerHTML}
    </div>`;
  }

  _timeStepperHTML(entityId, labelText, options = {}) {
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const locked = options.locked === true;
    const disabled =
      !stateObj || stateObj.state === "unavailable" || locked === true;
    const timeStep = this._defaultStep("cook_time", attrs);
    const helperAttr = options.helperEntity
      ? ` data-helper-entity="${esc(options.helperEntity)}"`
      : "";
    const draftAttrs = options.draftKey
      ? ` data-draft="true" data-draft-key="${esc(options.draftKey)}"${helperAttr}`
      : "";
    const activeEditAttr = options.activeEditKey
      ? ` data-active-edit="${esc(options.activeEditKey)}"`
      : "";
    const hoursValue =
      options.hoursValue !== undefined && options.hoursValue !== null
        ? String(options.hoursValue)
        : "";
    const minutesValue =
      options.minutesValue !== undefined && options.minutesValue !== null
        ? String(options.minutesValue)
        : "";
    const hoursLabel = t(this._hass, "hours_short");
    const minutesLabel = t(this._hass, "minutes_short");
    const headerAction = options.headerAction || "";
    const footerHTML = options.footerHTML || "";
    return `<div class="field">
      <div class="control-head">
        <label class="control-label">${esc(labelText)}</label>
        ${headerAction}
      </div>
      <div class="time-split">
        <div class="time-part">
          <button type="button" class="time-step-btn" data-action="step-time" data-entity="${esc(entityId)}" data-part="hours" data-dir="-1"${activeEditAttr} aria-label="${esc(labelText)} ${esc(hoursLabel)} -"${disabled ? " disabled" : ""}>
            <ha-icon icon="mdi:minus"></ha-icon>
          </button>
          <input class="time-input" type="number" inputmode="numeric" min="0" max="23" step="1" data-time-part="hours" data-number-entity="${esc(entityId)}" data-key="cook_time"${draftAttrs}${activeEditAttr} value="${esc(hoursValue)}" placeholder="—"${disabled ? " disabled" : ""} aria-label="${esc(labelText)} (${esc(hoursLabel)})">
          <span class="time-unit">${esc(hoursLabel)}</span>
          <button type="button" class="time-step-btn" data-action="step-time" data-entity="${esc(entityId)}" data-part="hours" data-dir="1"${activeEditAttr} aria-label="${esc(labelText)} ${esc(hoursLabel)} +"${disabled ? " disabled" : ""}>
            <ha-icon icon="mdi:plus"></ha-icon>
          </button>
        </div>
        <div class="time-part">
          <button type="button" class="time-step-btn" data-action="step-time" data-entity="${esc(entityId)}" data-part="minutes" data-dir="-1"${activeEditAttr} aria-label="${esc(labelText)} ${esc(minutesLabel)} -"${disabled ? " disabled" : ""}>
            <ha-icon icon="mdi:minus"></ha-icon>
          </button>
          <input class="time-input" type="number" inputmode="numeric" min="0" max="59" step="${esc(timeStep)}" data-time-part="minutes" data-number-entity="${esc(entityId)}" data-key="cook_time"${draftAttrs}${activeEditAttr} value="${esc(minutesValue)}" placeholder="—"${disabled ? " disabled" : ""} aria-label="${esc(labelText)} (${esc(minutesLabel)})">
          <span class="time-unit">${esc(minutesLabel)}</span>
          <button type="button" class="time-step-btn" data-action="step-time" data-entity="${esc(entityId)}" data-part="minutes" data-dir="1"${activeEditAttr} aria-label="${esc(labelText)} ${esc(minutesLabel)} +"${disabled ? " disabled" : ""}>
            <ha-icon icon="mdi:plus"></ha-icon>
          </button>
        </div>
      </div>
      ${footerHTML}
    </div>`;
  }

  _draftKey(ents) {
    return `${ents.oven_mode || ""}|${ents.oven_setpoint || ""}|${ents.cook_time || ""}`;
  }

  _setDraftMode(draftKey, mode) {
    if (!draftKey) return;
    if (!mode || mode === NONE_OPTION) {
      this._drafts.delete(draftKey);
      return;
    }
    const current = this._drafts.get(draftKey);
    if (current && current.mode === mode) return;
    this._drafts.set(draftKey, { mode, setpoint: null, cookTime: null });
  }

  _setDraftNumber(draftKey, field, value) {
    const draft = this._drafts.get(draftKey);
    if (!draft || !draft.mode) return;
    draft[field] = value;
    this._drafts.set(draftKey, draft);
  }

  _customModeDefault(modeDefaults, mode) {
    if (!modeDefaults || !mode) return null;
    if (modeDefaults[mode]) return modeDefaults[mode];
    const blank = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const normalized = blank(mode);
    const key = Object.keys(modeDefaults).find((name) => blank(name) === normalized);
    return key ? modeDefaults[key] : null;
  }

  _loadModeSpecs(entityId) {
    if (!entityId || !this._hass) return Promise.resolve({});
    if (this._modeSpecs.has(entityId)) {
      return Promise.resolve(this._modeSpecs.get(entityId));
    }
    if (this._modeSpecsPromises.has(entityId)) {
      return this._modeSpecsPromises.get(entityId);
    }
    const cavities = this._resolveState().cavities;
    const fallbackModes = cavities
      .map((item) => item.entities && item.entities.oven_mode)
      .filter((id) => !!id && id !== entityId);
    const promise = fetchModeSpecs(this._hass, entityId, fallbackModes)
      .catch(() => null)
      .then((fetched) => {
        const specs = fetched || {};
        this._modeSpecs.set(entityId, specs);
        this._modeSpecsPromises.delete(entityId);
        this._lastSignature = null;
        if (this.isConnected) this._render();
        return specs;
      });
    this._modeSpecsPromises.set(entityId, promise);
    return promise;
  }

  async _getModeDefaults(entityId, mode, setpointEntity) {
    if (!mode || mode === NONE_OPTION) return null;
    const specs = await this._loadModeSpecs(entityId);
    const spec = modeSpecForMode(specs, mode);
    const spState =
      setpointEntity && this._hass ? this._hass.states[setpointEntity] : null;
    const unit =
      (spState && spState.attributes && spState.attributes.unit_of_measurement) || "";
    let defaults = modeDefaultsForUnit(specs, mode, unit);
    const cavities = this._resolveState().cavities;
    const cavity = cavities.find(
      (item) => item.entities && item.entities.oven_mode === entityId
    );
    const custom = cavity ? this._customModeDefault(cavity.modeDefaults, mode) : null;
    if (custom) {
      defaults = defaults || { temperature: null, minutes: null };
      if (
        (!spec || !spec.control || spec.temperatureSupported) &&
        typeof custom.temperature === "number"
      ) {
        defaults.temperature = custom.temperature;
      }
      if (
        (!spec || !spec.control || spec.timeSupported) &&
        typeof custom.minutes === "number"
      ) {
        defaults.minutes = custom.minutes;
      }
    }
    return defaults;
  }

  async _loadModeDefaults(entityId, draftKey, mode) {
    if (!draftKey || !mode || mode === NONE_OPTION) return;
    const setpointEntity = String(draftKey).split("|")[1] || "";
    const defaults = await this._getModeDefaults(entityId, mode, setpointEntity);
    const draft = this._drafts.get(draftKey);
    if (!draft || draft.mode !== mode) return;
    let changed = false;
    if (
      draft.setpoint === null &&
      defaults &&
      typeof defaults.temperature === "number"
    ) {
      draft.setpoint = defaults.temperature;
      changed = true;
    }
    if (
      draft.cookTime === null &&
      defaults &&
      typeof defaults.minutes === "number"
    ) {
      draft.cookTime = defaults.minutes;
      changed = true;
    }
    const spec = modeSpecForMode(this._modeSpecs.get(entityId), mode);
    if (spec && spec.control) {
      if (!spec.temperatureSupported && draft.setpoint !== null) {
        draft.setpoint = null;
        changed = true;
      }
      if (!spec.timeSupported && draft.cookTime !== null) {
        draft.cookTime = null;
        changed = true;
      }
    }
    if (changed) this._drafts.set(draftKey, draft);
    this._lastSignature = null;
    if (this.isConnected) this._render();
  }

  _readSharedDraft(draftConfig) {
    if (!draftConfig || !draftConfig.mode || !this._hass) return null;
    const modeState = this._hass.states[draftConfig.mode] || null;
    const rawMode = modeState ? String(modeState.state || "").trim() : "";
    const lowerMode = rawMode.toLowerCase();
    if (
      !rawMode ||
      ["unknown", "unavailable", "nooperation", "no_operation"].includes(lowerMode)
    ) {
      return null;
    }
    const spState = draftConfig.temperature
      ? this._hass.states[draftConfig.temperature] || null
      : null;
    const timeState = draftConfig.time
      ? this._hass.states[draftConfig.time] || null
      : null;
    const sp = this._parseNumeric(spState ? spState.state : null);
    const mins = this._parseNumeric(timeState ? timeState.state : null);
    return {
      mode: rawMode,
      setpoint: sp !== null && sp > 0 ? sp : null,
      cookTime: mins !== null && mins > 0 ? mins : null,
    };
  }

  _callHelperValue(entityId, value) {
    if (!entityId) return Promise.resolve();
    const domain = String(entityId).split(".")[0];
    if (!["input_text", "input_select", "input_number"].includes(domain)) {
      return Promise.reject(new Error(`OvenCard: unsupported draft helper ${entityId}`));
    }
    return this._callService(domain, "set_value", { entity_id: entityId, value });
  }

  _writeSharedDraft(draftConfig, mode, temperature, minutes) {
    if (!draftConfig) return Promise.resolve();
    const tempValue = typeof temperature === "number" ? temperature : 0;
    const timeValue = typeof minutes === "number" ? minutes : 0;
    const writes = [];
    if (draftConfig.mode) {
      writes.push(this._callHelperValue(draftConfig.mode, mode || ""));
    }
    if (draftConfig.temperature) {
      writes.push(this._callHelperValue(draftConfig.temperature, tempValue));
    }
    if (draftConfig.time) {
      writes.push(this._callHelperValue(draftConfig.time, timeValue));
    }
    return Promise.all(writes.map((p) => p.catch(() => {})));
  }

  async _applySharedModeChange(entityId, dataset, value) {
    const draftKey = dataset.draftKey || "";
    const draftConfig = {
      mode: dataset.helperMode || "",
      temperature: dataset.helperTemperature || "",
      time: dataset.helperTime || "",
    };
    if (!draftConfig.mode) return;
    const token = (this._sharedDraftTokens.get(draftKey) || 0) + 1;
    this._sharedDraftTokens.set(draftKey, token);
    this._startError = null;
    const modeValue = value === NONE_OPTION ? "" : value;
    if (!modeValue) {
      await this._writeSharedDraft(draftConfig, "", 0, 0);
      return;
    }
    const defaults = await this._getModeDefaults(
      entityId,
      modeValue,
      dataset.setpointEntity || ""
    );
    if (this._sharedDraftTokens.get(draftKey) !== token) return;
    const temp =
      defaults && typeof defaults.temperature === "number"
        ? defaults.temperature
        : 0;
    const mins =
      defaults && typeof defaults.minutes === "number" ? defaults.minutes : 0;
    await this._writeSharedDraft(draftConfig, modeValue, temp, mins);
  }

  _stepSharedNumber(draftKey, entityId, helperEntity, key, dir) {
    if (!helperEntity) return;
    const stateObj = this._hass && this._hass.states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep(key, attrs);
    const helperObj = this._hass && this._hass.states[helperEntity];
    const rawCurrent = this._parseNumeric(helperObj ? helperObj.state : null);
    const current = rawCurrent !== null && rawCurrent > 0 ? rawCurrent : null;
    let next;
    if (current === null) {
      next = this._clampAndAlign(this._fallbackValue(key, attrs), attrs, key, step);
    } else {
      next = this._clampAndAlign(current + Number(dir) * step, attrs, key, step);
    }
    if (current !== null && next === current) return;
    this._startError = null;
    this._callHelperValue(helperEntity, next).catch(() => {});
  }

  _parseNumeric(value) {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    if (text === "" || text === "unknown" || text === "unavailable") return null;
    const num = Number(text);
    return Number.isFinite(num) ? num : null;
  }

  _formatNumber(num) {
    try {
      return new Intl.NumberFormat(this._lang(), { maximumFractionDigits: 0 }).format(num);
    } catch (err) {
      return String(num);
    }
  }

  _formatDuration(minutes) {
    const total = Math.round(Number(minutes));
    if (!Number.isFinite(total) || total < 0) return "—";
    const minLabel = t(this._hass, "minutes_short");
    const hourLabel = t(this._hass, "hours_short");
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    if (hours > 0) return `${hours} ${hourLabel} ${mins} ${minLabel}`;
    return `${mins} ${minLabel}`;
  }

  _formatFinishTime(raw) {
    if (!raw || raw === "unknown" || raw === "unavailable") return null;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return null;
    const lang = this._lang();
    try {
      const time = new Intl.DateTimeFormat(lang, {
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
      const now = new Date();
      if (date.toDateString() === now.toDateString()) return time;
      const day = new Intl.DateTimeFormat(lang, {
        weekday: "short",
        day: "numeric",
        month: "numeric",
      }).format(date);
      return `${day} ${time}`;
    } catch (err) {
      return date.toLocaleTimeString();
    }
  }

  _formatScheduledTime(date) {
    const rounded = new Date(date.getTime());
    if (rounded.getSeconds() >= 30) {
      rounded.setMinutes(rounded.getMinutes() + 1);
    }
    rounded.setSeconds(0, 0);
    return this._formatFinishTime(rounded.toISOString());
  }

  _displayOption(translationKey, value) {
    if (value === null || value === undefined) return "";
    if (translationKey === "oven_mode") {
      return translateMode(this._hass, value);
    }
    const raw = String(value);
    const snake = raw
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/[\s-]+/g, "_")
      .toLowerCase();
    if (translationKey) {
      try {
        const loc = this._hass && typeof this._hass.localize === "function"
          ? this._hass.localize.bind(this._hass)
          : null;
        if (loc) {
          for (const candidate of [raw, raw.toLowerCase(), snake]) {
            const localized = loc(
              `component.localthings.entity.select.${translationKey}.state.${candidate}`
            );
            if (localized) return localized;
          }
        }
      } catch (err) {
        // fall through to prettified value
      }
    }
    const text = raw
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/_/g, " ")
      .trim();
    return text.replace(/^./, (c) => c.toUpperCase());
  }

  _defaultStep(key, attrs) {
    const config = this._config || {};
    if (key === "cook_time") {
      const configured = Number(config.time_step);
      if (Number.isFinite(configured) && configured > 0) return configured;
      return 1;
    }
    if (key === "oven_setpoint") {
      const configured = Number(config.setpoint_step);
      if (Number.isFinite(configured) && configured > 0) return configured;
      const attrStep = Number(attrs.step);
      return Number.isFinite(attrStep) && attrStep > 0 ? attrStep : 5;
    }
    const attrStep = Number(attrs.step);
    return Number.isFinite(attrStep) && attrStep > 0 ? attrStep : 1;
  }

  _fallbackValue(key, attrs) {
    if (key === "oven_setpoint") {
      const unit = String(attrs.unit_of_measurement || "");
      return /F/i.test(unit) ? 350 : 180;
    }
    if (key === "cook_time") return 30;
    const min = Number(attrs.min);
    return Number.isFinite(min) ? min : 0;
  }

  _clampAndAlign(value, attrs, key, step) {
    let min = Number(attrs.min);
    let max = Number(attrs.max);
    if (attrs.min === null || attrs.min === undefined || !Number.isFinite(min)) {
      min = -Infinity;
    }
    if (attrs.max === null || attrs.max === undefined || !Number.isFinite(max)) {
      max = Infinity;
    }
    let result = Number(value);
    if (!Number.isFinite(result)) result = this._fallbackValue(key, attrs);
    result = Math.max(min, Math.min(max, result));
    const base = Number.isFinite(min) ? min : 0;
    const s = step > 0 ? step : 1;
    result = base + Math.round((result - base) / s) * s;
    result = Math.round(result * 1000) / 1000;
    return Math.max(min, Math.min(max, result));
  }

  _callService(domain, service, data) {
    if (!this._hass || typeof this._hass.callService !== "function") {
      return Promise.reject(new Error("Home Assistant is not ready"));
    }
    return Promise.resolve(this._hass.callService(domain, service, data)).catch((err) => {
      console.error("OvenCard: service call failed", `${domain}.${service}`, data, err);
      this._lastSignature = null;
      this._render();
      throw err;
    });
  }

  _toggle(entityId) {
    const stateObj = this._hass && this._hass.states[entityId];
    const on = !!stateObj && stateObj.state === "on";
    return this._callService("switch", on ? "turn_off" : "turn_on", {
      entity_id: entityId,
    }).catch(() => {});
  }

  _press(entityId) {
    return this._callService("button", "press", { entity_id: entityId }).catch(() => {});
  }

  _hasStartCookingService() {
    const services = this._hass && this._hass.services;
    if (!services) return false;
    return !!(services.localthings && services.localthings.start_cooking);
  }

  async _resolveDeviceId(entityId) {
    if (!entityId) return null;
    if (this._deviceIdCache.has(entityId)) return this._deviceIdCache.get(entityId);
    const display = this._hass && this._hass.entities && this._hass.entities[entityId];
    if (display && display.device_id) {
      this._deviceIdCache.set(entityId, display.device_id);
      return display.device_id;
    }
    if (!this._hass || typeof this._hass.callWS !== "function") return null;
    const entry = await this._hass.callWS({
      type: "config/entity_registry/get",
      entity_id: entityId,
    });
    const deviceId = entry && entry.device_id ? entry.device_id : null;
    if (deviceId) this._deviceIdCache.set(entityId, deviceId);
    return deviceId;
  }

  async _startWithCookingService(entityId, draft) {
    const deviceId = await this._resolveDeviceId(entityId);
    if (!deviceId) {
      throw new Error("OvenCard: no device_id found for start entity");
    }
    const data = { device_id: deviceId, mode: draft.mode };
    if (typeof draft.setpoint === "number") data.temperature = draft.setpoint;
    if (typeof draft.cookTime === "number") {
      data.duration = Math.round(draft.cookTime * 60);
    }
    return this._callService("localthings", "start_cooking", data);
  }

  async _startLegacy(dataset, draft, entityId) {
    if (dataset.modeEntity) {
      await this._callService("select", "select_option", {
        entity_id: dataset.modeEntity,
        option: draft.mode,
      });
    }
    if (dataset.setpointEntity && typeof draft.setpoint === "number") {
      await this._callService("number", "set_value", {
        entity_id: dataset.setpointEntity,
        value: draft.setpoint,
      });
    }
    if (dataset.timeEntity && typeof draft.cookTime === "number") {
      await this._callService("number", "set_value", {
        entity_id: dataset.timeEntity,
        value: draft.cookTime,
      });
    }
    return this._callService("button", "press", { entity_id: entityId });
  }

  _startCook(entityId, dataset = {}) {
    if (!this._hass) return Promise.resolve();
    const draftKey = dataset.draftKey || "";
    const helperMode = dataset.helperMode || "";
    const draft = helperMode
      ? this._readSharedDraft({
          mode: helperMode,
          temperature: dataset.helperTemperature || "",
          time: dataset.helperTime || "",
        })
      : draftKey
        ? this._drafts.get(draftKey)
        : null;
    if (!draft || !draft.mode) return Promise.resolve();
    const modeEntity = dataset.modeEntity || "";
    const modeSpecs = modeEntity ? this._modeSpecs.get(modeEntity) : null;
    const modeSpec = modeSpecForMode(modeSpecs, draft.mode);
    if (modeSpec && modeSpec.control && modeSpec.startable === false) {
      this._startError = { entity: entityId, key: "start_mode_not_supported" };
      this._lastSignature = null;
      this._render();
      return Promise.resolve();
    }
    const startDraft = { ...draft };
    if (modeSpec && modeSpec.control) {
      if (!modeSpec.temperatureSupported) startDraft.setpoint = null;
      if (!modeSpec.timeSupported) startDraft.cookTime = null;
    }
    if (this._startingKeys.has(draftKey)) return Promise.resolve();
    this._startingKeys.add(draftKey);
    const hadError = !!this._startError;
    this._startError = null;
    if (hadError) {
      this._lastSignature = null;
      this._render();
    }
    const run = this._hasStartCookingService()
      ? this._startWithCookingService(entityId, startDraft)
      : this._startLegacy(dataset, startDraft, entityId);
    return run
      .catch(() => {
        const { shared } = this._resolveState();
        const remoteId = shared && shared.remote_control;
        const remoteObj = remoteId ? this._hass.states[remoteId] : null;
        const key =
          remoteObj && remoteObj.state === "off"
            ? "start_remote_off"
            : "start_failed";
        this._startError = { entity: entityId, key };
        this._lastSignature = null;
        this._render();
      })
      .finally(() => {
        this._startingKeys.delete(draftKey);
      });
  }

  async _restoreDraftTime(dataset, draftKey, helperTime, token) {
    const modeEntity = dataset.modeEntity || "";
    const setpointEntity = dataset.setpointEntity || "";
    let mode = "";
    if (helperTime) {
      const helperMode = dataset.helperMode || "";
      const modeState =
        helperMode && this._hass ? this._hass.states[helperMode] : null;
      mode = modeState ? String(modeState.state || "").trim() : "";
    } else {
      const draft = this._drafts.get(draftKey);
      mode = draft && draft.mode ? draft.mode : "";
    }
    let minutes = 5;
    const blankMode = mode.toLowerCase();
    if (
      modeEntity &&
      mode &&
      !["", "no_operation", "nooperation"].includes(blankMode)
    ) {
      const defaults = await this._getModeDefaults(
        modeEntity,
        mode,
        setpointEntity
      );
      if (
        defaults &&
        typeof defaults.minutes === "number" &&
        defaults.minutes > 0 &&
        defaults.minutes < INDEFINITE_MINUTES
      ) {
        minutes = defaults.minutes;
      }
    }
    if (this._timerTokens.get(draftKey) !== token) return;
    if (helperTime) {
      await this._callHelperValue(helperTime, minutes).catch(() => {});
      return;
    }
    const draft = this._drafts.get(draftKey);
    if (!draft || !draft.mode || draft.mode !== mode) return;
    draft.cookTime = minutes;
    this._drafts.set(draftKey, draft);
    this._lastSignature = null;
    this._render();
  }

  _toggleTimer(button) {
    if (!this._hass || !button) return Promise.resolve();
    const indefinite = button.dataset.indefinite === "true";
    const isDraft = button.dataset.draft === "true";
    const draftKey = button.dataset.draftKey || "";
    const helperTime = button.dataset.helperTime || "";
    if (isDraft) {
      this._startError = null;
      const token = (this._timerTokens.get(draftKey) || 0) + 1;
      this._timerTokens.set(draftKey, token);
      if (!indefinite) {
        if (helperTime) {
          return this._callHelperValue(helperTime, INDEFINITE_MINUTES).catch(
            () => {}
          );
        }
        const draft = this._drafts.get(draftKey);
        if (!draft || !draft.mode) return Promise.resolve();
        draft.cookTime = INDEFINITE_MINUTES;
        this._drafts.set(draftKey, draft);
        this._lastSignature = null;
        this._render();
        return Promise.resolve();
      }
      return this._restoreDraftTime(button.dataset, draftKey, helperTime, token);
    }
    if (!indefinite) return Promise.resolve();
    return this._exitIndefiniteCooking(button.dataset);
  }

  async _exitIndefiniteCooking(dataset) {
    const timeEntity = dataset.timeEntity || "";
    if (!timeEntity) return;
    const minutes = 5;
    const timeState = this._hass && this._hass.states[timeEntity];
    const attrs = (timeState && timeState.attributes) || {};
    const step = this._defaultStep("cook_time", attrs);
    let value = this._clampAndAlign(minutes, attrs, "cook_time", step);
    if (!Number.isFinite(value) || value <= 0 || value >= INDEFINITE_MINUTES) {
      value = minutes;
    }
    this._startError = null;
    try {
      await this._callService("number", "set_value", {
        entity_id: timeEntity,
        value,
      });
    } catch (err) {
      // _callService already logged and re-rendered.
    }
  }

  _stepDraftNumber(draftKey, entityId, key, dir) {
    const draft = this._drafts.get(draftKey);
    if (!draft || !draft.mode) return;
    const field =
      key === "oven_setpoint"
        ? "setpoint"
        : key === "cook_time"
          ? "cookTime"
          : null;
    if (!field) return;
    const stateObj = this._hass && this._hass.states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep(key, attrs);
    const current = typeof draft[field] === "number" ? draft[field] : null;
    let next;
    if (current === null) {
      next = this._clampAndAlign(this._fallbackValue(key, attrs), attrs, key, step);
    } else {
      next = this._clampAndAlign(
        current + Number(dir) * step,
        attrs,
        key,
        step
      );
    }
    if (current !== null && next === current) return;
    draft[field] =
      key === "cook_time" && next <= 0 ? INDEFINITE_MINUTES : next;
    this._drafts.set(draftKey, draft);
    this._startError = null;
    this._lastSignature = null;
    this._render();
  }

  _parseTimePart(input, max) {
    if (!input) return 0;
    const raw = String(input.value ?? "").trim();
    if (raw === "" || !Number.isFinite(Number(raw))) return 0;
    return Math.max(0, Math.min(max, Math.round(Number(raw))));
  }

  _defaultScheduleTime(cookMinutes) {
    const now = new Date();
    const total =
      (((now.getHours() * 60 + now.getMinutes() + cookMinutes) % 1440) + 1440) %
      1440;
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  _clockTimeFromMinutes(totalMinutes) {
    const total =
      ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  _parseClockTimeMinutes(value) {
    const match = /^(\d{2}):(\d{2})$/.exec(String(value || "").trim());
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  _ovenScheduleStorageKey(draftKey) {
    return `${OVEN_SCHEDULE_STORAGE_PREFIX}${draftKey}`;
  }

  _ovenScheduleStorage() {
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      return window.localStorage;
    } catch (err) {
      return null;
    }
  }

  _nextFinishTimestamp(finish) {
    const minutes = this._parseClockTimeMinutes(finish);
    if (minutes === null) return 0;
    const now = new Date();
    const finishAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      Math.floor(minutes / 60),
      minutes % 60,
      0,
      0
    );
    if (finishAt.getTime() <= now.getTime()) {
      finishAt.setDate(finishAt.getDate() + 1);
    }
    return finishAt.getTime();
  }

  _buildOvenScheduleToken(times) {
    const finish =
      times && this._parseClockTimeMinutes(times.finish) !== null
        ? times.finish
        : "";
    if (!finish) return "";
    const finishDate = new Date(this._nextFinishTimestamp(finish));
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${finishDate.getFullYear()}-${pad(finishDate.getMonth() + 1)}-${pad(finishDate.getDate())}T${finish}`;
    const signature =
      times && typeof times.signature === "string" ? times.signature : "";
    return signature ? `${stamp}|${signature}` : stamp;
  }

  _parseOvenScheduleToken(raw, signature = "") {
    const text = String(raw ?? "").trim();
    if (!text || ["unknown", "unavailable"].includes(text.toLowerCase())) {
      return null;
    }
    if (/^\d{2}:\d{2}$/.test(text)) {
      return this._parseClockTimeMinutes(text) === null
        ? null
        : { finish: text, finishAt: 0, signature: "" };
    }
    const parts = text.split("|");
    const datePart = parts.shift() || "";
    const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?$/.exec(
      datePart
    );
    if (!match) return null;
    const finish = `${match[4]}:${match[5]}`;
    if (this._parseClockTimeMinutes(finish) === null) return null;
    const finishAt = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      0,
      0
    ).getTime();
    if (!Number.isFinite(finishAt)) return null;
    if (Date.now() > finishAt + 60 * 60 * 1000) return null;
    const storedSignature = parts.join("|");
    if (storedSignature && signature && storedSignature !== signature) {
      return null;
    }
    return { finish, finishAt, signature: storedSignature };
  }

  _readHelperOvenSchedule(draftKey, helperId, raw, signature = "") {
    let effectiveRaw = raw;
    const pending = this._ovenScheduleHelperPending.get(draftKey);
    if (pending && pending.helperId === helperId) {
      const normalize = (value) => {
        const text = String(value ?? "").trim();
        return ["unknown", "unavailable"].includes(text.toLowerCase())
          ? ""
          : text;
      };
      const current = normalize(raw);
      const wanted = normalize(pending.value);
      const base = normalize(pending.baseRaw);
      if (current === wanted || current !== base) {
        this._ovenScheduleHelperPending.delete(draftKey);
        effectiveRaw = raw;
      } else {
        effectiveRaw = pending.value;
      }
    }
    const parsed = this._parseOvenScheduleToken(effectiveRaw, signature);
    return parsed ? { finish: parsed.finish, signature: parsed.signature } : null;
  }

  _readStoredOvenSchedule(draftKey, signature = "") {
    const storage = this._ovenScheduleStorage();
    if (!storage) return { available: false, times: null };
    const key = this._ovenScheduleStorageKey(draftKey);
    let raw = null;
    try {
      raw = storage.getItem(key);
    } catch (err) {
      return { available: false, times: null };
    }
    if (!raw) return { available: true, times: null };
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      parsed = null;
    }
    const finish =
      parsed && typeof parsed.finish === "string" ? parsed.finish.trim() : "";
    const savedAt = parsed ? Number(parsed.savedAt) : NaN;
    const finishAt = parsed ? Number(parsed.finishAt) : NaN;
    const storedSignature =
      parsed && typeof parsed.signature === "string" ? parsed.signature : "";
    const expired =
      (Number.isFinite(savedAt) &&
        savedAt > 0 &&
        Date.now() - savedAt > OVEN_SCHEDULE_STORAGE_MAX_AGE_MS) ||
      (Number.isFinite(finishAt) &&
        finishAt > 0 &&
        Date.now() > finishAt + 60 * 60 * 1000);
    const signatureMismatch =
      !!storedSignature && !!signature && storedSignature !== signature;
    if (
      this._parseClockTimeMinutes(finish) === null ||
      expired ||
      signatureMismatch
    ) {
      try {
        storage.removeItem(key);
      } catch (err) {
        /* ignore */
      }
      return { available: true, times: null };
    }
    return { available: true, times: { finish, signature: storedSignature } };
  }

  _writeStoredOvenSchedule(draftKey, times) {
    const storage = this._ovenScheduleStorage();
    if (!storage) return;
    const key = this._ovenScheduleStorageKey(draftKey);
    try {
      if (times && times.finish) {
        storage.setItem(
          key,
          JSON.stringify({
            finish: times.finish,
            finishAt: this._nextFinishTimestamp(times.finish),
            signature:
              typeof times.signature === "string" ? times.signature : "",
            savedAt: Date.now(),
          })
        );
      } else {
        storage.removeItem(key);
      }
    } catch (err) {
      /* ignore quota or privacy-mode storage errors */
    }
  }

  _clearOvenScheduleTimes(draftKey) {
    const hadMemory = this._ovenScheduleTimes.delete(draftKey);
    this._ovenScheduleHelperPending.delete(draftKey);
    const storage = this._ovenScheduleStorage();
    let removedStored = false;
    if (storage) {
      const key = this._ovenScheduleStorageKey(draftKey);
      try {
        if (storage.getItem(key) !== null) {
          storage.removeItem(key);
          removedStored = true;
        }
      } catch (err) {
        /* ignore */
      }
    }
    if (hadMemory || removedStored) {
      this._notifyOvenScheduleChange(this._ovenScheduleStorageKey(draftKey));
    }
  }

  _setOvenScheduleTimes(draftKey, times, helperId = "") {
    const finish =
      times && this._parseClockTimeMinutes(times.finish) !== null
        ? times.finish
        : "";
    const signature =
      times && typeof times.signature === "string" ? times.signature : "";
    const prev = this._ovenScheduleTimes.get(draftKey) || null;
    const next = finish ? { finish, signature } : null;
    if (next) this._ovenScheduleTimes.set(draftKey, next);
    else this._ovenScheduleTimes.delete(draftKey);
    const helper = typeof helperId === "string" ? helperId : "";
    if (!helper) {
      this._writeStoredOvenSchedule(draftKey, next);
    }
    if (helper && this._hass) {
      const token = next ? this._buildOvenScheduleToken(next) : "";
      const helperState = this._hass.states[helper];
      const baseRaw = helperState ? String(helperState.state ?? "") : "";
      this._ovenScheduleHelperPending.set(draftKey, {
        helperId: helper,
        value: token,
        baseRaw,
      });
      this._callHelperValue(helper, token).catch(() => {
        const pending = this._ovenScheduleHelperPending.get(draftKey);
        if (
          pending &&
          pending.helperId === helper &&
          pending.value === token
        ) {
          this._ovenScheduleHelperPending.delete(draftKey);
        }
        this._lastSignature = null;
        this._render();
      });
    }
    const changed =
      !!prev !== !!next ||
      (prev &&
        next &&
        (prev.finish !== next.finish || prev.signature !== next.signature));
    if (changed) {
      this._notifyOvenScheduleChange(this._ovenScheduleStorageKey(draftKey));
    }
  }

  _notifyOvenScheduleChange(key) {
    if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
    const EventCtor =
      window.CustomEvent ||
      (typeof CustomEvent !== "undefined" ? CustomEvent : null);
    if (!EventCtor) return;
    try {
      window.dispatchEvent(
        new EventCtor("oven-card-schedule-change", {
          detail: { key, source: this },
        })
      );
    } catch (err) {
      /* ignore */
    }
  }

  _handleOvenScheduleStorageEvent(event) {
    if (!this._hass || !event) return;
    if (event.type === "storage") {
      if (!event.key || !String(event.key).startsWith(OVEN_SCHEDULE_STORAGE_PREFIX)) {
        return;
      }
    } else if (event.type === "oven-card-schedule-change") {
      if (event.detail && event.detail.source === this) return;
      if (
        event.detail &&
        event.detail.key &&
        !String(event.detail.key).startsWith(OVEN_SCHEDULE_STORAGE_PREFIX)
      ) {
        return;
      }
    } else {
      return;
    }
    this._lastSignature = null;
    this._inOvenScheduleSyncRender = true;
    try {
      this._render();
    } finally {
      this._inOvenScheduleSyncRender = false;
    }
  }

  _openOvenScheduleEditor(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    if (!draftKey) return;
    const signature = button.dataset.scheduleSignature || "";
    const helperId = button.dataset.scheduleHelper || "";
    const existing = this._ovenScheduleUI.get(draftKey);
    if (existing && existing.open) {
      if (!existing.signature) existing.signature = signature;
      if (!existing.helper) existing.helper = helperId;
      this._ovenScheduleUI.set(draftKey, existing);
    } else {
      let saved = null;
      if (helperId) {
        saved = this._ovenScheduleTimes.get(draftKey) || null;
      } else {
        const stored = this._readStoredOvenSchedule(draftKey, signature);
        if (stored.available) {
          saved = stored.times;
          if (saved) this._ovenScheduleTimes.set(draftKey, saved);
          else this._ovenScheduleTimes.delete(draftKey);
        } else {
          saved = this._ovenScheduleTimes.get(draftKey) || null;
        }
      }
      const savedFinish =
        typeof saved === "string" ? saved : (saved && saved.finish) || "";
      const cookMinutes = Number(button.dataset.cookMinutes);
      const duration =
        Number.isFinite(cookMinutes) &&
        cookMinutes > 0 &&
        cookMinutes < INDEFINITE_MINUTES
          ? cookMinutes
          : 0;
      const finish =
        savedFinish || this._defaultScheduleTime(duration);
      this._ovenScheduleUI.set(draftKey, {
        open: true,
        finish,
        error: null,
        signature,
        helper: helperId,
      });
    }
    this._startError = null;
    this._lastSignature = null;
    this._render();
    this._focusEditDialog();
  }

  _readOvenScheduleEditor(editor, normalize = true) {
    if (!editor) return "";
    const hoursEl = editor.querySelector(
      'input.oven-schedule-input[data-field="finish"][data-part="hours"]'
    );
    const minutesEl = editor.querySelector(
      'input.oven-schedule-input[data-field="finish"][data-part="minutes"]'
    );
    const readPart = (el, max) => {
      if (!el) return null;
      const raw = String(el.value ?? "").trim();
      if (raw === "") {
        if (normalize) el.value = "";
        return null;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        if (normalize) el.value = "";
        return null;
      }
      const value = Math.max(0, Math.min(max, Math.round(num)));
      if (normalize) el.value = String(value);
      return value;
    };
    const hours = readPart(hoursEl, 23);
    const minutes = readPart(minutesEl, 59);
    if (hours === null || minutes === null) {
      if (normalize) {
        if (hoursEl) hoursEl.value = "";
        if (minutesEl) minutesEl.value = "";
      }
      return "";
    }
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  _stepOvenScheduleTime(button) {
    if (!button) return;
    const editor =
      typeof button.closest === "function"
        ? button.closest(".oven-schedule-editor")
        : null;
    if (!editor) return;
    const part = button.dataset.part;
    const dir = Number(button.dataset.dir) || 0;
    if (!["hours", "minutes"].includes(part) || !dir) return;
    const hoursEl = editor.querySelector(
      'input.oven-schedule-input[data-field="finish"][data-part="hours"]'
    );
    const minutesEl = editor.querySelector(
      'input.oven-schedule-input[data-field="finish"][data-part="minutes"]'
    );
    let hours = this._parseTimePart(hoursEl, 23);
    let mins = this._parseTimePart(minutesEl, 59);
    if (part === "hours") hours = (hours + dir + 24) % 24;
    else mins = (mins + dir + 60) % 60;
    if (hoursEl) hoursEl.value = String(hours);
    if (minutesEl) minutesEl.value = String(mins);
    const draftKey = editor.dataset.draftKey || "";
    const ui = this._ovenScheduleUI.get(draftKey);
    if (ui) {
      ui.finish = this._readOvenScheduleEditor(editor, false);
      this._ovenScheduleUI.set(draftKey, ui);
    }
  }

  _confirmOvenSchedule(button) {
    if (!button) return;
    const editor =
      typeof button.closest === "function"
        ? button.closest(".oven-schedule-editor")
        : null;
    const draftKey =
      button.dataset.draftKey || (editor && editor.dataset.draftKey) || "";
    if (!draftKey) return;
    const finish = this._readOvenScheduleEditor(editor, true);
    const ui = this._ovenScheduleUI.get(draftKey);
    const signature =
      (ui && typeof ui.signature === "string" && ui.signature) ||
      button.dataset.scheduleSignature ||
      "";
    const helperId =
      (ui && typeof ui.helper === "string" && ui.helper) ||
      (editor && editor.dataset.scheduleHelper) ||
      button.dataset.scheduleHelper ||
      "";
    this._setOvenScheduleTimes(
      draftKey,
      finish ? { finish, signature } : null,
      helperId
    );
    this._ovenScheduleUI.delete(draftKey);
    this._startError = null;
    this._lastSignature = null;
    this._render();
  }

  _cancelOvenSchedule(button) {
    if (!button) return;
    const editor =
      typeof button.closest === "function"
        ? button.closest(".oven-schedule-editor")
        : null;
    const draftKey =
      button.dataset.draftKey || (editor && editor.dataset.draftKey) || "";
    if (draftKey) this._ovenScheduleUI.delete(draftKey);
    this._lastSignature = null;
    this._render();
  }

  _openStopConfirm(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    const entity = button.dataset.entity || "";
    if (!draftKey || !entity) return;
    this._clearStopConfirm(draftKey);
    const entry = {
      entity,
      remaining: Math.ceil(STOP_CONFIRM_TIMEOUT_MS / 1000),
      deadline: 0,
      timeout: null,
      interval: null,
    };
    this._stopConfirmUI.set(draftKey, entry);
    this._startStopConfirmCountdown(draftKey, entry);
    this._startError = null;
    this._lastSignature = null;
    this._render();
  }

  _startStopConfirmCountdown(draftKey, entry) {
    entry.deadline = Date.now() + STOP_CONFIRM_TIMEOUT_MS;
    entry.timeout = setTimeout(() => {
      const current = this._stopConfirmUI.get(draftKey);
      if (!current || current !== entry) return;
      this._clearStopConfirm(draftKey);
      this._lastSignature = null;
      if (this._hass) this._render();
    }, STOP_CONFIRM_TIMEOUT_MS);
    entry.interval = setInterval(() => {
      const current = this._stopConfirmUI.get(draftKey);
      if (!current || current !== entry) return;
      const next = Math.max(
        0,
        Math.ceil((current.deadline - Date.now()) / 1000)
      );
      if (next === current.remaining) return;
      current.remaining = next;
      const text = t(this._hass, "stop_confirm_countdown", { seconds: next });
      this.shadowRoot
        .querySelectorAll(".stop-confirm-countdown")
        .forEach((node) => {
          if (node.dataset.stopCountdown === draftKey) node.textContent = text;
        });
    }, STOP_CONFIRM_COUNTDOWN_INTERVAL_MS);
  }

  _clearStopConfirm(draftKey) {
    const entry = this._stopConfirmUI.get(draftKey);
    if (!entry) return false;
    if (entry.timeout) clearTimeout(entry.timeout);
    if (entry.interval) clearInterval(entry.interval);
    entry.timeout = null;
    entry.interval = null;
    this._stopConfirmUI.delete(draftKey);
    return true;
  }

  _clearAllStopConfirms() {
    for (const key of [...this._stopConfirmUI.keys()]) {
      this._clearStopConfirm(key);
    }
  }

  _confirmStop(button) {
    if (!button) return;
    const draftKey = button.dataset.draftKey || "";
    const entry = this._stopConfirmUI.get(draftKey) || null;
    const entity = (entry && entry.entity) || button.dataset.entity || "";
    this._clearStopConfirm(draftKey);
    this._startError = null;
    this._lastSignature = null;
    this._render();
    if (entity) this._press(entity);
  }

  _cancelStop(button) {
    if (!button) return;
    const draftKey = button.dataset.draftKey || "";
    this._clearStopConfirm(draftKey);
    this._startError = null;
    this._lastSignature = null;
    this._render();
  }

  _openSchedule(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    const cookMinutes = Number(button.dataset.cookMinutes);
    if (!draftKey || !Number.isFinite(cookMinutes) || cookMinutes <= 0) return;
    this._scheduleUI.set(draftKey, {
      open: true,
      time: this._defaultScheduleTime(cookMinutes),
      error: null,
    });
    this._startError = null;
    this._lastSignature = null;
    this._render();
    this._focusEditDialog();
  }

  _readScheduleEditorTime(editor, draftKey) {
    const hoursEl = editor.querySelector(
      'input.schedule-time-input[data-part="hours"]'
    );
    const minutesEl = editor.querySelector(
      'input.schedule-time-input[data-part="minutes"]'
    );
    const hours = this._parseTimePart(hoursEl, 23);
    const mins = this._parseTimePart(minutesEl, 59);
    if (hoursEl) hoursEl.value = String(hours);
    if (minutesEl) minutesEl.value = String(mins);
    const time = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    const ui = this._scheduleUI.get(draftKey);
    if (ui) {
      ui.time = time;
      ui.error = null;
      this._scheduleUI.set(draftKey, ui);
    }
    const errorEl =
      editor.parentElement &&
      editor.parentElement.querySelector(".schedule-error");
    if (errorEl) errorEl.remove();
    return time;
  }

  _stepScheduleTime(button) {
    if (!button) return;
    const editor =
      typeof button.closest === "function"
        ? button.closest(".schedule-editor")
        : null;
    if (!editor) return;
    const draftKey = editor.dataset.draftKey || "";
    const part = button.dataset.part;
    const dir = Number(button.dataset.dir) || 0;
    if (!["hours", "minutes"].includes(part) || !dir) return;
    const hoursEl = editor.querySelector(
      'input.schedule-time-input[data-part="hours"]'
    );
    const minutesEl = editor.querySelector(
      'input.schedule-time-input[data-part="minutes"]'
    );
    let hours = this._parseTimePart(hoursEl, 23);
    let mins = this._parseTimePart(minutesEl, 59);
    if (part === "hours") hours = (hours + dir + 24) % 24;
    else mins = (mins + dir + 60) % 60;
    if (hoursEl) hoursEl.value = String(hours);
    if (minutesEl) minutesEl.value = String(mins);
    const ui = this._scheduleUI.get(draftKey);
    if (ui) {
      ui.time = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
      ui.error = null;
      this._scheduleUI.set(draftKey, ui);
    }
    const errorEl =
      editor.parentElement &&
      editor.parentElement.querySelector(".schedule-error");
    if (errorEl) errorEl.remove();
  }

  async _confirmSchedule(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    const timerId = button.dataset.timer || "";
    const helperTime = button.dataset.helperTime || "";
    if (!draftKey || !timerId) return;
    const ui = this._scheduleUI.get(draftKey);
    if (!ui) return;
    const container =
      typeof button.closest === "function"
        ? button.closest(".edit-dialog, .controls")
        : null;
    const editor = container ? container.querySelector(".schedule-editor") : null;
    const value = editor
      ? this._readScheduleEditorTime(editor, draftKey)
      : String(ui.time || "").trim();
    const setError = (key) => {
      ui.error = key;
      this._scheduleUI.set(draftKey, ui);
      this._lastSignature = null;
      this._render();
    };
    const match = value.match(/^(\d{2}):(\d{2})$/);
    if (!match) {
      setError("schedule_error_time");
      return;
    }
    const hh = Number(match[1]);
    const mm = Number(match[2]);
    if (hh > 23 || mm > 59) {
      setError("schedule_error_time");
      return;
    }
    const cookObj = helperTime && this._hass.states[helperTime];
    const cookMinutes = this._parseNumeric(cookObj ? cookObj.state : null);
    if (
      cookMinutes === null ||
      cookMinutes <= 0 ||
      cookMinutes >= INDEFINITE_MINUTES
    ) {
      setError("schedule_error_too_soon");
      return;
    }
    const now = new Date();
    const finishAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hh,
      mm,
      0,
      0
    );
    if (finishAt.getTime() <= now.getTime()) {
      finishAt.setDate(finishAt.getDate() + 1);
    }
    const startAtMs = finishAt.getTime() - cookMinutes * 60000;
    const delayMs = startAtMs - now.getTime();
    // The finish-time picker only has minute precision: when the default
    // finish time equals now + cook time, the computed start can be less than
    // a minute in the past. Start as soon as possible in that case.
    if (delayMs <= -60000) {
      setError("schedule_error_too_soon");
      return;
    }
    try {
      await this._callService("timer", "start", {
        entity_id: timerId,
        duration: Math.max(1, Math.ceil(delayMs / 1000)),
      });
    } catch (err) {
      setError("schedule_error_failed");
      return;
    }
    this._scheduleUI.delete(draftKey);
    this._lastSignature = null;
    this._render();
  }

  _cancelDraft(button) {
    if (!this._hass || !button) return Promise.resolve();
    const draftKey = button.dataset.draftKey || "";
    const helperMode = button.dataset.helperMode || "";
    const helperTemp = button.dataset.helperTemperature || "";
    const helperTime = button.dataset.helperTime || "";
    this._startError = null;
    if (draftKey) {
      this._scheduleUI.delete(draftKey);
      this._drafts.delete(draftKey);
    }
    this._lastSignature = null;
    this._render();
    if (helperMode && helperTemp && helperTime) {
      return this._writeSharedDraft(
        { mode: helperMode, temperature: helperTemp, time: helperTime },
        "",
        0,
        0
      ).catch(() => {});
    }
    return Promise.resolve();
  }

  _cancelSchedule(button) {
    if (!this._hass || !button) return Promise.resolve();
    const timerActive = button.dataset.timerActive === "true";
    const timerId = button.dataset.timer || "";
    const draftKey = button.dataset.draftKey || "";
    if (!timerActive) {
      // Cancel while the finish-time editor is open: just close it and keep
      // the configured mode, temperature and time draft untouched.
      if (draftKey) this._scheduleUI.delete(draftKey);
      this._startError = null;
      this._lastSignature = null;
      this._render();
      return Promise.resolve();
    }
    const helperMode = button.dataset.helperMode || "";
    const helperTemp = button.dataset.helperTemperature || "";
    const helperTime = button.dataset.helperTime || "";
    if (timerId) {
      this._callService("timer", "cancel", { entity_id: timerId }).catch(() => {});
    }
    if (draftKey) {
      this._scheduleUI.delete(draftKey);
      this._drafts.delete(draftKey);
    }
    if (helperMode && helperTemp && helperTime) {
      return this._writeSharedDraft(
        { mode: helperMode, temperature: helperTemp, time: helperTime },
        "",
        0,
        0
      ).catch(() => {});
    }
    return Promise.resolve();
  }

  _commitTimeTotal(split, entityId, rawTotal, hoursEl, minutesEl) {
    let total = Number(rawTotal);
    if (!Number.isFinite(total) || total < 0) total = 0;
    const stateObj = this._hass && this._hass.states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("cook_time", attrs);
    if (total > 0) {
      total = this._clampAndAlign(total, attrs, "cook_time", step);
      if (total > INDEFINITE_MINUTES) total = INDEFINITE_MINUTES;
      if (total <= 0) total = 0;
    }
    const draft = hoursEl ? hoursEl.dataset.draft === "true" : false;
    // Setting a draft cook time to 0 h 0 min is the same as choosing "Sin
    // tiempo": keep the internal 23:59 no-timer sentinel but show 0 h 0 min.
    const draftTotal = draft && total <= 0 ? INDEFINITE_MINUTES : total;
    const normHours = total > 0 ? String(Math.floor(total / 60)) : draft ? "0" : "";
    const normMins = total > 0 ? String(total % 60) : draft ? "0" : "";
    if (hoursEl) hoursEl.value = normHours;
    if (minutesEl) minutesEl.value = normMins;
    this._startError = null;
    if (draft) {
      const helperEntity = (hoursEl && hoursEl.dataset.helperEntity) || "";
      const draftKey = (hoursEl && hoursEl.dataset.draftKey) || "";
      if (helperEntity) {
        this._callHelperValue(helperEntity, draftTotal).catch(() => {});
        return;
      }
      const localDraft = this._drafts.get(draftKey);
      if (!localDraft || !localDraft.mode) {
        this._lastSignature = null;
        this._render();
        return;
      }
      localDraft.cookTime = draftTotal;
      this._drafts.set(draftKey, localDraft);
      this._lastSignature = null;
      this._render();
      return;
    }
    if (total <= 0) {
      this._lastSignature = null;
      this._render();
      return;
    }
    if (stateObj && this._parseNumeric(stateObj.state) === total) {
      this._lastSignature = null;
      this._render();
      return;
    }
    this._callService("number", "set_value", {
      entity_id: entityId,
      value: total,
    }).catch(() => {});
  }

  _openActiveTempEdit(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    const entityId = button.dataset.entity || "";
    if (!draftKey || !entityId) return;
    this._clearStopConfirm(draftKey);
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    let value = this._parseNumeric(stateObj ? stateObj.state : null);
    if (value === null) value = this._fallbackValue("oven_setpoint", attrs);
    this._editTempUI.set(draftKey, { open: true, value });
    this._startError = null;
    this._lastSignature = null;
    this._render();
    this._focusEditDialog();
  }

  _cancelActiveTempEdit(button) {
    if (!button) return;
    const draftKey = button.dataset.draftKey || "";
    if (draftKey) this._editTempUI.delete(draftKey);
    this._lastSignature = null;
    this._render();
  }

  _stepActiveTempEdit(draftKey, entityId, dir) {
    if (!this._hass || !draftKey || !entityId) return;
    const ui = this._editTempUI.get(draftKey);
    if (!ui || !ui.open) return;
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("oven_setpoint", attrs);
    let current =
      ui.value !== null && ui.value !== undefined ? Number(ui.value) : null;
    if (current === null || !Number.isFinite(current)) {
      current = this._parseNumeric(stateObj ? stateObj.state : null);
    }
    if (current === null || !Number.isFinite(current)) {
      current = this._fallbackValue("oven_setpoint", attrs);
    }
    ui.value = this._clampAndAlign(
      current + Number(dir) * step,
      attrs,
      "oven_setpoint",
      step
    );
    this._editTempUI.set(draftKey, ui);
    this._lastSignature = null;
    this._render();
  }

  _confirmActiveTempEdit(button) {
    if (!this._hass || !button) return Promise.resolve();
    const draftKey = button.dataset.draftKey || "";
    const entityId = button.dataset.entity || "";
    const ui = draftKey ? this._editTempUI.get(draftKey) : null;
    if (draftKey) this._editTempUI.delete(draftKey);
    this._lastSignature = null;
    if (!ui || !entityId) {
      this._render();
      return Promise.resolve();
    }
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("oven_setpoint", attrs);
    let value =
      ui.value !== null && ui.value !== undefined ? Number(ui.value) : null;
    if (value === null || !Number.isFinite(value)) {
      this._render();
      return Promise.resolve();
    }
    value = this._clampAndAlign(value, attrs, "oven_setpoint", step);
    const current = this._parseNumeric(stateObj ? stateObj.state : null);
    this._startError = null;
    this._render();
    if (current !== null && current === value) return Promise.resolve();
    return this._callService("number", "set_value", {
      entity_id: entityId,
      value,
    }).catch(() => {});
  }

  _openActiveTimeEdit(button) {
    if (!this._hass || !button) return;
    const draftKey = button.dataset.draftKey || "";
    const entityId = button.dataset.entity || "";
    if (!draftKey || !entityId) return;
    this._clearStopConfirm(draftKey);
    const stateObj = this._hass.states[entityId] || null;
    const current = this._parseNumeric(stateObj ? stateObj.state : null);
    const finishEntity = button.dataset.finishEntity || "";
    const finishState = finishEntity ? this._hass.states[finishEntity] || null : null;
    const finishRaw = finishState ? finishState.state : null;
    let finishDate = null;
    if (
      finishRaw &&
      !["unknown", "unavailable"].includes(String(finishRaw).toLowerCase())
    ) {
      const parsed = new Date(finishRaw);
      if (!Number.isNaN(parsed.getTime())) finishDate = parsed;
    }
    let value;
    if (finishDate) {
      const remainingMinutes = Math.max(
        0,
        Math.ceil((finishDate.getTime() - Date.now()) / 60000)
      );
      value = Math.min(INDEFINITE_MINUTES, Math.max(5, remainingMinutes));
    } else if (current !== null && current > 0 && current < INDEFINITE_MINUTES) {
      value = current;
    } else {
      value = 5;
    }
    this._editTimeUI.set(draftKey, { open: true, value });
    this._startError = null;
    this._lastSignature = null;
    this._render();
    this._focusEditDialog();
  }

  _cancelActiveTimeEdit(button) {
    if (!button) return;
    const draftKey = button.dataset.draftKey || "";
    if (draftKey) this._editTimeUI.delete(draftKey);
    this._lastSignature = null;
    this._render();
  }

  _stepActiveTimeEdit(draftKey, entityId, part, dir) {
    if (!this._hass || !draftKey || !entityId) return;
    const ui = this._editTimeUI.get(draftKey);
    if (!ui || !ui.open) return;
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("cook_time", attrs);
    let current =
      ui.value !== null && ui.value !== undefined ? Number(ui.value) : 0;
    if (!Number.isFinite(current) || current < 0) current = 0;
    let total = current + (part === "hours" ? Number(dir) * 60 : Number(dir) * step);
    if (total < 0) total = 0;
    total = this._clampAndAlign(total, attrs, "cook_time", step);
    if (total > INDEFINITE_MINUTES) total = INDEFINITE_MINUTES;
    ui.value = total;
    this._editTimeUI.set(draftKey, ui);
    this._lastSignature = null;
    this._render();
  }

  _confirmActiveTimeEdit(button) {
    if (!this._hass || !button) return Promise.resolve();
    const draftKey = button.dataset.draftKey || "";
    const entityId = button.dataset.entity || "";
    const ui = draftKey ? this._editTimeUI.get(draftKey) : null;
    if (draftKey) this._editTimeUI.delete(draftKey);
    this._lastSignature = null;
    if (!ui || !entityId) {
      this._render();
      return Promise.resolve();
    }
    const stateObj = this._hass.states[entityId] || null;
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("cook_time", attrs);
    let value =
      ui.value !== null && ui.value !== undefined ? Number(ui.value) : null;
    if (value === null || !Number.isFinite(value) || value <= 0) {
      this._render();
      return Promise.resolve();
    }
    value = this._clampAndAlign(value, attrs, "cook_time", step);
    if (value > INDEFINITE_MINUTES) value = INDEFINITE_MINUTES;
    if (value <= 0) {
      this._render();
      return Promise.resolve();
    }
    const current = this._parseNumeric(stateObj ? stateObj.state : null);
    this._startError = null;
    this._render();
    if (current !== null && current === value) return Promise.resolve();
    return this._callService("number", "set_value", {
      entity_id: entityId,
      value,
    }).catch(() => {});
  }

  _stepTimePart(button) {
    if (!this._hass || !button) return;
    const entityId = button.dataset.entity || "";
    const part = button.dataset.part;
    const dir = Number(button.dataset.dir) || 0;
    if (!entityId || !["hours", "minutes"].includes(part) || !dir) return;
    if (button.dataset.activeEdit) {
      this._stepActiveTimeEdit(button.dataset.activeEdit, entityId, part, dir);
      return;
    }
    const split = typeof button.closest === "function" ? button.closest(".time-split") : null;
    if (!split) return;
    const hoursEl = split.querySelector('input.time-input[data-time-part="hours"]');
    const minutesEl = split.querySelector('input.time-input[data-time-part="minutes"]');
    if (!hoursEl || !minutesEl) return;
    const current =
      this._parseTimePart(hoursEl, 23) * 60 + this._parseTimePart(minutesEl, 59);
    const stateObj = this._hass.states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep("cook_time", attrs);
    let total = current + (part === "hours" ? dir * 60 : dir * step);
    if (total < 0) total = 0;
    this._commitTimeTotal(split, entityId, total, hoursEl, minutesEl);
  }

  _stepNumber(entityId, key, dir) {
    const stateObj = this._hass && this._hass.states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const step = this._defaultStep(key, attrs);
    const current = this._parseNumeric(stateObj ? stateObj.state : null);
    let next;
    if (current === null) {
      next = this._clampAndAlign(this._fallbackValue(key, attrs), attrs, key, step);
    } else {
      next = this._clampAndAlign(
        current + Number(dir) * step,
        attrs,
        key,
        step
      );
    }
    if (current !== null && next === current) return Promise.resolve();
    return this._callService("number", "set_value", {
      entity_id: entityId,
      value: next,
    }).catch(() => {});
  }

  _clearRepeat() {
    if (this._repeatState) {
      clearTimeout(this._repeatState.timeout);
      clearInterval(this._repeatState.interval);
      this._repeatState = null;
    }
    window.removeEventListener("pointerup", this._repeatEndHandler, true);
    window.removeEventListener("pointercancel", this._repeatEndHandler, true);
  }

  _handleRepeatPointerEnd() {
    this._clearRepeat();
    if (this._repeatPointerActive) {
      clearTimeout(this._repeatClickResetTimer);
      this._repeatClickResetTimer = setTimeout(() => {
        this._repeatPointerActive = false;
        this._repeatClickResetTimer = null;
      }, 0);
    }
  }

  _findRepeatButton(dataset) {
    const fields = [
      "action",
      "entity",
      "key",
      "part",
      "dir",
      "draft",
      "draftKey",
      "helperEntity",
      "activeEdit",
      "helperMode",
      "helperTemperature",
      "helperTime",
    ];
    for (const button of this.shadowRoot.querySelectorAll(".step-btn, .time-step-btn")) {
      if (button.disabled) continue;
      if (fields.every((field) => (button.dataset[field] || "") === (dataset[field] || ""))) {
        return button;
      }
    }
    return null;
  }

  _performRepeatAction(dataset) {
    const button = this._findRepeatButton(dataset);
    if (!button) return false;
    if (dataset.action === "step") {
      if (dataset.activeEdit) {
        this._stepActiveTempEdit(
          dataset.activeEdit,
          dataset.entity,
          dataset.dir
        );
      } else if (dataset.draft === "true") {
        if (dataset.helperEntity) {
          this._stepSharedNumber(
            dataset.draftKey,
            dataset.entity,
            dataset.helperEntity,
            dataset.key,
            dataset.dir
          );
        } else {
          this._stepDraftNumber(
            dataset.draftKey,
            dataset.entity,
            dataset.key,
            dataset.dir
          );
        }
      } else {
        this._stepNumber(dataset.entity, dataset.key, dataset.dir);
      }
      return true;
    }
    if (dataset.action === "step-time") {
      this._stepTimePart(button);
      return true;
    }
    return false;
  }

  _onPointerDown(e) {
    const target = e.target;
    if (!target || typeof target.closest !== "function") return;
    if (typeof e.button === "number" && e.button !== 0) return;
    const button = target.closest(".step-btn, .time-step-btn");
    if (!button || button.disabled || !button.dataset) return;
    const action = button.dataset.action;
    if (action !== "step" && action !== "step-time") return;
    if (typeof e.isPrimary === "boolean" && !e.isPrimary) return;
    this._clearRepeat();
    clearTimeout(this._repeatClickResetTimer);
    this._repeatClickResetTimer = null;
    this._repeatPointerActive = true;
    const dataset = { ...button.dataset };
    const state = { dataset, timeout: null, interval: null };
    this._repeatState = state;
    window.addEventListener("pointerup", this._repeatEndHandler, true);
    window.addEventListener("pointercancel", this._repeatEndHandler, true);
    if (!this._performRepeatAction(dataset)) {
      this._clearRepeat();
      this._repeatPointerActive = false;
      return;
    }
    state.timeout = setTimeout(() => {
      if (this._repeatState !== state) return;
      state.interval = setInterval(() => {
        if (this._repeatState !== state) return;
        if (!this._performRepeatAction(dataset)) {
          clearTimeout(state.timeout);
          clearInterval(state.interval);
          if (this._repeatState === state) this._repeatState = null;
        }
      }, HOLD_REPEAT_INTERVAL_MS);
    }, HOLD_REPEAT_DELAY_MS);
  }

  _onClick(e) {
    const target = e.target;
    if (!target || typeof target.closest !== "function") return;

    const actionEl = target.closest("[data-action]");
    if (actionEl) {
      if (actionEl.disabled) return;
      e.preventDefault();
      e.stopPropagation();
      if (
        this._repeatPointerActive &&
        actionEl.classList &&
        (actionEl.classList.contains("step-btn") ||
          actionEl.classList.contains("time-step-btn"))
      ) {
        return;
      }
      const action = actionEl.dataset.action;
      if (action === "step") {
        if (actionEl.dataset.activeEdit) {
          this._stepActiveTempEdit(
            actionEl.dataset.activeEdit,
            actionEl.dataset.entity,
            actionEl.dataset.dir
          );
        } else if (actionEl.dataset.draft === "true") {
          if (actionEl.dataset.helperEntity) {
            this._stepSharedNumber(
              actionEl.dataset.draftKey,
              actionEl.dataset.entity,
              actionEl.dataset.helperEntity,
              actionEl.dataset.key,
              actionEl.dataset.dir
            );
          } else {
            this._stepDraftNumber(
              actionEl.dataset.draftKey,
              actionEl.dataset.entity,
              actionEl.dataset.key,
              actionEl.dataset.dir
            );
          }
        } else {
          this._stepNumber(
            actionEl.dataset.entity,
            actionEl.dataset.key,
            actionEl.dataset.dir
          );
        }
      } else if (action === "toggle") {
        this._toggle(actionEl.dataset.entity);
      } else if (action === "edit-active-temp") {
        this._openActiveTempEdit(actionEl);
      } else if (action === "confirm-active-temp") {
        this._confirmActiveTempEdit(actionEl);
      } else if (action === "cancel-active-temp") {
        this._cancelActiveTempEdit(actionEl);
      } else if (action === "edit-active-time") {
        this._openActiveTimeEdit(actionEl);
      } else if (action === "confirm-active-time") {
        this._confirmActiveTimeEdit(actionEl);
      } else if (action === "cancel-active-time") {
        this._cancelActiveTimeEdit(actionEl);
      } else if (action === "edit-oven-schedule") {
        this._openOvenScheduleEditor(actionEl);
      } else if (action === "oven-schedule-step") {
        this._stepOvenScheduleTime(actionEl);
      } else if (action === "confirm-oven-schedule") {
        this._confirmOvenSchedule(actionEl);
      } else if (action === "cancel-oven-schedule") {
        this._cancelOvenSchedule(actionEl);
      } else if (action === "schedule-finish") {
        this._openSchedule(actionEl);
      } else if (action === "confirm-schedule") {
        this._confirmSchedule(actionEl);
      } else if (action === "schedule-time-step") {
        this._stepScheduleTime(actionEl);
      } else if (action === "cancel-schedule") {
        this._cancelSchedule(actionEl);
      } else if (action === "cancel-draft") {
        this._cancelDraft(actionEl);
      } else if (action === "step-time") {
        this._stepTimePart(actionEl);
      } else if (action === "toggle-timer") {
        this._toggleTimer(actionEl);
      } else if (action === "start") {
        this._startCook(actionEl.dataset.entity, actionEl.dataset);
      } else if (action === "stop-request") {
        this._openStopConfirm(actionEl);
      } else if (action === "confirm-stop") {
        this._confirmStop(actionEl);
      } else if (action === "cancel-stop") {
        this._cancelStop(actionEl);
      } else if (action === "press") {
        this._press(actionEl.dataset.entity);
      }
      return;
    }

    const infoEl = target.closest("[data-more-info]");
    if (infoEl) {
      const entityId = infoEl.dataset.moreInfo;
      if (entityId && this._hass && this._hass.states && this._hass.states[entityId]) {
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId },
            bubbles: true,
            composed: true,
          })
        );
      }
    }
  }

  _onInput(e) {
    const el = e.target;
    if (
      !el ||
      !el.classList ||
      !el.classList.contains("oven-schedule-input")
    ) {
      return;
    }
    const editor =
      typeof el.closest === "function"
        ? el.closest(".oven-schedule-editor")
        : null;
    if (!editor) return;
    const draftKey = editor.dataset.draftKey || "";
    const ui = this._ovenScheduleUI.get(draftKey);
    if (!ui) return;
    ui.finish = this._readOvenScheduleEditor(editor, false);
    this._ovenScheduleUI.set(draftKey, ui);
  }

  _onChange(e) {
    const el = e.target;
    if (!el || !el.dataset) return;

    if (el.classList && el.classList.contains("oven-schedule-input")) {
      const editor =
        typeof el.closest === "function"
          ? el.closest(".oven-schedule-editor")
          : null;
      if (editor) {
        const draftKey = editor.dataset.draftKey || "";
        const ui = this._ovenScheduleUI.get(draftKey);
        if (ui) {
          ui.finish = this._readOvenScheduleEditor(editor, true);
          this._ovenScheduleUI.set(draftKey, ui);
        }
      }
      return;
    }

    if (el.classList && el.classList.contains("schedule-time-input")) {
      const editor =
        typeof el.closest === "function" ? el.closest(".schedule-editor") : null;
      if (editor) {
        const draftKey = editor.dataset.draftKey || "";
        this._readScheduleEditorTime(editor, draftKey);
      }
      return;
    }

    if (el.classList && el.classList.contains("mode-select")) {
      if (el.disabled) return;
      const entityId = el.dataset.entity;
      const value = el.value;
      if (!entityId || value === "") return;
      if (el.dataset.draft === "true") {
        if (el.dataset.helperMode) {
          this._applySharedModeChange(entityId, el.dataset, value);
          return;
        }
        const draftKey = el.dataset.draftKey;
        this._setDraftMode(draftKey, value);
        this._startError = null;
        this._lastSignature = null;
        this._render();
        if (value !== NONE_OPTION) {
          this._loadModeDefaults(entityId, draftKey, value);
        }
        return;
      }
      if (value === NONE_OPTION) return;
      this._startError = null;
      this._callService("select", "select_option", {
        entity_id: entityId,
        option: value,
      }).catch(() => {});
      return;
    }

    if (el.classList && el.classList.contains("time-input")) {
      const entityId = el.dataset.numberEntity;
      if (!entityId) return;
      const split = typeof el.closest === "function" ? el.closest(".time-split") : null;
      if (!split) return;
      const hoursEl = split.querySelector('input.time-input[data-time-part="hours"]');
      const minutesEl = split.querySelector('input.time-input[data-time-part="minutes"]');
      const hours = this._parseTimePart(hoursEl, 23);
      const mins = this._parseTimePart(minutesEl, 59);
      if (el.dataset.activeEdit) {
        const ui = this._editTimeUI.get(el.dataset.activeEdit);
        if (!ui) return;
        const stateObj = this._hass && this._hass.states[entityId];
        const attrs = (stateObj && stateObj.attributes) || {};
        const step = this._defaultStep("cook_time", attrs);
        let total = hours * 60 + mins;
        if (total > 0) {
          total = this._clampAndAlign(total, attrs, "cook_time", step);
          if (total > INDEFINITE_MINUTES) total = INDEFINITE_MINUTES;
        }
        ui.value = total > 0 ? total : null;
        this._editTimeUI.set(el.dataset.activeEdit, ui);
        this._lastSignature = null;
        this._render();
        return;
      }
      this._commitTimeTotal(split, entityId, hours * 60 + mins, hoursEl, minutesEl);
      return;
    }

    if (el.classList && el.classList.contains("stepper-input")) {
      const entityId = el.dataset.numberEntity;
      const key = el.dataset.key;
      if (!entityId) return;
      this._startError = null;
      if (el.dataset.activeEdit) {
        const ui = this._editTempUI.get(el.dataset.activeEdit);
        if (!ui) return;
        const raw = el.value;
        if (raw === "" || !Number.isFinite(Number(raw))) {
          ui.value = null;
        } else {
          const stateObj = this._hass && this._hass.states[entityId];
          const attrs = (stateObj && stateObj.attributes) || {};
          const step = this._defaultStep(key, attrs);
          ui.value = this._clampAndAlign(Number(raw), attrs, key, step);
        }
        this._editTempUI.set(el.dataset.activeEdit, ui);
        this._lastSignature = null;
        this._render();
        return;
      }
      if (el.dataset.draft === "true") {
        const helperEntity = el.dataset.helperEntity || "";
        if (helperEntity) {
          const raw = el.value;
          let helperValue = 0;
          if (raw !== "" && Number.isFinite(Number(raw))) {
            const stateObj = this._hass && this._hass.states[entityId];
            const attrs = (stateObj && stateObj.attributes) || {};
            const step = this._defaultStep(key, attrs);
            helperValue = this._clampAndAlign(Number(raw), attrs, key, step);
          }
          if (key === "cook_time" && helperValue <= 0) {
            helperValue = INDEFINITE_MINUTES;
          }
          this._callHelperValue(helperEntity, helperValue).catch(() => {});
          return;
        }
        const draftKey = el.dataset.draftKey;
        const draft = this._drafts.get(draftKey);
        const field =
          key === "oven_setpoint"
            ? "setpoint"
            : key === "cook_time"
              ? "cookTime"
              : null;
        if (!draft || !draft.mode || !field) {
          this._lastSignature = null;
          this._render();
          return;
        }
        const raw = el.value;
        if (raw === "" || !Number.isFinite(Number(raw))) {
          draft[field] = null;
        } else {
          const stateObj = this._hass && this._hass.states[entityId];
          const attrs = (stateObj && stateObj.attributes) || {};
          const step = this._defaultStep(key, attrs);
          const aligned = this._clampAndAlign(Number(raw), attrs, key, step);
          draft[field] =
            key === "cook_time" && aligned <= 0
              ? INDEFINITE_MINUTES
              : aligned;
        }
        this._drafts.set(draftKey, draft);
        this._lastSignature = null;
        this._render();
        return;
      }
      const raw = el.value;
      if (raw === "" || !Number.isFinite(Number(raw))) {
        this._lastSignature = null;
        this._render();
        return;
      }
      const stateObj = this._hass && this._hass.states[entityId];
      const attrs = (stateObj && stateObj.attributes) || {};
      const step = this._defaultStep(key, attrs);
      const value = this._clampAndAlign(Number(raw), attrs, key, step);
      if (stateObj && this._parseNumeric(stateObj.state) === value) {
        this._lastSignature = null;
        this._render();
        return;
      }
      this._callService("number", "set_value", {
        entity_id: entityId,
        value,
      }).catch(() => {});
    }
  }

  _onKeydown(e) {
    const target = e.target;
    if (e.key === "Escape") {
      const maps = [
        this._editTempUI,
        this._editTimeUI,
        this._ovenScheduleUI,
        this._scheduleUI,
      ];
      for (const map of maps) {
        if (!map || !map.size) continue;
        const draftKey = map.keys().next().value;
        map.delete(draftKey);
        e.preventDefault();
        this._startError = null;
        this._lastSignature = null;
        this._render();
        return;
      }
    }
    if (
      e.key === "Enter" &&
      target &&
      target.classList &&
      (target.classList.contains("stepper-input") ||
        target.classList.contains("time-input") ||
        target.classList.contains("oven-schedule-input"))
    ) {
      e.preventDefault();
      target.blur();
    }
  }
}

if (!customElements.get("oven-card")) {
  customElements.define("oven-card", OvenCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "oven-card")) {
  window.customCards.push({
    type: "oven-card",
    name: "Oven Card",
    description:
      "Monitor and control LocalThings Samsung ovens (single or dual cavity)",
    preview: true,
  });
}
