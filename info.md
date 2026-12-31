# Oven Card

Oven Card is a custom card for Home Assistant that provides a clear, visual interface to monitor and control Samsung ovens integrated through the [LocalThings](https://github.com/mbillow/localthings) integration.

## Features

- Supports one or two cavities (single oven or dual-cavity oven) with automatic detection of LocalThings entities
- Visual status per cavity: idle, ready, preheating, cooking, paused and finished
- Current temperature gauge with cooking progress ring
- Target temperature, remaining time, "Finishes at" finish time from LocalThings `finish_time` while cooking, and progress bar
- Shared oven section for door, divider, read-only power/display status, remote control, concise "Lock" / "Bloqueo" chip (closed/green when engaged, open/red when released; LocalThings reports off = locked), water tank, lamp, fast preheat, natural steam, sound, energy saving, ambient light, clock sync and diagnosis; door/divider/power chips are colour coded (closed/fitted/power-on green, open/removed amber, power-off neutral)
- Cooking controls: mode, temperature, cook time, Start and Stop; choosing a mode fills its default temperature and time, idle settings are a local draft and Start sends them atomically through LocalThings; while a draft mode is selected or a cook is scheduled but not yet started, Cancel replaces Stop (the idle draft Cancel clears the selection like "No selection"); mode selection is disabled once a cook is active or scheduled; temperature and cook time use aligned Edit pills that open a modal dialog over the card (dimmed/blurred backdrop, close X, Escape/backdrop cancel) with neutral fields, orange accents and rounded rectangular Confirm/Cancel actions (green check / red cross, green/red tinted) so mid-cook changes stay local until confirmed and send a single command; the scheduled finish-time pencil and Programar fin use the same dialog pattern; Stop is disabled while an edit dialog is open and pressing Stop while preheating/cooking/paused opens an 8-second confirmation panel before sending the Stop press; time Edit pre-fills remaining time from finish_time (min 5 min); +/- buttons support press-and-hold repeat
- "No selection" / "Sin elección" is the default idle state on every device: 0 temperature and 0 cook time, with Start disabled until a mode is chosen
- Automatic divider-driven view with three independent configuration slots (Principal for 1 cavity, Superior/Inferior for 2 cavities) keeping their own names, shared-draft helpers and mode defaults; divider fitted (`on`) shows Superior + Inferior, divider removed (`off`) shows Principal only, while the card-editor preview follows the selected 1-cavity/2-cavities tab. Principal uses Superior's prefix/entities, defaults to "Main/Principal", auto-detects the shared divider from the sibling prefix, lists only the whole-oven modes currently exposed by LocalThings, and includes translations for those modes
- Optional shared multi-device draft via Home Assistant helpers: idle selections and "No selection" resets sync across cards, views and devices
- Optional delayed start ("Programar fin") using a modal finish-time dialog, a timer helper and a Home Assistant automation that starts the cook when the timer fires
- Scheduled cook detection: LocalThings `End` state shown as "Scheduled"/"Programado" with the programmed mode, temperature and time, Start disabled and Stop enabled; the finish time can be entered manually for display and the start time is inferred from the cook duration (the oven's own timer handles the start); manual times sync across devices through the optional `schedule_finish` input_text helper in the multi-device sync helpers section (or fall back to per-device localStorage without a helper) and clear automatically when the schedule ends
- Optional per-mode default temperature/time overrides (`mode_defaults`) to match the oven display's defaults; the visual editor prefills LocalThings modeSpec values and hides non-configurable modes like Autocook
- Principal cooking modes sorted in the oven display's physical order with Spanish/Catalan/English labels
- ModeSpec-aware cleaning modes: hides unsupported temperature, shows available time, disables remote Start/Schedule when LocalThings marks the mode non-startable, and sends mode + duration only for startable time-only modes
- Power/display resolves both read-only `binary_sensor` (status chip) and writable `switch` (extra toggle button), including legacy `energia` and current `encendido`/`power` suffixes; energy-saving detection uses `ahorro_de_energia` and ignores the legacy `energia` power entity; idle no-selection duration shows 0 even if older LocalThings leaves operationTime stale after Stop
- Timer toggle and status pill on the cook-time field: green "Con tiempo" when the cook time is greater than 0, red "Sin tiempo" for no-timer drafts (including setting the draft time fields to 0 h 0 min, which stores the internal 23:59 sentinel and shows Indefinido) and for active/scheduled cooks where LocalThings reports cook time 0 (including no-timer starts from the oven panel) or the 23:59 sentinel, and neutral grey "Sin tiempo" when nothing will cook; locked informational states stay fully opaque and colour-coded instead of faded, with safe restrictions once cooking has started
- Optional glance mode: header, sync-clock section and shared status chips always visible, only running or scheduled cavities shown; while idle only lamp, sound and ambient light controls remain
- Running cavities highlighted with a tinted background, coloured edge and pulsing status icon
- Header with orange brand tile, cavity-count subtitle and an informative aggregate status pill (single cavity mirrors Principal; dual cavities prioritise Cocinando > Precalentando > En pausa > Programado > Finalizado > Listo > Inactivo, No disponible only when all cavities are unavailable)
- Full-width sync-clock section before the shared section with time, labelled sync-clock button and last sync time
- Safety and status indicators: alarm code and food probe
- Visual editor with cavity configuration, shared entities and per-cavity overrides
- Automatic entity resolution in Spanish and English, with explicit YAML overrides
- Multi-language UI (en, es, ca), including translated cooking modes

For more information, check the [README](https://github.com/figorr/oven-card).
