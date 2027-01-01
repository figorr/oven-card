# Oven Card

A custom [Home Assistant](https://www.home-assistant.io/) Lovelace card to monitor and control Samsung ovens integrated through the [LocalThings](https://github.com/mbillow/localthings) integration (formerly SmartThings). It supports single-cavity ovens and dual-cavity ovens with independent upper and lower cavities.

| Divider fitted — Superior + Inferior | Divider removed — Principal |
| --- | --- |
| ![Oven Card showing Superior and Inferior cavities with the divider fitted](docs/images/oven-card-dashboard-dual-cavity.png) | ![Oven Card showing the Principal cavity with the divider removed](docs/images/oven-card-dashboard-single-cavity.png) |

## Features

- **One or two cavities**: automatic detection from LocalThings entities, or explicitly configured in YAML / visual editor.
- **Shared oven section**: door, divider, child lock, water tank, remote control, lamp, fast preheat, natural steam, sound, energy saving, ambient light (and its color) and diagnosis are shown once above the cavities. Door, divider, power/display status, remote control and the concise "Lock" / "Bloqueo" chip are grouped in the status row with colour coding: closed door green / open door amber, divider fitted green / divider removed amber, power/display on green / off neutral grey, remote control on green / off amber, and lock engaged green / released red. Power/display follows the entity LocalThings exposes: a read-only `binary_sensor.<prefix>_energia`/`_encendido`/`_power` (current LocalThings fix for `/power/vs/0` 4.05) becomes a colour-coded status chip, while a writable `switch.<prefix>_...` becomes a toggle button in the extras grid alongside lamp, fast preheat and sound. Note that LocalThings reports `child_lock` as `off` when the oven is locked and `on` when it is released, and the card maps it accordingly.
- **Per-cavity status**: idle, ready, preheating, cooking, paused, finished and unavailable. Shows alarm code and food probe chips when available.
- **Running at a glance**: an active cavity gets a tinted background, coloured top edge and pulsing status icon.
- **Temperature gauge**: current temperature and progress ring, selected target temperature, progress bar, remaining/operation time and estimated finish time. While a cook is running, **Restante** / **Remaining** is calculated from LocalThings' `finish_time` timestamp (derived from `remainingTime`) and refreshed by the card clock timer, rather than from `operation_time_minutes` which reports the configured total cook duration; it falls back to that value if `finish_time` is unavailable. Once cooking has started (preheating, cooking or paused), LocalThings' `finish_time` is also shown as **Finaliza a las** / **Finishes at** just below the remaining/duration fact.
- **Cooking controls**: cooking mode, temperature, cook time, Start and Stop. While idle, selections are a local draft that is only sent when Start is pressed; choosing a mode fills in the mode's default temperature and time from LocalThings' modeSpec when available, falling back to "Auto" (LocalThings default) otherwise. Settings stay editable while remote control is off, and if LocalThings rejects Start because Smart Control is off the card shows a clear message. Once a cook has started (preheating, cooking or paused) or is scheduled from the oven panel, the cooking-mode selector is disabled until the cook ends or is cancelled. Temperature and cook-time controls are also locked while cooking; each has an **Edit** / **Editar** pill in its header. Pressing it opens a modal edit dialog over the card with a dimmed, blurred backdrop while the card stays visible behind. Inside the dialog, +/- buttons, arrow buttons or typed values only update a pending value without sending any command; pressing and holding the + or - buttons repeats the step after a short delay (about 0.45 s, then every 0.12 s) and still sends no command until Confirm. The **Edit** pills are right-aligned (the time one after the timed/no-timer status pill), and the dialog has an icon, title, hint, close **X**, neutral inner fields with orange brand accents and rounded rectangular **Confirm** / **Cancel** buttons with a green check icon and a red cross icon, using green/red tinted backgrounds like the card action buttons. Opening the time editor pre-fills the remaining cook time calculated from `finish_time` (minimum 5 minutes when less than 5 remain; falls back to the configured cook time if `finish_time` is unavailable). While a temperature or time edit is open, the **Stop** button is disabled so the cooking cannot be stopped accidentally before confirming or cancelling. When a cavity is preheating, cooking or paused, pressing **Stop** opens an inline confirmation panel with pill **Confirm** / **Cancel** buttons and an 8-second countdown; cancelling or letting the countdown finish closes it without sending any command, so cooking continues, and only the panel's **Confirm** sends the Stop press. The edit **Confirm** sends one `number.set_value` with the final value and locks the field again; **Cancel** discards the pending edits, sends no command and restores the current value. Changing cook time mid-cook writes that final duration to LocalThings (which updates both `operationTime` and `remainingTime`), so the new value becomes the remaining time from that moment, not an addition to the previous remaining time.
- **No selection**: "No selection" / "Sin elección" is the default state of every idle cavity in every browser and device: no mode, 0 temperature, 0 cook time and Start disabled. A mode must be chosen explicitly on that device before Start becomes available.
- **Shared multi-device draft (optional)**: with three Home Assistant helpers per cavity (`input_text` for the mode and two `input_number` helpers for temperature and time), idle selections sync across cards, views, mobile apps and browsers. An optional `input_text` `schedule_finish` helper shares the manual finish time of an oven-panel scheduled cook across devices. "No selection" clears those helpers for every device. Without helpers, drafts stay local to each card instance as before.
- **Scheduled cook detection**: when LocalThings reports `End` in the cavity state (delayed/scheduled cook waiting to start), the card shows the cavity as "Scheduled"/"Programado", displays the programmed mode, temperature and time from LocalThings, keeps Start disabled and enables Stop. Glance mode also shows scheduled cavities. LocalThings currently does not expose the scheduled start/finish times, so the card shows `-` and lets you tap the finish time to enter it manually for display; the start time is inferred from the known cook duration. Manual times are stored in the optional per-cavity `schedule_finish` `input_text` helper so they sync across devices, views and apps; without that helper they are persisted per device in browser `localStorage` so they still survive reloads, reopening the Home Assistant app and switching views on the same device. This does not schedule or control the oven (its own panel timer is in charge).
- **Per-mode default temperature/time (optional)**: `mode_defaults` lets you override the defaults read from LocalThings' modeSpec for specific modes, for example to match the oven display's defaults (Convection 220 °C, Large Grill 200 °C, etc.). Values are set per cavity and can include `temperature`, `time` (minutes), or both.
- **Glance mode (optional)**: a switch in the visual editor (`glance_mode: true` in YAML) keeps the header, the sync-clock section and the shared oven section (door, divider, remote control, lock, lamp, sound, ambient light, etc.) and renders only cavities that are currently running (preheating, cooking or paused) or scheduled (LocalThings `End` state or active timer helper). While no cavity is running, only lamp, sound and ambient light controls remain visible; the rest of the common controls (fast preheat, natural steam, energy saving, diagnosis) appear again as soon as a cavity starts. Useful for overview dashboards that should only show the oven when it is on.
- **Header**: a dark-orange/terracotta rounded-square brand tile with a white stove icon on the left, the card title and a subtitle beside it, and an informative (non-clickable) status pill with coloured dot + label on the top-right, matching the visual line of the Appliance, Pool Schedule and BSV Touch Evo cards. The subtitle summarises the active view: **1 cavidad** / **1 cavity** / **1 cavitat** when the divider is removed (or the 1-cavity editor tab is previewed) and **2 cavidades** / **2 cavities** / **2 cavitats** when the divider is fitted (or the 2-cavities tab is previewed). In single-cavity mode the status pill mirrors Principal's cavity state; with two cavities it shows the highest-priority state using **Cocinando > Precalentando > En pausa > Programado > Finalizado > Listo > Inactivo**, and **No disponible** only when every cavity is unavailable (an unavailable cavity is ignored while the other has a valid state). The same state colours as the cavity pills are used.
- **Clock**: Home Assistant time is shown in its own full-width **sync-clock** section between the header and the shared section, along with a labelled sync-clock button and its last-pressed time once LocalThings has reported one. Pressing the button calls `button.press` on the sync-clock entity. Keeping this section separate lets the shared status chips use the full card width on narrow cards. Hide it with `show_sync_clock: false` or the **Show sync clock section** toggle in the visual editor.
- **Visual editor**: cavity count, name, entity prefix suggestions from detected LocalThings prefixes, optional extra controls toggle, shared entities, per-cavity entity overrides, multi-device sync helpers and visual cooking-mode default temperature/time fields prefilled from LocalThings.
- **Multi-language UI**: English, Spanish and Catalan, including cooking-mode names (Bake, Convection, Air fry, etc.) translated inside the card. `Upper...` / `Lower...` prefixed tokens use the same concise SmartThings-style label without repeating the cavity (for example `UpperConvection` → "Convección", `UpperTopConvection` → "Máximo calor + Convección", `LowerBottomConvection` / `LowerTopConvection` → "Calor inferior + Convección"). Whole-oven (Principal) modes are sorted to match the oven's physical display: Convencional, Grill grande, Grill eco, Grill con ventilador, Convección, Convección eco, Calor superior + Convección, Calor inferior + Convección, Calor inferior, Asado profesional, Vapor natural, Sous Vide al aire, Mantener caliente, Calentamiento de plato, Descongelación, Limpieza pirolítica and Limpieza por vapor.

## Preheating and cooking

The active cavity is highlighted with a tinted background, coloured top edge and pulsing status icon. While preheating or cooking, the mode selector and the temperature/cook-time fields stay locked until their **Edit** pill is pressed; **Remaining** and **Finishes at** are calculated from LocalThings' `finish_time`. Pressing **Stop** while preheating, cooking or paused opens a confirmation modal dialog over the card with **Confirm** / **Cancel** pill buttons and an 8-second countdown; cancelling or letting the countdown expire leaves the cooking untouched.

| Preheating — Principal | Cooking — Principal |
| --- | --- |
| ![Principal cavity preheating with Edit pills and locked fields](docs/images/oven-card-main-preheating.png) | ![Principal cavity cooking with Edit pills and locked fields](docs/images/oven-card-main-cooking.png) |

## Editing while cooking

While a cook is running, press **Edit** on **Temperature** or **Cook time** to open a modal edit dialog over the card; the card stays visible behind a dimmed, blurred backdrop. Changes inside the dialog stay local until **Confirm** sends a single value; **Cancel**, the **X**, a backdrop click or **Escape** closes it without sending any command. Opening the time dialog pre-fills the remaining cook time from `finish_time`, and **Stop** is disabled while the dialog is open.

| Editing temperature | Editing cook time |
| --- | --- |
| ![Editing the target temperature while cooking](docs/images/oven-card-edit-temperatura.png) | ![Editing the cook time while cooking](docs/images/oven-card-edit-cooking-time.png) |

## Scheduling from the oven panel

When the oven panel has a delayed cook waiting (`End` state), the card shows **Scheduled** / **Programado** with the programmed mode, temperature and duration. **Start** and **Finish** initially show `-`; pressing the pencil opens a finish-time modal dialog over the card with rounded rectangular **Confirm** / **Cancel** buttons, and after confirming the start time is inferred from the known cook duration. The optional `schedule_finish` helper described in [Shared multi-device draft](#shared-multi-device-draft-optional) keeps the entered finish time in sync across devices and views.

| Scheduled — finish time pending | Editing the finish time | Confirmed finish time |
| --- | --- | --- |
| ![Scheduled Principal cavity with Start and Finish showing dashes](docs/images/oven-card-main-edit-program-time.jpg) | ![Editing the scheduled finish time in the finish-time modal dialog](docs/images/oven-card-main-edit-program-time-confirmation-window.jpg) | ![Confirmed finish time with inferred start time](docs/images/oven-card-main-edit-program-time-confirmed.jpg) |

## Installation

### HACS (custom repository)

1. Add this repository as a custom repository of type **Dashboard** in HACS.
2. Install **Oven Card**.
3. Add the resource `/hacsfiles/oven-card/oven-card.js` (JavaScript module) if HACS does not add it automatically, then reload Home Assistant.

### Manual

1. Copy `dist/oven-card.js` (and optionally `dist/oven-card-editor.js`) to `config/www/oven-card/`.
2. Add `/local/oven-card/oven-card.js` as a JavaScript module resource and reload Home Assistant.

The editor is bundled inside `oven-card.js`, so no extra resource is required.

## Configuration

The card can be configured from the Home Assistant visual editor or directly in YAML. The visual editor keeps separate **1 cavity** (Principal) and **2 cavities** (Superior + Inferior) tabs, shared entity overrides, sync helpers and per-mode defaults; the code editor shows the same configuration as YAML.

| Visual editor — two cavities | Code editor (YAML) |
| --- | --- |
| ![Visual editor with the two-cavities tab and live card preview](docs/images/oven-card-visual-editor-01.png) | ![Code editor showing the YAML configuration and live card preview](docs/images/oven-card-code-editor-01.png) |

### Minimal configuration (automatic detection)

```yaml
type: custom:oven-card
title: Horno
```

With this configuration the card scans `hass.states` for LocalThings oven entities and creates one section per detected prefix (for example `horno_superior` and `horno_inferior`). Controls whose entities do not exist are hidden.

### Explicit dual-cavity configuration

```yaml
type: custom:oven-card
title: Horno
show_extras: true
cavities:
  - name: Horno superior
    prefix: horno_superior
  - name: Horno inferior
    prefix: horno_inferior
```

Entity IDs are resolved as `<domain>.<prefix>_<localized suffix>`. Suffixes for Spanish and English LocalThings translations are supported, including aliases such as `control_inteligente` and `ahorro_de_energia`.

### Entity overrides

Any entity can be forced or hidden. An empty string hides a detected entity while keeping the rest of automatic detection.

Oven-wide entities are configured at the top level under `entities`; per-cavity entities are configured under each cavity under `cavities[].entities`:

```yaml
type: custom:oven-card
title: Horno
entities:                       # shared by the whole oven
  door: binary_sensor.puerta_horno
  lamp: switch.lampara_horno
  sound: ""                     # hide sound control
cavities:
  - name: Horno superior
    prefix: horno_superior
    entities:
      oven_mode: select.modo_superior
  - name: Horno inferior
    prefix: horno_inferior
    entities:
      oven_setpoint: number.punto_de_ajuste_inferior
```

Shared keys: `door`, `divider`, `power`, `remote_control`, `child_lock`, `reservoir_open`, `lamp`, `fast_preheat`, `natural_steam`, `sound`, `energy_saving`, `ambient_light`, `ambient_light_color`, `sync_clock`, `diagnosis_start`.

Per-cavity keys: `machine_state`, `cycle_active`, `oven_state`, `oven_mode`, `oven_setpoint`, `cook_time`, `current_temp`, `progress`, `operation_time`, `finish_time`, `start`, `stop`, `alarm_code`, `probe_temp`, `probe_target`, `probe_setpoint`.

Shared entities are auto-detected from the first cavity prefix that has them (usually the upper/main device). For backward compatibility, shared overrides placed inside a cavity are still honoured until you move them to the top-level `entities` map.

In the visual editor, open **Advanced shared entities** at the top or **Advanced entities** inside a cavity to override or hide individual entities:

<img src="docs/images/oven-card-visual-editor-cavity-entities.png" alt="Visual editor showing advanced per-cavity entity overrides" width="620">

### Single-cavity mode (divider out)

When the divider is not fitted, LocalThings treats the upper/main prefix (for example `horno_superior`) as the single whole-oven cavity and changes `select.<prefix>_modo_de_coccion` options to the whole-oven modes (`Convection`, `TopHeatPluseConvection`, `Conventional`, `LargeGrill`, `BottomHeatPluseConvection`, etc.). The card supports this mode with three independent cavity slots:

- **Principal** is the whole-oven cavity configured in the **1 cavity** tab. **Superior** and **Inferior** are the two cavities configured in the **2 cavities** tab. Switching between the 1 and 2 cavities tabs in the visual editor preserves the name, draft helpers and mode defaults of all three slots; the selected tab is only for editing.
- On the dashboard the card checks the shared divider entity: **`on` (divider fitted) shows Superior + Inferior**, and **`off` (divider removed) shows Principal only**. If the divider entity is missing or its state is unknown/unavailable, the card falls back to `single_cavity` (or the legacy inference from the number of configured cavities).
- While the card is shown in the **Home Assistant card-editor preview** (`preview` property set by HA), it follows the selected editor tab instead (`single_cavity`): the **1 cavity** tab previews Principal and the **2 cavities** tab previews Superior + Inferior, regardless of the current divider state. Leaving the editor returns the dashboard card to divider-driven rendering.
- Principal uses Superior's physical prefix and advanced entity overrides (for example `horno_superior_*`), because LocalThings keeps that prefix for the main cavity when the divider is out. Principal's own `name`, `draft` helpers and `mode_defaults` live in `main_cavity`; `cavities[0]`/`cavities[1]` remain the Superior and Inferior definitions.
- The default name for Principal is **Main/Principal** instead of Upper. Shared entities such as `divider` are still auto-detected from the sibling lower prefix (`binary_sensor.horno_inferior_divisor`).
- Mode options and translated labels come dynamically from the select entity. The visual editor refreshes when those options change (for example when the divider is inserted/removed) and the mode-defaults table lists only the modes currently offered for that slot. While editing a tab that does not match the current divider state (for example configuring Superior with the divider removed), it uses LocalThings `modeSpec` cavity groups (`Single` for Principal, `Upper` for Superior, `Lower` for Inferior) so all three configurations remain editable. Whole-oven modes are translated in English, Spanish and Catalan.
- For multi-device sync and scheduled starts in single-cavity mode, use separate helpers and timer (for example `input_text.horno_completo_modo`, `input_number.horno_completo_temperatura`, `input_number.horno_completo_tiempo`, `timer.horno_completo_programado` and, for the manual finish time of oven-panel schedules, `input_text.horno_completo_fin_programado`) in `main_cavity.draft`. Add a matching `timer.finished` automation for `timer.horno_completo_programado` so its helper set and schedule stay independent from the upper/lower helpers used when the divider is fitted.

```yaml
type: custom:oven-card
title: Horno
single_cavity: true
main_cavity:
  name: Principal
  draft:
    mode: input_text.horno_completo_modo
    temperature: input_number.horno_completo_temperatura
    time: input_number.horno_completo_tiempo
    timer: timer.horno_completo_programado
    schedule_finish: input_text.horno_completo_fin_programado
  mode_defaults:
    Convection:
      temperature: 180
cavities:
  - name: Superior
    prefix: horno_superior
  - name: Inferior
    prefix: horno_inferior
```

The **1 cavity** tab edits Principal (which inherits Superior's physical prefix) and previews it even when the divider is fitted:

<img src="docs/images/oven-card-visual-editor-1-cavity.png" alt="Visual editor with the one-cavity tab showing Principal and the live preview" width="620">

The visual editor can leave either the **1 cavity** or **2 cavities** tab selected; the editor preview shows that tab's cavities regardless of the divider, and the dashboard card switches between Principal and Superior/Inferior using the divider entity. `single_cavity` is kept as the editor tab state, as the preview selection, and as the fallback when the divider state is not available. Legacy single-cavity configurations with one entry in `cavities` and its `name`/`draft`/`mode_defaults` on that entry still work; the visual editor migrates them into `main_cavity` when edited. See [Shared multi-device draft](#shared-multi-device-draft-optional) below for the full three-slot helper configuration (Principal, Superior and Inferior) and the three delayed-start automations.

### Per-mode default temperature/time (optional)

By default, choosing a mode fills temperature and time from LocalThings' `modeSpec`. If the oven display uses different defaults, override them per cavity with `mode_defaults`:

```yaml
cavities:
  - name: Horno superior
    prefix: horno_superior
    mode_defaults:
      UpperConvection:
        temperature: 220
      UpperLargeGrill:
        temperature: 200
      UpperTopConvection:
        temperature: 180
      UpperAirFry:
        temperature: 180
  - name: Horno inferior
    prefix: horno_inferior
    mode_defaults:
      LowerConvection:
        temperature: 160
      LowerBottomConvection:
        temperature: 200
      LowerBottom:
        temperature: 150
```

Each entry can set `temperature`, `time` (in minutes), or both. The mode key is the raw LocalThings mode token stored in the select entity. Custom overrides are used even when the LocalThings `modeSpec` snapshot is unavailable. In the visual editor, open **Cooking mode defaults** / **Valores por defecto modos de cocción** inside each cavity to see each translated mode with numeric temperature and time fields prefilled from LocalThings' `modeSpec` defaults and limited by the entity min/max/step. Modes that do not support temperature/time configuration, such as `Autocook`, are not listed.

<img src="docs/images/oven-card-visual-editor-default-mode-values.png" alt="Visual editor showing per-mode default temperature and time fields" width="620">

### Shared multi-device draft (optional)

By default, idle selections are a local draft of each card instance. To share them across cards, views, mobile devices and browsers, create Home Assistant helpers and point each cavity at them.

Helpers must be created once in Home Assistant (for example in `configuration.yaml`, then reload helpers):

```yaml
input_text:
  horno_superior_modo:
    name: Horno superior modo
    max: 64
  horno_inferior_modo:
    name: Horno inferior modo
    max: 64
  horno_completo_modo:
    name: Horno completo modo
    max: 64
  horno_superior_fin_programado:
    name: Horno superior fin programado
    max: 100
  horno_inferior_fin_programado:
    name: Horno inferior fin programado
    max: 100
  horno_completo_fin_programado:
    name: Horno completo fin programado
    max: 100

input_number:
  horno_superior_temperatura:
    name: Horno superior temperatura
    min: 0
    max: 300
    step: 5
    unit_of_measurement: "°C"
  horno_superior_tiempo:
    name: Horno superior tiempo
    min: 0
    max: 1439
    step: 1
    unit_of_measurement: min
  horno_inferior_temperatura:
    name: Horno inferior temperatura
    min: 0
    max: 300
    step: 5
    unit_of_measurement: "°C"
  horno_inferior_tiempo:
    name: Horno inferior tiempo
    min: 0
    max: 1439
    step: 1
    unit_of_measurement: min
  horno_completo_temperatura:
    name: Horno completo temperatura
    min: 0
    max: 300
    step: 5
    unit_of_measurement: "°C"
  horno_completo_tiempo:
    name: Horno completo tiempo
    min: 0
    max: 1439
    step: 1
    unit_of_measurement: min

timer:
  horno_superior_programado:
    name: Horno superior programado
    restore: true
  horno_inferior_programado:
    name: Horno inferior programado
    restore: true
  horno_completo_programado:
    name: Horno completo programado
    restore: true
```

Then configure the `draft` block for all three slots: `main_cavity` for **Principal** (whole oven / divider out), and each entry of `cavities` for **Superior** and **Inferior** (divider fitted):

```yaml
type: custom:oven-card
title: Horno
main_cavity:
  name: Principal
  draft:
    mode: input_text.horno_completo_modo
    temperature: input_number.horno_completo_temperatura
    time: input_number.horno_completo_tiempo
    timer: timer.horno_completo_programado
    schedule_finish: input_text.horno_completo_fin_programado
cavities:
  - name: Horno superior
    prefix: horno_superior
    draft:
      mode: input_text.horno_superior_modo
      temperature: input_number.horno_superior_temperatura
      time: input_number.horno_superior_tiempo
      timer: timer.horno_superior_programado
      schedule_finish: input_text.horno_superior_fin_programado
  - name: Horno inferior
    prefix: horno_inferior
    draft:
      mode: input_text.horno_inferior_modo
      temperature: input_number.horno_inferior_temperatura
      time: input_number.horno_inferior_tiempo
      timer: timer.horno_inferior_programado
      schedule_finish: input_text.horno_inferior_fin_programado
```

Notes:

- All three helpers `mode`, `temperature` and `time` are required for a cavity to use the shared draft. The `timer` helper is optional and enables the **Schedule finish** / **Programar fin** button. The optional `schedule_finish` `input_text` helper (for example `input_text.horno_superior_fin_programado`, max 100) shares the manual finish time of a cook scheduled from the oven panel across cards, views and devices; it works independently even if the other helpers are empty. The card writes a compact token containing the finish date/time and schedule signature into the helper and displays only `HH:MM`; the helper is cleared automatically when the oven leaves the scheduled `End` state.
- The mode helper stores the LocalThings mode token (for example `UpperConvection`) or an empty string for "No selection".
- Temperature and time helpers use `0` as "Auto / not set" when a mode is selected, and `0` as the cleared value when no mode is selected. That is why their minimum must be `0` (or lower).
- The time helpers use `step: 1` because the oven's cook time is adjusted minute by minute. Temperature helpers can keep a larger step such as `step: 5`.
- The same helpers can be configured in the visual editor under **Helpers for multi-device sync** / **Ayudantes para sincronización multidispositivo**: in the **1 cavity** tab for **Principal** (`main_cavity.draft`) and in the **2 cavities** tab for **Superior** and **Inferior** (`cavities[0].draft` / `cavities[1].draft`). Keep the three helper sets independent so each view has its own draft and scheduled start.
- LocalThings does not yet support delayed oven starts itself. The timer helper keeps the countdown/state in Home Assistant, but a Home Assistant `timer` only emits `timer.finished`; it does not execute actions by itself. A Home Assistant automation (or equivalent backend script/AppDaemon rule) per timer/helper set is therefore required to call `localthings.start_cooking` when the timer finishes: one for **Superior**, one for **Inferior** and one for **horno completo / Principal**. The card does not run in the background, so it cannot start the oven in the middle of the night with no dashboard open.

The same helpers are configured in the visual editor under **Helpers for multi-device sync** / **Ayudantes para sincronización multidispositivo** (the screenshot predates the new scheduled finish picker, which appears below the timer helper):

<img src="docs/images/oven-card-visual-editor-helpers.png" alt="Visual editor showing the mode, temperature, time and timer helper pickers" width="620">

#### Delayed start automation (required)

Create one automation per timer/helper set (three in total for a dual-cavity oven with whole-oven mode). The card computes the timer delay as `finish time - cook time - now`; when the timer fires, the matching automation calls `localthings.start_cooking` with that set of helpers and then clears them. Example for the upper cavity:

```yaml
alias: Horno - iniciar cocción programada superior
triggers:
  - trigger: event
    event_type: timer.finished
    event_data:
      entity_id: timer.horno_superior_programado
actions:
  - action: localthings.start_cooking
    data:
      device_id: TU_DEVICE_ID_DEL_HORNO_SUPERIOR
      mode: "{{ states('input_text.horno_superior_modo') }}"
      temperature: "{{ states('input_number.horno_superior_temperatura') | float }}"
      duration: "{{ (states('input_number.horno_superior_tiempo') | int) * 60 }}"
  - action: input_text.set_value
    target:
      entity_id: input_text.horno_superior_modo
    data:
      value: ""
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_superior_temperatura
    data:
      value: 0
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_superior_tiempo
    data:
      value: 0
```

Example for the lower cavity (use its own `device_id` if LocalThings exposes the lower cavity as a separate device):

```yaml
alias: Horno - iniciar cocción programada inferior
triggers:
  - trigger: event
    event_type: timer.finished
    event_data:
      entity_id: timer.horno_inferior_programado
actions:
  - action: localthings.start_cooking
    data:
      device_id: TU_DEVICE_ID_DEL_HORNO_INFERIOR
      mode: "{{ states('input_text.horno_inferior_modo') }}"
      temperature: "{{ states('input_number.horno_inferior_temperatura') | float }}"
      duration: "{{ (states('input_number.horno_inferior_tiempo') | int) * 60 }}"
  - action: input_text.set_value
    target:
      entity_id: input_text.horno_inferior_modo
    data:
      value: ""
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_inferior_temperatura
    data:
      value: 0
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_inferior_tiempo
    data:
      value: 0
```

Example for the whole oven / **Principal** cavity. This automation usually uses the **same `device_id` as the upper cavity** (when the divider is removed LocalThings exposes the whole-oven modes on the main/upper device), but it must use the `horno_completo_*` helpers and `timer.horno_completo_programado`:

```yaml
alias: Horno - iniciar cocción programada completo
triggers:
  - trigger: event
    event_type: timer.finished
    event_data:
      entity_id: timer.horno_completo_programado
actions:
  - action: localthings.start_cooking
    data:
      device_id: TU_DEVICE_ID_DEL_HORNO_SUPERIOR
      mode: "{{ states('input_text.horno_completo_modo') }}"
      temperature: "{{ states('input_number.horno_completo_temperatura') | float }}"
      duration: "{{ (states('input_number.horno_completo_tiempo') | int) * 60 }}"
  - action: input_text.set_value
    target:
      entity_id: input_text.horno_completo_modo
    data:
      value: ""
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_completo_temperatura
    data:
      value: 0
  - action: input_number.set_value
    target:
      entity_id: input_number.horno_completo_tiempo
    data:
      value: 0
```

Select the oven device in each `localthings.start_cooking` action in the UI to fill its real `device_id`. The upper and lower cavities may use different `device_id` values; the whole-oven/Principal automation typically shares the upper/main one. What must differ between the three automations is the trigger timer and the helper entity IDs. If the start fails (for example remote control off), the automation stops before clearing the helpers so the selected values remain visible.

Card scheduling behaviour:

- **Schedule finish** is shown between Start and Stop when a timer helper is configured, and is enabled only with a mode, a defined temperature and a finite positive cook time (not "no timer").
- Clicking **Schedule finish** opens a modal dialog over the card with a dimmed, blurred backdrop while the draft stays visible behind. The dialog has an icon, title, hint, close **X**, two finish-time fields (hours and minutes) with up/down arrows (1-minute/hour steps) and rounded rectangular **Confirm** / **Cancel** buttons (green check / red cross, green/red tinted like the action buttons). The default finish time is computed dynamically as `current time + cook time` (wrapping past midnight, so 23:40 + 1 h shows 00:40). Editing the fields does not schedule immediately; **X**, a backdrop click, **Escape** or **Cancel** closes the dialog without changing the configured draft. Pressing **Confirm** schedules the timer and closes the dialog. The timer duration is computed as `finish time - cook time - now`. If the chosen clock time has already passed today, the next occurrence (tomorrow) is used; if the resulting start time would be in the past by more than a minute, a "not enough time" error is shown inside the dialog.
- While the timer is active the cavity shows **Scheduled** plus **Start** (`finishes_at`) and **Finish** (`finishes_at + cook time`) facts; cooking fields are locked and Start disabled. When the timer reaches zero, the Home Assistant automation is what starts the cook; the card itself does not start it in the background.
- While a cook is scheduled but not yet started, the action button is labelled **Cancel** / **Cancelar** instead of **Stop** / **Detener**: with an active card timer it cancels the timer and clears the draft helpers back to **No selection** / 0 / 0; with an oven-panel scheduled cook (`End`) it sends Stop/Cancel to the oven. Only a cooking that has already started shows **Stop** / **Detener**. Closing the schedule dialog before the timer starts keeps the previously configured mode, temperature and time so Start remains available without resetting the draft.
- While idle with a cooking mode selected (before Start), the disabled Stop button is replaced by an enabled **Cancel** / **Cancelar** button. Pressing it clears the selected mode, temperature and time exactly like choosing **No selection** in the mode dropdown (including shared draft helpers when configured), returning Start to disabled and the button to Stop. When there is no draft selection, Stop is shown disabled as before.

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `OVEN` / `HORNO` | Card header title. |
| `entities` | object | auto-detected | Top-level overrides for oven-wide (shared) entities. Empty string hides one. |
| `single_cavity` | boolean | inferred | Editor tab state and fallback view when the shared divider entity is missing or unknown: `true` prefers one Principal cavity using Superior's prefix/entities; `false` prefers Superior and Inferior. When the divider state is `on`/`off`, it determines the view instead. Inferred as `true` for legacy single-entry `cavities` configs and single detected ovens. |
| `main_cavity` | object | `{}` | Principal cavity's own `name`, `draft` helpers and `mode_defaults` while in single-cavity mode. Principal inherits prefix and per-cavity `entities` from `cavities[0]` (Superior), so it stays independent from Superior's helpers/name/defaults. |
| `cavities` | list | auto-detected | Superior and Inferior cavity definitions with `name`, `prefix`, per-cavity `entities` overrides, an optional `draft` block (`mode`, `temperature`, `time` and optional `timer` and `schedule_finish` helper entity IDs) and optional `mode_defaults` overrides (`temperature` and/or `time` per mode token). In single-cavity mode `cavities[0]` still supplies Principal's physical prefix/entities, while its own name/draft/defaults come from `main_cavity`. |
| `show_extras` | boolean | `true` | Show optional controls such as lamp, sound or energy saving in the shared section. |
| `show_sync_clock` | boolean | `true` | Show the full-width sync-clock section (Home Assistant time and sync button). Set to `false` or use the visual editor toggle to hide it when a view does not need clock resynchronisation. |
| `glance_mode` | boolean | `false` | Glance/overview mode: always show the header, sync-clock section and shared section, but render only cavities that are running (preheating, cooking or paused) or scheduled (oven `End` state or active timer helper). Can be toggled in the visual editor. |
| `setpoint_step` | number | entity `step` or 5 | Step used by the setpoint stepper. |
| `time_step` | number | 1 | Step used to align cook time values and minute +/- buttons, in minutes. |

## Behaviour notes

- **Remote control**: LocalThings reports a single oven-wide Smart Control (`remote_control`) binary sensor, shown as a concise "Remote control" / "Control remoto" status chip in the shared section. The chip is green when remote control is on and orange when off (off is a normal, non-error state). Mode, temperature and cook time can be edited in the card while remote control is off because the card keeps them as a local draft. Starting a cook requires remote control to be on: pressing Start calls LocalThings and, if the integration rejects it, the card shows a message explaining that remote control must be enabled. Stop stays available while a cavity is active, and lamp, sound and energy saving remain usable with remote control off.
- **Stop confirmation**: pressing **Stop** while a cavity is preheating, cooking or paused does not send the Stop command immediately. A modal confirmation dialog opens over the card using the same dialog pattern as the edit dialogs (dimmed, blurred backdrop, close **X**), with **Confirm** / **Cancel** pill buttons (green check / red cross) and an 8-second auto-close countdown; **Cancel**, the **X**, a backdrop click, **Escape**, opening a temperature/cook-time edit, or letting the countdown expire closes the dialog without calling any service, so cooking continues unchanged. Only **Confirm** sends `button.press` on the Stop entity. Oven-panel scheduled **Cancel**, timer cancellation and idle draft **Cancel** remain direct actions.
- **Draft selections and Start**: the card does not write idle mode, temperature or cook-time selections into the LocalThings entities. Without shared helpers, they exist only as a per-browser draft until Start is pressed; with shared helpers, they are stored in those Home Assistant helpers and synced across all clients. When a mode is chosen, the card reads the cached LocalThings snapshot (`localthings.read_resource`, read-only) to fill that mode's default temperature and cook time from its modeSpec and stores them in the draft; if that snapshot is unavailable (for example for a non-admin user or an older integration), the fields show "Auto" and LocalThings applies the mode defaults on Start. Start sends the draft atomically through the `localthings.start_cooking` service (`device_id`, `mode`, optional `temperature` and `duration`). If the mode draft is empty, Start is disabled and the start handler refuses to call LocalThings, so stale held choices inside LocalThings cannot start anything. If the LocalThings integration is older and does not provide the `start_cooking` service, the card falls back to writing the entities and pressing the start button.
- **Cleaning and non-startable modes**: mode capabilities come from LocalThings modeSpec. When a mode declares a `control` other than `Start&Setting` (common for pyrolytic/steam cleaning), the card hides the temperature control when unsupported, shows the default time when supported, disables Start/Schedule and displays a hint to start it from the oven panel; it does not call `start_cooking` for that mode. If a newer oven declares a time-only cleaning mode as `Start&Setting`, the card hides temperature and sends only `mode` plus `duration` (no temperature). LocalThings also validates every `start_cooking` request against modeSpec before any write, so unsupported cleaning modes cannot reach or block the appliance.
- **"No selection" and multi-device safety**: with shared helpers, "No selection" empties the mode helper and sets temperature/time helpers to 0, which all cards and devices see immediately; Start is disabled everywhere until a mode is chosen again. Active cooking clears the shared draft helpers so a later idle state starts clean. With local drafts, each idle cavity starts in "No selection" on every client and nothing is shared until Start. Existing held choices left by older versions of the card are ignored by the card while idle and never sent by Start; they can be cleared inside LocalThings by reloading the LocalThings integration or Home Assistant once. Local drafts are not persisted across page reloads; shared helper drafts live in Home Assistant.
- **Scheduled waiting state**: LocalThings reports `End` on the cavity state while a delayed-start cook is programmed and waiting; the machine state may already read active. The card treats `oven_state = End` as scheduled, shows the raw mode/temperature/time from LocalThings and highlights the cavity as "Scheduled"/"Programado". Start is disabled and Stop is enabled to cancel the schedule. When the oven actually starts, the card switches to the normal preheating/cooking status. LocalThings does not expose the start or finish time programmed from the oven panel, so during this waiting phase **Start** and **Finish** show `-` as two aligned rows, with a single pencil button placed just after the Start/Finish labels and before their values so the times stay right-aligned with the other facts (temperature, progress, duration). Tapping the pencil opens a modal dialog over the card with hour/minute fields and up/down arrows for the finish time (prefilled from the current time + known cook duration, or from a previously saved manual value); its **X**, backdrop click or **Escape** cancels the dialog without changing saved values. Its **Confirm** / **Cancel** buttons use the same rounded rectangular shape with green check / red cross icons and green/red tinted backgrounds as the other modal editors, inside a neutral dialog panel with orange brand accents. **Confirm** stores the finish time and the card calculates and displays **Start** as `finish - cook duration` (wrapping at midnight if needed); **Cancel** closes the editor without changing saved values. These times are visual annotations only: the card does not start a timer or call any service, because the physical oven's own timer handles the delayed start. Manual times are stored per cavity in the optional `schedule_finish` `input_text` helper from **Helpers for multi-device sync** (recommended: the finish time syncs live across cards, views and devices through Home Assistant) or, if that helper is not configured, in the browser's `localStorage` (per device) so they still survive reloads and reopening the app on the same device. In both cases values are cleared automatically when the oven leaves the waiting `End` state, and stale entries are discarded when the scheduled mode/temperature/time no longer matches or the finish time has passed. With the helper, the card writes a compact token such as `2026-12-24T18:45|UpperConvection|220|20` (finish date/time plus schedule signature) while the card still only asks you for `HH:MM`.
- **LocalThings stop and stale duration**: LocalThings' Stop button writes `state: Ready` to `/operational/state/vs/0` but does not clear `operationTime`/`remainingTime`, so `cook_time`/`operation_time` can keep the previous duration after cancelling from the card (physical cancel does clear them). While a cavity is idle with **No selection**, the card ignores that stale `operation_time` and shows **Duration 0 min**. Clearing `operationTime` on stop would need a LocalThings-side fix.
- **Energy saving and power/display entities**: Spanish LocalThings names the 120-hour energy-saving option **Ahorro de energía** (`switch.<prefix>_ahorro_de_energia`). The legacy `<domain>.<prefix>_energia` entity ID belongs to the old Spanish **Energía** power entity; current Spanish LocalThings names it **Encendido** (`<domain>.<prefix>_encendido`) and English uses `<domain>.<prefix>_power`. LocalThings now exposes power as a read-only `binary_sensor` when the OCF resource has no writable interface, or as a `switch` when writable; the card resolves both domains (preferring `binary_sensor` when both exist). A `binary_sensor` is shown as the read-only `power` status chip; a writable `switch` is shown as an extra toggle button with `switch.turn_on`/`switch.turn_off`, never as an energy-saving toggle. If the oven firmware does not expose an `EnergySaving` option, the card does not show an energy-saving tile.
- **Cancelling scheduled cooks**: when a timer is active (scheduled from the card), **Cancelar** cancels the Home Assistant timer and clears the draft helpers without using the oven Stop button. When the schedule is waiting from the oven panel (`End`), there is no separate card timer to cancel, so **Cancelar** still uses LocalThings' Stop button because it is the only remote way to tell the oven to cancel its internal schedule; the label stays **Cancelar** rather than **Detener**.
- **Cook time in hours and minutes**: the cook-time control uses two separate numeric fields, hours (`0–23`) and minutes (`0–59`), each with its own minus/plus buttons, converted internally to total minutes for LocalThings and the shared helpers. While idle with a draft, the "Duration" fact reflects the draft's configured time (and also displays hours and minutes when the duration reaches an hour, for example `1 h 25 min`).
- **No-timer toggle and status pill**: the cook-time field header has a pill (icon + **Con tiempo** / **Sin tiempo**) that works as a toggle while idle and as an informational status indicator once cooking or scheduling is active. Its state is:
  - **Con tiempo (green)**: the Tiempo field shows a positive cook time greater than 0 (and below the `23:59` no-timer sentinel). While idle with a mode selected it can be clicked to switch to no-timer; during an active timed cook or scheduled state it is locked (switching to no-timer mid-cook is disabled to avoid exceeding the cook time) and stays fully opaque and colour-coded like a status chip, never faded like a disabled button.
  - **Sin tiempo (red)**: no timer is active. This covers both the card's no-timer draft (internally the oven's `23:59` / 1439-minute maximum, sent as `duration`) and LocalThings reporting `0` in `cook_time`/`operation_time` while preheating, cooking, paused or scheduled (`End`), which is how a no-timer cook started physically from the oven panel appears. Idle and active no-timer pills can be toggled back to a timed cook; for active cooking this writes **5 minutes** to the cook-time entity and re-enables the field. Scheduled no-time states stay locked and informative. When no timer is configured the **Duration** fact shows **Indefinido/Indefinite**.
  - **Sin tiempo (neutral grey)**: the cook time is 0 and nothing will cook or start, because no cooking mode is selected in the idle draft or there is no active/scheduled cook.
  Clicking an idle timed pill turns it red with a crossed-out timer, sets the displayed time to 0 and disables the time field; clicking it again before cooking restores the mode's default time from LocalThings/`mode_defaults` (falling back to 5 minutes). Setting the draft time fields to **0 h 0 min** has the same effect as clicking the pill: the card keeps the internal `23:59` sentinel, displays 0 h 0 min, shows **Sin tiempo** in red and **Duración: Indefinido** instead of "Auto", and sends that maximum duration when Start is pressed. The same applies to shared draft time helpers (`1439`). The pill is also temporarily locked while a temperature/time editor or the finish-time editor is open.
- **Glance mode**: enabled with `glance_mode: true` or the checkbox in the visual editor. The card header, the sync-clock section (time and sync button) and the shared section (status chips and controls) are always shown; cavity sections are rendered while preheating, cooking, paused, or scheduled (either LocalThings `End` or an active timer helper). When both cavities are idle, only the header, the status chips and the lamp, sound and ambient light controls remain visible; the other common controls appear again when a cavity becomes active.
- **Clock**: LocalThings syncs the oven clock through a write-only resource, so there is no readable oven clock entity. The card therefore shows Home Assistant's current time in the top-right corner, next to the sync button, and shows the button's last-pressed time once LocalThings has reported one. Pressing the button calls `button.press` on the sync-clock entity.
- **Service calls**: the card uses `localthings.start_cooking` for idle starts, standard `button.press` for Stop and active-cavity controls, `select.select_option` / `number.set_value` for edits while running, and `switch.turn_on` / `switch.turn_off` / `button.press` for the shared controls.

## Development

```bash
npm install
npm run lint
npm test
npm run build
```

`npm run build` outputs `dist/oven-card.js` and `dist/oven-card-editor.js` using Rollup.

### Releases

Releases are automated with [semantic-release](https://semantic-release.gitbook.io/) on every push to `master`:

- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages:
  - `fix: ...` publishes a patch release.
  - `feat: ...` publishes a minor release.
  - `feat!: ...` or a `BREAKING CHANGE:` footer publishes a major release.
- The **Build & Release** GitHub Actions workflow runs ESLint, tests, builds the card, creates the HACS zip and lets semantic-release update the version, changelog, tag and GitHub release.
- Each GitHub release includes `oven-card.js`, `oven-card-editor.js` and `oven-card.zip` as downloadable assets.
- The version is updated in `package.json`, `package-lock.json` and `hacs.json`; `CHANGELOG.md` is generated automatically.

## License

Apache-2.0
