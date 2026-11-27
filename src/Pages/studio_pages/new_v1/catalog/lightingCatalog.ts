// lightingcatalog.ts
import type { ColourTemperatureKelvin, LightMountType, LightType, RoomKind } from "../types/studio.types";

/**
 * Light fittings. What `height` means depends on the mount:
 * - ceiling pendants, chandeliers and fans: the drop below the ceiling, in mm
 * - wall lights, profile strips and table lamps: the height from the floor to the fitting, in mm
 * - floor lamps: the lamp's own height
 * - flush ceiling fittings (downlights, panels, track): not used (0)
 */
export interface LightCatalogEntry {
  lightType: LightType;
  displayName: string;
  group: "Ceiling" | "Wall and strip" | "Lamps";
  mountType: LightMountType;
  wattageOptions: number[];
  defaultWattage: number;
  /** LED efficacy used to turn watts into lumens. Typical for good Indian LED fittings; check the brand's data sheet. */
  lumensPerWatt: number;
  /** Empty = light goes all round (bulb, lamp shade). */
  beamAngleOptions: number[];
  defaultBeamAngle: number;
  defaultHeight: number;
  /** Track and strip lights are sold by length. */
  hasLength: boolean;
  defaultLengthInRunningFeet: number;
  /** Visible size of the fitting, mm (diameter or side). */
  fittingSize: number;
  description: string;
}

export const LIGHT_CATALOG: Record<LightType, LightCatalogEntry> = {
  cobDownlight: { lightType: "cobDownlight", displayName: "COB downlight", group: "Ceiling", mountType: "ceiling", wattageOptions: [3, 5, 7, 9, 12, 15], defaultWattage: 7, lumensPerWatt: 90, beamAngleOptions: [24, 36, 60], defaultBeamAngle: 36, defaultHeight: 0, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 90, description: "Recessed spot in the false ceiling" },
  ledPanel: { lightType: "ledPanel", displayName: "LED panel", group: "Ceiling", mountType: "ceiling", wattageOptions: [6, 12, 15, 18, 24], defaultWattage: 15, lumensPerWatt: 95, beamAngleOptions: [120], defaultBeamAngle: 120, defaultHeight: 0, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 200, description: "Slim round panel, even light" },
  pendant: { lightType: "pendant", displayName: "Pendant", group: "Ceiling", mountType: "ceiling", wattageOptions: [7, 9, 12, 15], defaultWattage: 9, lumensPerWatt: 85, beamAngleOptions: [60, 90, 120], defaultBeamAngle: 90, defaultHeight: 800, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 320, description: "Hangs over a dining or island top" },
  chandelier: { lightType: "chandelier", displayName: "Chandelier", group: "Ceiling", mountType: "ceiling", wattageOptions: [24, 36, 48, 60], defaultWattage: 36, lumensPerWatt: 80, beamAngleOptions: [], defaultBeamAngle: 180, defaultHeight: 700, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 700, description: "Decorative, light all round" },
  ceilingFanWithLight: { lightType: "ceilingFanWithLight", displayName: "Ceiling fan with light", group: "Ceiling", mountType: "ceiling", wattageOptions: [12, 18, 24], defaultWattage: 18, lumensPerWatt: 85, beamAngleOptions: [120], defaultBeamAngle: 120, defaultHeight: 350, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 1200, description: "1200 mm sweep fan with an LED light kit" },
  trackLight: { lightType: "trackLight", displayName: "Track light", group: "Ceiling", mountType: "ceiling", wattageOptions: [10, 15, 20, 30], defaultWattage: 20, lumensPerWatt: 85, beamAngleOptions: [24, 36], defaultBeamAngle: 36, defaultHeight: 0, hasLength: true, defaultLengthInRunningFeet: 4, fittingSize: 60, description: "Magnetic track with spot heads; watts are for the whole track" },
  coveLedStrip: { lightType: "coveLedStrip", displayName: "LED profile strip", group: "Wall and strip", mountType: "cove", wattageOptions: [5, 10, 14], defaultWattage: 10, lumensPerWatt: 80, beamAngleOptions: [], defaultBeamAngle: 120, defaultHeight: 1450, hasLength: true, defaultLengthInRunningFeet: 6, fittingSize: 20, description: "Aluminium profile: under wall units, behind a TV, along a niche. Watts per metre" },
  wallLight: { lightType: "wallLight", displayName: "Wall light", group: "Wall and strip", mountType: "wall", wattageOptions: [5, 7, 10, 12], defaultWattage: 7, lumensPerWatt: 80, beamAngleOptions: [], defaultBeamAngle: 120, defaultHeight: 1900, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 180, description: "Up-down or bedside wall light" },
  floorLamp: { lightType: "floorLamp", displayName: "Floor lamp", group: "Lamps", mountType: "floor", wattageOptions: [9, 12, 15], defaultWattage: 9, lumensPerWatt: 85, beamAngleOptions: [], defaultBeamAngle: 180, defaultHeight: 1600, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 420, description: "Stands in a corner" },
  tableLamp: { lightType: "tableLamp", displayName: "Table lamp", group: "Lamps", mountType: "table", wattageOptions: [5, 7, 9], defaultWattage: 7, lumensPerWatt: 85, beamAngleOptions: [], defaultBeamAngle: 180, defaultHeight: 550, hasLength: false, defaultLengthInRunningFeet: 0, fittingSize: 300, description: "On a bedside or side table (set the table height)" },
};

