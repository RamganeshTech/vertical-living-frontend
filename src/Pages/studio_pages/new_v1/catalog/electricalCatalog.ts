// electricalCatalog.ts
import type { ElectricalPointType } from "../types/studio.types";

export interface ElectricalCatalogEntry {
  pointType: ElectricalPointType;
  displayName: string;
  /** Short mark used on the plan and the electrical drawing. */
  symbol: string;
  group: "Switchboards" | "Power" | "Data and TV" | "Appliances";
  /** Usual height from the floor to the centre of the plate, mm. Common Indian site practice; your electrician may differ. */
  defaultHeight: number;
  plateWidth: number;
  plateHeight: number;
  /** Switch modules or socket count drawn on the plate. */
  moduleCount: number;
  description: string;
}

export const ELECTRICAL_CATALOG: Record<ElectricalPointType, ElectricalCatalogEntry> = {
  switchboard4Module: { pointType: "switchboard4Module", displayName: "Switchboard, 4 module", symbol: "SB4", group: "Switchboards", defaultHeight: 1200, plateWidth: 140, plateHeight: 90, moduleCount: 4, description: "Lights and fan of a small room" },
  switchboard8Module: { pointType: "switchboard8Module", displayName: "Switchboard, 8 module", symbol: "SB8", group: "Switchboards", defaultHeight: 1200, plateWidth: 250, plateHeight: 90, moduleCount: 8, description: "Main board of a room, with a socket" },
  switchboard12Module: { pointType: "switchboard12Module", displayName: "Switchboard, 12 module", symbol: "SB12", group: "Switchboards", defaultHeight: 1200, plateWidth: 250, plateHeight: 150, moduleCount: 12, description: "Living or master bedroom main board" },
  socket6Ampere: { pointType: "socket6Ampere", displayName: "6 A socket", symbol: "6A", group: "Power", defaultHeight: 300, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "Phone chargers, lamps, small gadgets" },
  socket16Ampere: { pointType: "socket16Ampere", displayName: "16 A power socket", symbol: "16A", group: "Power", defaultHeight: 1100, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "Kitchen appliances, iron, washing machine, fridge" },
  tvPoint: { pointType: "tvPoint", displayName: "TV point", symbol: "TV", group: "Data and TV", defaultHeight: 1100, plateWidth: 140, plateHeight: 90, moduleCount: 3, description: "Behind the TV: cable/DTH, HDMI and power" },
  acPoint: { pointType: "acPoint", displayName: "AC point", symbol: "AC", group: "Appliances", defaultHeight: 2150, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "16 A point beside the indoor unit" },
  geyserPoint: { pointType: "geyserPoint", displayName: "Geyser point", symbol: "GY", group: "Appliances", defaultHeight: 1900, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "16 A point with indicator, above the geyser" },
  exhaustFan: { pointType: "exhaustFan", displayName: "Exhaust fan point", symbol: "EF", group: "Appliances", defaultHeight: 2100, plateWidth: 250, plateHeight: 250, moduleCount: 0, description: "Wall exhaust fan opening with its point" },
  lanPoint: { pointType: "lanPoint", displayName: "LAN point", symbol: "LAN", group: "Data and TV", defaultHeight: 300, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "Wired internet (CAT6)" },
  usbPoint: { pointType: "usbPoint", displayName: "USB charging point", symbol: "USB", group: "Power", defaultHeight: 600, plateWidth: 90, plateHeight: 90, moduleCount: 1, description: "Bedside or study charging" },
};

export const ELECTRICAL_GROUPS: ElectricalCatalogEntry["group"][] = ["Switchboards", "Power", "Data and TV", "Appliances"];
