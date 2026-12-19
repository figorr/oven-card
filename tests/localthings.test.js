import test from "node:test";
import assert from "node:assert/strict";
import {
  CAVITY_KEYS,
  SHARED_KEYS,
  cavityNameKey,
  detectOvenPrefixes,
  prettyPrefix,
  resolveCardEntities,
  resolveEntities,
} from "../src/localthings.js";

function hassFrom(ids, language) {
  const states = {};
  for (const id of ids) {
    states[id] = { entity_id: id, state: "unknown", attributes: {} };
  }
  return { states, language };
}

const SPANISH_IDS = [
  "sensor.horno_superior_estado_de_la_maquina",
  "binary_sensor.horno_superior_en_funcionamiento",
  "sensor.horno_superior_estado_de_la_cavidad",
  "sensor.horno_superior_temperatura",
  "sensor.horno_superior_porcentaje_de_progreso",
  "sensor.horno_superior_finalizacion_estimada",
  "sensor.horno_superior_tiempo_de_funcionamiento",
  "switch.horno_superior_lampara",
  "switch.horno_superior_sonido",
  "button.horno_superior_sincronizar_reloj",
  "binary_sensor.horno_superior_puerta",
  "binary_sensor.horno_superior_bloqueo_infantil",
  "binary_sensor.horno_superior_control_inteligente",
  "switch.horno_superior_energia",
  "switch.horno_superior_ahorro_de_energia",
  "button.horno_superior_iniciar_coccion",
  "button.horno_superior_detener",
  "select.horno_superior_modo_de_coccion",
  "switch.horno_superior_precalentamiento_rapido",
  "number.horno_superior_punto_de_ajuste",
  "number.horno_superior_tiempo_de_coccion",
  "sensor.horno_inferior_estado_de_la_maquina",
  "sensor.horno_inferior_estado_de_la_cavidad",
  "sensor.horno_inferior_temperatura",
  "binary_sensor.horno_inferior_divisor",
  "binary_sensor.horno_inferior_control_inteligente",
  "switch.horno_inferior_energia",
  "switch.horno_inferior_ahorro_de_energia",
  "select.horno_inferior_modo_de_coccion",
  "button.horno_inferior_iniciar_coccion",
  "button.horno_inferior_detener",
];

test("detects Spanish dual-cavity prefixes with upper cavity first", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  assert.deepEqual(detectOvenPrefixes(hass), ["horno_superior", "horno_inferior"]);
});

test("resolves all Spanish logical entities for the upper cavity", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const resolved = resolveEntities(hass, { prefix: "horno_superior" });
  assert.equal(resolved.machine_state, "sensor.horno_superior_estado_de_la_maquina");
  assert.equal(resolved.cycle_active, "binary_sensor.horno_superior_en_funcionamiento");
  assert.equal(resolved.oven_state, "sensor.horno_superior_estado_de_la_cavidad");
  assert.equal(resolved.current_temp, "sensor.horno_superior_temperatura");
  assert.equal(resolved.progress, "sensor.horno_superior_porcentaje_de_progreso");
  assert.equal(resolved.finish_time, "sensor.horno_superior_finalizacion_estimada");
  assert.equal(resolved.operation_time, "sensor.horno_superior_tiempo_de_funcionamiento");
  assert.equal(resolved.lamp, "switch.horno_superior_lampara");
  assert.equal(resolved.sound, "switch.horno_superior_sonido");
  assert.equal(resolved.sync_clock, "button.horno_superior_sincronizar_reloj");
  assert.equal(resolved.door, "binary_sensor.horno_superior_puerta");
  assert.equal(resolved.child_lock, "binary_sensor.horno_superior_bloqueo_infantil");
  assert.equal(resolved.remote_control, "binary_sensor.horno_superior_control_inteligente");
  assert.equal(resolved.power, "switch.horno_superior_energia");
  assert.equal(resolved.energy_saving, "switch.horno_superior_ahorro_de_energia");
  assert.equal(resolved.start, "button.horno_superior_iniciar_coccion");
  assert.equal(resolved.stop, "button.horno_superior_detener");
  assert.equal(resolved.oven_mode, "select.horno_superior_modo_de_coccion");
  assert.equal(resolved.fast_preheat, "switch.horno_superior_precalentamiento_rapido");
  assert.equal(resolved.oven_setpoint, "number.horno_superior_punto_de_ajuste");
  assert.equal(resolved.cook_time, "number.horno_superior_tiempo_de_coccion");
  assert.equal(resolved.divider, null);
});