export const LIGHT_GROUPS: LightCatalogEntry["group"][] = ["Ceiling", "Wall and strip", "Lamps"];

export const COLOUR_TEMPERATURE_LABELS: Record<ColourTemperatureKelvin, string> = { 2700: "Warm white 2700 K", 4000: "Natural white 4000 K", 6500: "Cool daylight 6500 K" };

/**
 * Target light on the floor per room type, in lux. Close to the ranges in the National Lighting Code of India
 * (SP 72) and IS 3646 for homes; your lighting designer may prefer other values, so they are kept in one place.
 */
export const TARGET_LUX_BY_ROOM_KIND: Record<RoomKind, number> = {
  kitchen: 300,
  bedroom: 150,
  kidsRoom: 200,
  living: 200,
  dining: 200,
  foyer: 100,
  study: 300,
  pooja: 150,
  utility: 200,
  bathroom: 150,
  balcony: 75,
  other: 150,
  lift: 150,
};

/** Default colour per room type: warm where people relax, natural where they work. */
export const DEFAULT_COLOUR_TEMPERATURE_BY_ROOM_KIND: Record<RoomKind, ColourTemperatureKelvin> = {
  kitchen: 4000,
  bedroom: 2700,
  kidsRoom: 4000,
  living: 2700,
  dining: 2700,
  foyer: 2700,
  study: 4000,
  pooja: 2700,
  utility: 4000,
  bathroom: 4000,
  balcony: 2700,
  lift: 2700,
  other: 4000,
};

/** Lumen method: part of the lamp's light that reaches the floor (utilisation) and the allowance for dust and ageing (maintenance). */
export const UTILISATION_FACTOR = 0.6;
export const MAINTENANCE_FACTOR = 0.8;

/** Light given out by one fitting at full brightness. Strips: watts are per metre; track: for the whole track. */
export const lumensOfLight = (light: { lightType: LightType; wattage: number; brightnessPercentage: number; lengthInRunningFeet: number }): number => {
  const entry = LIGHT_CATALOG[light.lightType];
  const metres = light.lightType === "coveLedStrip" ? Math.max(0.3, light.lengthInRunningFeet * 0.3048) : 1;
  return light.wattage * entry.lumensPerWatt * metres * (light.brightnessPercentage / 100);
};

/** The colour of a white LED at this colour temperature (Tanner Helland's fit of the black-body curve), as a hex string. */
export const colourOfTemperature = (kelvin: number): string => {
  const temperature = kelvin / 100;
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  const red = temperature <= 66 ? 255 : clamp(329.698727446 * Math.pow(temperature - 60, -0.1332047592));
  const green = temperature <= 66 ? clamp(99.4708025861 * Math.log(temperature) - 161.1195681661) : clamp(288.1221695283 * Math.pow(temperature - 60, -0.0755148492));
  const blue = temperature >= 66 ? 255 : temperature <= 19 ? 0 : clamp(138.5177312231 * Math.log(temperature - 10) - 305.0447927307);
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
};
