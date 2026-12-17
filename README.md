# Oven Card

A custom [Home Assistant](https://www.home-assistant.io/) Lovelace card to monitor and control Samsung ovens integrated through the [LocalThings](https://github.com/mbillow/localthings) integration (formerly SmartThings). It supports single-cavity ovens and dual-cavity ovens with independent upper and lower cavities.

## Features

- **One or two cavities**: automatic detection from LocalThings entities, or explicitly configured in YAML / visual editor.
- **Shared oven section**: door, divider, child lock, water tank, remote control, lamp, fast preheat, natural steam, sound, energy saving, ambient light (and its color) and diagnosis are shown once above the cavities. Door, divider, remote control and the concise "Lock" / "Bloqueo" chip are grouped in the status row; the lock shows a closed green padlock when engaged and an open red padlock when released. Note that LocalThings reports `child_lock` as `off` when the oven is locked and `on` when it is released, and the card maps it accordingly.
- **Per-cavity status**: idle, ready, preheating, cooking, paused, finished and unavailable. Shows alarm code and food probe chips when available.
- **Running at a glance**: an active cavity gets a tinted background, coloured top edge and pulsing status icon.
- **Temperature gauge**: current temperature and progress ring, selected target temperature, progress bar, remaining/operation time and estimated finish time.
- **Cooking controls**: cooking mode, temperature, cook time, Start and Stop. While idle, selections are a local draft that is only sent when Start is pressed; choosing a mode fills in the mode's default temperature and time from LocalThings' modeSpec when available, falling back to "Auto" (LocalThings default) otherwise. Settings stay editable while remote control is off, and if LocalThings rejects Start because Smart Control is off the card shows a clear message.
- **No selection**: "No selection" / "Sin elección" is the default state of every idle cavity in every browser and device: no mode, 0 temperature, 0 cook time and Start disabled. A mode must be chosen explicitly on that device before Start becomes available.
- **Shared multi-device draft (optional)**: with three Home Assistant helpers per cavity (`input_text` for the mode and two `input_number` helpers for temperature and time), idle selections sync across cards, views, mobile apps and browsers. "No selection" clears those helpers for every device. Without helpers, drafts stay local to each card instance as before.
- **Scheduled cook detection**: when LocalThings reports `End` in the cavity state (delayed/scheduled cook waiting to start), the card shows the cavity as "Scheduled"/"Programado", displays the programmed mode, temperature and time from LocalThings, keeps Start disabled and enables Stop. Glance mode also shows scheduled cavities. LocalThings currently does not expose the scheduled finish time, so that value cannot be shown yet.
- **Per-mode default temperature/time (optional)**: `mode_defaults` lets you override the defaults read from LocalThings' modeSpec for specific modes, for example to match the oven display's defaults (Convection 220 °C, Large Grill 200 °C, etc.). Values are set per cavity and can include `temperature`, `time` (minutes), or both.
- **Glance mode (optional)**: a switch in the visual editor (`glance_mode: true` in YAML) keeps the header and shared oven section (door, divider, remote control, lock, lamp, sound, ambient light, etc.) and renders only cavities that are currently running (preheating, cooking or paused) or scheduled (LocalThings `End` state or active timer helper). While no cavity is running, only lamp, sound and ambient light controls remain visible; the rest of the common controls (fast preheat, natural steam, energy saving, diagnosis) appear again as soon as a cavity starts. Useful for overview dashboards that should only show the oven when it is on.
- **Clock**: Home Assistant time is shown in the top-right corner along with the sync-clock button and its last-pressed time.
- **Visual editor**: cavity count, name, entity prefix suggestions from detected LocalThings prefixes, optional extra controls toggle, shared entities, per-cavity entity overrides, multi-device sync helpers and visual cooking-mode default temperature/time fields prefilled from LocalThings.
- **Multi-language UI**: English, Spanish and Catalan, including cooking-mode names (Bake, Convection, Air fry, etc.) translated inside the card. `Upper...` / `Lower...` prefixed tokens use the same concise SmartThings-style label without repeating the cavity (for example `UpperConvection` → "Convección", `UpperTopConvection` → "Máximo calor + Convección", `LowerBottomConvection` / `LowerTopConvection` → "Calor inferior + Convección"). Mode options are sorted in the oven panel's usual order.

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

Entity IDs are resolved as `<domain>.<prefix>_<localized suffix>`. Suffixes for Spanish and English LocalThings translations are supported, including aliases such as `control_inteligente` and `energia`.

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

Shared keys: `door`, `divider`, `remote_control`, `child_lock`, `reservoir_open`, `lamp`, `fast_preheat`, `natural_steam`, `sound`, `energy_saving`, `ambient_light`, `ambient_light_color`, `sync_clock`, `diagnosis_start`.

Per-cavity keys: `machine_state`, `cycle_active`, `oven_state`, `oven_mode`, `oven_setpoint`, `cook_time`, `current_temp`, `progress`, `operation_time`, `finish_time`, `start`, `stop`, `alarm_code`, `probe_temp`, `probe_target`, `probe_setpoint`.

Shared entities are auto-detected from the first cavity prefix that has them (usually the upper/main device). For backward compatibility, shared overrides placed inside a cavity are still honoured until you move them to the top-level `entities` map.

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
    step: 5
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
    step: 5
    unit_of_measurement: min

timer:
  horno_superior_programado:
    name: Horno superior programado
    restore: true
  horno_inferior_programado:
    name: Horno inferior programado
    restore: true
```

Then configure the `draft` block in each cavity:

```yaml
type: custom:oven-card
title: Horno
cavities:
  - name: Horno superior
    prefix: horno_superior
    draft:
      mode: input_text.horno_superior_modo
      temperature: input_number.horno_superior_temperatura
      time: input_number.horno_superior_tiempo
      timer: timer.horno_superior_programado
  - name: Horno inferior
    prefix: horno_inferior
    draft:
      mode: input_text.horno_inferior_modo
      temperature: input_number.horno_inferior_temperatura
      time: input_number.horno_inferior_tiempo
      timer: timer.horno_inferior_programado
```

Notes:

- All three helpers `mode`, `temperature` and `time` are required for a cavity to use the shared draft. The `timer` helper is optional and enables the **Schedule finish** / **Programar fin** button.
- The mode helper stores the LocalThings mode token (for example `UpperConvection`) or an empty string for "No selection".
- Temperature and time helpers use `0` as "Auto / not set" when a mode is selected, and `0` as the cleared value when no mode is selected. That is why their minimum must be `0` (or lower).
- The same helpers can be configured in the visual editor under **Helpers for multi-device sync** / **Ayudantes para sincronización multidispositivo** inside each cavity.
- LocalThings does not yet support delayed oven starts itself. The timer helper keeps the countdown/state in Home Assistant, but a Home Assistant `timer` only emits `timer.finished`; it does not execute actions by itself. A Home Assistant automation (or equivalent backend script/AppDaemon rule) per cavity is therefore required to call `localthings.start_cooking` when the timer finishes. The card does not run in the background, so it cannot start the oven in the middle of the night with no dashboard open.

#### Delayed start automation (required)

Create one automation per cavity (using the automation UI or YAML). The card computes the timer delay as `finish time - cook time - now`; when the timer fires, the automation calls `localthings.start_cooking` with the helpers. Example for the upper cavity:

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

Select the oven device in the `localthings.start_cooking` action in the UI to fill its real `device_id`. If the start fails (for example remote control off), the automation stops before clearing the helpers so the selected values remain visible.

Card scheduling behaviour:

- **Schedule finish** is shown between Start and Stop when a timer helper is configured, and is enabled only with a mode, a defined temperature and a finite positive cook time (not "no timer").
- Clicking **Schedule finish** opens two finish-time fields (hours and minutes) with up/down arrows (1-minute/hour steps) and changes the button to **Confirm**. The default finish time is computed dynamically as `current time + cook time` (wrapping past midnight, so 23:40 + 1 h shows 00:40). Editing the fields does not schedule immediately; pressing **Confirm** disables Start and schedules the timer. The timer duration is computed as `finish time - cook time - now`. If the chosen clock time has already passed today, the next occurrence (tomorrow) is used; if the resulting start time would be in the past by more than a minute, a "not enough time" error is shown.
- While the timer is active the cavity shows **Scheduled** plus **Start** (`finishes_at`) and **Finish** (`finishes_at + cook time`) facts; cooking fields are locked and Start disabled. When the timer reaches zero, the Home Assistant automation is what starts the cook; the card itself does not start it in the background.
- Stop cancels the timer and clears the draft helpers back to **No selection** / 0 / 0. The same Stop button cancels an open finish-time editor before the timer starts.

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `OVEN` / `HORNO` | Card header title. |
| `entities` | object | auto-detected | Top-level overrides for oven-wide (shared) entities. Empty string hides one. |
| `cavities` | list | auto-detected | Up to two cavity definitions with `name`, `prefix`, per-cavity `entities` overrides, an optional `draft` block (`mode`, `temperature`, `time` and optional `timer` helper entity IDs) and optional `mode_defaults` overrides (`temperature` and/or `time` per mode token). |
| `show_extras` | boolean | `true` | Show optional controls such as lamp, sound or energy saving in the shared section. |
| `glance_mode` | boolean | `false` | Glance/overview mode: always show header and shared section, but render only cavities that are running (preheating, cooking or paused) or scheduled (oven `End` state or active timer helper). Can be toggled in the visual editor. |
| `setpoint_step` | number | entity `step` or 5 | Step used by the setpoint stepper. |
| `time_step` | number | 1 | Step used to align cook time values and minute +/- buttons, in minutes. |

## Behaviour notes

- **Remote control**: LocalThings reports a single oven-wide Smart Control (`remote_control`) binary sensor, shown as a concise "Remote control" / "Control remoto" status chip in the shared section. The chip is green when remote control is on and orange when off (off is a normal, non-error state). Mode, temperature and cook time can be edited in the card while remote control is off because the card keeps them as a local draft. Starting a cook requires remote control to be on: pressing Start calls LocalThings and, if the integration rejects it, the card shows a message explaining that remote control must be enabled. Stop stays available while a cavity is active, and lamp, sound and energy saving remain usable with remote control off.
- **Draft selections and Start**: the card does not write idle mode, temperature or cook-time selections into the LocalThings entities. Without shared helpers, they exist only as a per-browser draft until Start is pressed; with shared helpers, they are stored in those Home Assistant helpers and synced across all clients. When a mode is chosen, the card reads the cached LocalThings snapshot (`localthings.read_resource`, read-only) to fill that mode's default temperature and cook time from its modeSpec and stores them in the draft; if that snapshot is unavailable (for example for a non-admin user or an older integration), the fields show "Auto" and LocalThings applies the mode defaults on Start. Start sends the draft atomically through the `localthings.start_cooking` service (`device_id`, `mode`, optional `temperature` and `duration`). If the mode draft is empty, Start is disabled and the start handler refuses to call LocalThings, so stale held choices inside LocalThings cannot start anything. If the LocalThings integration is older and does not provide the `start_cooking` service, the card falls back to writing the entities and pressing the start button.
- **"No selection" and multi-device safety**: with shared helpers, "No selection" empties the mode helper and sets temperature/time helpers to 0, which all cards and devices see immediately; Start is disabled everywhere until a mode is chosen again. Active cooking clears the shared draft helpers so a later idle state starts clean. With local drafts, each idle cavity starts in "No selection" on every client and nothing is shared until Start. Existing held choices left by older versions of the card are ignored by the card while idle and never sent by Start; they can be cleared inside LocalThings by reloading the LocalThings integration or Home Assistant once. Local drafts are not persisted across page reloads; shared helper drafts live in Home Assistant.
- **Scheduled waiting state**: LocalThings reports `End` on the cavity state while a delayed-start cook is programmed and waiting; the machine state may already read active. The card treats `oven_state = End` as scheduled, shows the raw mode/temperature/time from LocalThings and highlights the cavity as "Scheduled"/"Programado". Start is disabled and Stop is enabled to cancel the schedule. When the oven actually starts, the card switches to the normal preheating/cooking status. LocalThings does not expose the start or finish time programmed from the oven panel, so during this waiting phase the **Start** and **Finish** facts show `—` with an explanatory tooltip instead of hiding the rows.
- **Cook time in hours and minutes**: the cook-time control uses two separate numeric fields, hours (`0–23`) and minutes (`0–59`), each with its own minus/plus buttons, converted internally to total minutes for LocalThings and the shared helpers. While idle with a draft, the "Duration" fact reflects the draft's configured time (and also displays hours and minutes when the duration reaches an hour, for example `1 h 25 min`).
- **No-timer toggle**: the cook-time field header has a pill toggle (icon + "Con tiempo"/"Sin tiempo") used to emulate the oven display's "start without setting a time". With no mode selected it is gray and disabled; with a mode selected it is green, and clicking it turns it red with a crossed-out timer, sets the displayed time to 0 and disables the time field. Internally the draft holds the oven's maximum `23:59` (1439 minutes) and Start sends that duration. The "Duration" fact shows **Indefinido/Indefinite**. Clicking again before cooking restores the mode's default time from LocalThings/`mode_defaults` (falling back to 5 minutes) and re-enables the field so another value can be entered. While timed cooking is already running, switching to no-timer is disabled to avoid exceeding the cook time; while running in no-timer mode, switching back to a timed cook is allowed and writes **5 minutes** to the cook-time entity, after which the field is editable to change it.
- **Glance mode**: enabled with `glance_mode: true` or the checkbox in the visual editor. The card header (title, clock and sync button) and the shared section (status chips and controls) are always shown; cavity sections are rendered while preheating, cooking, paused, or scheduled (either LocalThings `End` or an active timer helper). When both cavities are idle, only the header, the status chips and the lamp, sound and ambient light controls remain visible; the other common controls appear again when a cavity becomes active.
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