test("resolves cavity specific entities for the lower cavity", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const resolved = resolveEntities(hass, { prefix: "horno_inferior" });
  assert.equal(resolved.divider, "binary_sensor.horno_inferior_divisor");
  assert.equal(resolved.remote_control, "binary_sensor.horno_inferior_control_inteligente");
  assert.equal(resolved.power, "switch.horno_inferior_energia");
  assert.equal(resolved.energy_saving, "switch.horno_inferior_ahorro_de_energia");
  assert.equal(resolved.oven_mode, "select.horno_inferior_modo_de_coccion");
  assert.equal(resolved.start, "button.horno_inferior_iniciar_coccion");
  assert.equal(resolved.stop, "button.horno_inferior_detener");
  assert.equal(resolved.lamp, null);
});

test("explicit overrides force or hide entities", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const resolved = resolveEntities(hass, {
    prefix: "horno_superior",
    entities: {
      lamp: "switch.mi_lampara_custom",
      sound: "",
      oven_setpoint: "number.punto_custom",
    },
  });
  assert.equal(resolved.lamp, "switch.mi_lampara_custom");
  assert.equal(resolved.sound, null);
  assert.equal(resolved.oven_setpoint, "number.punto_custom");
  assert.equal(resolved.oven_mode, "select.horno_superior_modo_de_coccion");
});

test("resolves English LocalThings entity names", () => {
  const ids = [
    "sensor.oven_upper_machine_state",
    "binary_sensor.oven_upper_running",
    "sensor.oven_upper_cavity_state",
    "sensor.oven_upper_temperature",
    "sensor.oven_upper_progress_percent",
    "sensor.oven_upper_estimated_finish",
    "sensor.oven_upper_operation_time",
    "select.oven_upper_cooking_mode",
    "number.oven_upper_setpoint",
    "number.oven_upper_cook_time",
    "button.oven_upper_start_cooking",
    "button.oven_upper_stop",
    "binary_sensor.oven_upper_smart_control",
    "binary_sensor.oven_upper_door",
    "binary_sensor.oven_upper_child_lock",
    "switch.oven_upper_lamp",
    "switch.oven_upper_power",
    "switch.oven_upper_energy_saving",
    "switch.oven_upper_fast_preheat",
  ];
  const hass = hassFrom(ids, "en");
  assert.deepEqual(detectOvenPrefixes(hass), ["oven_upper"]);
  const resolved = resolveEntities(hass, { prefix: "oven_upper" });
  assert.equal(resolved.machine_state, "sensor.oven_upper_machine_state");
  assert.equal(resolved.cycle_active, "binary_sensor.oven_upper_running");
  assert.equal(resolved.oven_state, "sensor.oven_upper_cavity_state");
  assert.equal(resolved.current_temp, "sensor.oven_upper_temperature");
  assert.equal(resolved.progress, "sensor.oven_upper_progress_percent");
  assert.equal(resolved.finish_time, "sensor.oven_upper_estimated_finish");
  assert.equal(resolved.operation_time, "sensor.oven_upper_operation_time");
  assert.equal(resolved.oven_mode, "select.oven_upper_cooking_mode");
  assert.equal(resolved.oven_setpoint, "number.oven_upper_setpoint");
  assert.equal(resolved.cook_time, "number.oven_upper_cook_time");
  assert.equal(resolved.start, "button.oven_upper_start_cooking");
  assert.equal(resolved.stop, "button.oven_upper_stop");
  assert.equal(resolved.remote_control, "binary_sensor.oven_upper_smart_control");
  assert.equal(resolved.door, "binary_sensor.oven_upper_door");
  assert.equal(resolved.child_lock, "binary_sensor.oven_upper_child_lock");
  assert.equal(resolved.lamp, "switch.oven_upper_lamp");
  assert.equal(resolved.power, "switch.oven_upper_power");
  assert.equal(resolved.energy_saving, "switch.oven_upper_energy_saving");
  assert.equal(resolved.fast_preheat, "switch.oven_upper_fast_preheat");
});

test("detects a single cavity oven", () => {
  const hass = hassFrom(
    [
      "sensor.horno_estado_de_la_maquina",
      "sensor.horno_estado_de_la_cavidad",
    ],
    "es"
  );
  assert.deepEqual(detectOvenPrefixes(hass), ["horno"]);
});

test("splits shared oven entities from cavity entities", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const defs = [{ prefix: "horno_superior" }, { prefix: "horno_inferior" }];
  const { shared, cavities } = resolveCardEntities(hass, defs, {});

  assert.equal(shared.door, "binary_sensor.horno_superior_puerta");
  assert.equal(shared.divider, "binary_sensor.horno_inferior_divisor");
  assert.equal(shared.remote_control, "binary_sensor.horno_superior_control_inteligente");
  assert.equal(shared.power, "switch.horno_superior_energia");
  assert.equal(shared.child_lock, "binary_sensor.horno_superior_bloqueo_infantil");
  assert.equal(shared.lamp, "switch.horno_superior_lampara");
  assert.equal(shared.fast_preheat, "switch.horno_superior_precalentamiento_rapido");
  assert.equal(shared.sound, "switch.horno_superior_sonido");
  assert.equal(shared.energy_saving, "switch.horno_superior_ahorro_de_energia");
  assert.equal(shared.sync_clock, "button.horno_superior_sincronizar_reloj");

  for (const key of SHARED_KEYS) {
    assert.equal(Object.prototype.hasOwnProperty.call(cavities[0], key), false, `upper cavity should not own ${key}`);
    assert.equal(Object.prototype.hasOwnProperty.call(cavities[1], key), false, `lower cavity should not own ${key}`);
  }
  assert.deepEqual(Object.keys(cavities[0]).sort(), [...CAVITY_KEYS].sort());

  assert.equal(cavities[0].oven_mode, "select.horno_superior_modo_de_coccion");
  assert.equal(cavities[0].oven_setpoint, "number.horno_superior_punto_de_ajuste");
  assert.equal(cavities[0].start, "button.horno_superior_iniciar_coccion");
  assert.equal(cavities[0].stop, "button.horno_superior_detener");
  assert.equal(cavities[0].oven_state, "sensor.horno_superior_estado_de_la_cavidad");
  assert.equal(cavities[1].oven_mode, "select.horno_inferior_modo_de_coccion");
  assert.equal(cavities[1].start, "button.horno_inferior_iniciar_coccion");
});

test("single upper cavity still resolves shared divider from lower sibling", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const { shared, cavities } = resolveCardEntities(
    hass,
    [{ prefix: "horno_superior" }],
    {}
  );
  assert.equal(cavities.length, 1);
  assert.equal(shared.divider, "binary_sensor.horno_inferior_divisor");
  assert.equal(shared.door, "binary_sensor.horno_superior_puerta");
  assert.equal(cavities[0].divider, undefined);
});

test("top-level shared overrides force, replace or hide entities", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const defs = [{ prefix: "horno_superior" }, { prefix: "horno_inferior" }];
  const { shared } = resolveCardEntities(hass, defs, {
    lamp: "switch.lampara_custom",
    sound: "",
    door: "binary_sensor.puerta_custom",
  });
  assert.equal(shared.lamp, "switch.lampara_custom");
  assert.equal(shared.sound, null);
  assert.equal(shared.door, "binary_sensor.puerta_custom");
  assert.equal(shared.remote_control, "binary_sensor.horno_superior_control_inteligente");
});

test("legacy cavity-level overrides still feed shared entities", () => {
  const hass = hassFrom(SPANISH_IDS, "es");
  const legacy = resolveCardEntities(
    hass,
    [
      { prefix: "horno_superior", entities: { lamp: "switch.legacy_lamp" } },
      { prefix: "horno_inferior" },
    ],
    {}
  );
  assert.equal(legacy.shared.lamp, "switch.legacy_lamp");

  const hidden = resolveCardEntities(
    hass,
    [
      { prefix: "horno_superior", entities: { door: "" } },
      { prefix: "horno_inferior" },
    ],
    {}
  );
  assert.equal(hidden.shared.door, null);

  const firstNonEmpty = resolveCardEntities(
    hass,
    [
      { prefix: "horno_superior", entities: { sound: "" } },
      { prefix: "horno_inferior", entities: { sound: "switch.custom_sound" } },
    ],
    {}
  );
  assert.equal(firstNonEmpty.shared.sound, "switch.custom_sound");
});

test("shared entities can live under any cavity prefix", () => {
  const hass = hassFrom(
    [
      "sensor.horno_superior_estado_de_la_maquina",
      "sensor.horno_superior_estado_de_la_cavidad",
      "sensor.horno_inferior_estado_de_la_maquina",
      "sensor.horno_inferior_estado_de_la_cavidad",
      "switch.horno_inferior_lampara",
    ],
    "es"
  );
  const { shared } = resolveCardEntities(
    hass,
    [{ prefix: "horno_superior" }, { prefix: "horno_inferior" }],
    {}
  );
  assert.equal(shared.lamp, "switch.horno_inferior_lampara");
  assert.equal(shared.door, null);
  assert.equal(shared.divider, null);
});

test("Spanish power switch resolves as power and is not mistaken for energy saving", () => {
  const powerOnly = hassFrom(
    [
      "sensor.horno_superior_estado_de_la_maquina",
      "sensor.horno_superior_estado_de_la_cavidad",
      "switch.horno_superior_energia",
    ],
    "es"
  );
  const powerResolved = resolveEntities(powerOnly, { prefix: "horno_superior" });
  assert.equal(powerResolved.power, "switch.horno_superior_energia");
  assert.equal(powerResolved.energy_saving, null);
  const { shared } = resolveCardEntities(
    powerOnly,
    [{ prefix: "horno_superior" }],
    {}
  );
  assert.equal(shared.power, "switch.horno_superior_energia");
  assert.equal(shared.energy_saving, null);

  const currentSpanish = hassFrom(
    [
      "switch.horno_superior_encendido",
      "switch.horno_superior_ahorro_de_energia",
    ],
    "es"
  );
  const currentResolved = resolveEntities(currentSpanish, {
    prefix: "horno_superior",
  });
  assert.equal(currentResolved.power, "switch.horno_superior_encendido");
  assert.equal(
    currentResolved.energy_saving,
    "switch.horno_superior_ahorro_de_energia"
  );

  const withRealEnergySaving = hassFrom(
    [
      "switch.horno_superior_energia",
      "switch.horno_superior_ahorro_de_energia",
    ],
    "es"
  );
  assert.equal(
    resolveEntities(withRealEnergySaving, { prefix: "horno_superior" }).energy_saving,
    "switch.horno_superior_ahorro_de_energia"
  );
});

test("power resolves both writable switch and read-only binary_sensor forms", () => {
  const currentReadOnly = hassFrom(
    ["binary_sensor.horno_superior_encendido"],
    "es"
  );
  assert.equal(
    resolveEntities(currentReadOnly, { prefix: "horno_superior" }).power,
    "binary_sensor.horno_superior_encendido"
  );

  const legacyReadOnly = hassFrom(
    ["binary_sensor.horno_superior_energia"],
    "es"
  );
  assert.equal(
    resolveEntities(legacyReadOnly, { prefix: "horno_superior" }).power,
    "binary_sensor.horno_superior_energia"
  );

  const bothForms = hassFrom(
    ["switch.horno_superior_energia", "binary_sensor.horno_superior_encendido"],
    "es"
  );
  assert.equal(
    resolveEntities(bothForms, { prefix: "horno_superior" }).power,
    "binary_sensor.horno_superior_encendido",
    "read-only binary_sensor wins when both forms exist"
  );

  const englishReadOnly = hassFrom(["binary_sensor.oven_upper_power"], "en");
  assert.equal(
    resolveEntities(englishReadOnly, { prefix: "oven_upper" }).power,
    "binary_sensor.oven_upper_power"
  );
});

test("cavity naming helpers", () => {
  assert.equal(cavityNameKey("horno_superior"), "upper");
  assert.equal(cavityNameKey("horno_inferior"), "lower");
  assert.equal(cavityNameKey("horno_principal"), null);
  assert.equal(prettyPrefix("horno_principal"), "Horno principal");
});
