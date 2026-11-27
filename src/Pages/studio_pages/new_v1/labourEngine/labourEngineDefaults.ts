// labourEngineDefaults.ts
import type { LabourEngineConfig } from "./labourEngineTypes";

/**
 * The first Labour Engine settings, used to seed the firm's settings on the server the first time.
 * After that the server copy is the only source: edit it on the Labour Engine settings page, not here.
 * Most rates and norms are first estimates (see each norm's "confidence") and will be replaced after site testing.
 */
export const DEFAULT_LABOUR_ENGINE_CONFIG: LabourEngineConfig = {
  "schema": "vl.labourEngine.config",
  "version": 1,
  "updatedAt": "13 Nov 2026",
  "updatedBy": "Disha (first version in the studio)",
  "hoursPerDay": 7,     // this isthe hours per day 
  "helperRate": 700,
  "sundayOff": true,
  "setupDays": 0.5,
  "epoxyCureDays": 3,
  "carpentryBufferManDays": 0.5,
  "carpentrySizeMethod": "rft",
  // "defaultFurnitureRoute": "site",
  // Factory is the default: units are made in the factory and only installed at site.
  "defaultFurnitureRoute": "factory",

   //////////////////CHANGES STARTED //////////////////////////
  "factoryDefaultApplied": true,
  /////////////////////////CHGNES ENDED/////////////////////////


  "alwaysFittedTypes": [
    "mirrorPanel",
    "openWallShelf"
  ],

  "factoryFabrication": {
    "edgeBandingOptions": [
      { "key": "1mm", "label": "Edge banding 1 mm", "ratePerSquareFoot": 45 },
      { "key": "2mm", "label": "Edge banding 2 mm", "ratePerSquareFoot": 65 }
    ],
    "selectedEdgeBanding": "2mm",
    "sheetAreaSquareFeet": 32,
    "countedBoards": ["carcass", "backPanel"],
    "note": "Factory fabrication = (carcass + back panel sheets from the cut list) × 32 sqft × edge banding rate. Laminate is not counted."
  },

  "trades": [
    {
      "key": "carpentry",
      "name": "Carpenters (modular + panelling)",
      "dayRate": 1300,
      "crew": 2,       /// how many workers ( noe of workers)
      "maxPerRoom": 2,    // maximum no of worers in a room 
      "colour": "#1e3a8a",
      "defaultStage": "install",
      // "rateSource": "CRM labour module"
      "rateSource": "placeholder"
    },
    {
      "key": "electrical",
      "name": "Electricians",
      "dayRate": 1200,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#f59e0b",
      "defaultStage": "second",
      "rateSource": "placeholder"
    },
    {
      "key": "hvac",
      "name": "AC technicians",
      "dayRate": 1300,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#0ea5e9",
      "defaultStage": "second",
      "rateSource": "placeholder"
    },
    {
      "key": "fire",
      "name": "Fire-fighting technicians",
      "dayRate": 1300,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#ef4444",
      "defaultStage": "second",
      "rateSource": "placeholder"
    },
    {
      "key": "plumbing",
      "name": "Plumbers",
      "dayRate": 1200,
      "crew": 1,
      "maxPerRoom": 2,
      "colour": "#2563eb",
      "defaultStage": "second",
      "rateSource": "placeholder"
    },
    {
      "key": "ceiling",
      "name": "False ceiling fixers",
      "dayRate": 1100,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#64748b",
      "defaultStage": "ceiling",
      "rateSource": "placeholder"
    },
    {
      "key": "tiling",
      "name": "Tile + stone masons",
      "dayRate": 1200,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#b45309",
      "defaultStage": "wet",
      "rateSource": "placeholder"
    },
    {
      "key": "flooring",
      "name": "Floor installers (laminate, SPC, vinyl, carpet, epoxy)",
      "dayRate": 1200,
      "crew": 2,
      "maxPerRoom": 3,
      "colour": "#92400e",
      "defaultStage": "install",
      "rateSource": "placeholder"
    },
    {
      "key": "painting",
      "name": "Painters",
      "dayRate": 1000,
      "crew": 3,
      "maxPerRoom": 2,
      "colour": "#16a34a",
      "defaultStage": "finish",
      "rateSource": "placeholder"
    },
    {
      "key": "wallpaper",
      "name": "Wallpaper installers",
      "dayRate": 1200,
      "crew": 1,
      "maxPerRoom": 2,
      "colour": "#0d9488",
      "defaultStage": "paper",
      "rateSource": "placeholder"
    },
    {
      "key": "glazing",
      "name": "Glaziers",
      "dayRate": 1200,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#06b6d4",
      "defaultStage": "install",
      "rateSource": "placeholder"
    },
    {
      "key": "fixing",
      "name": "Installers (doors, counters, cubicles, fixtures)",
      "dayRate": 1100,
      "crew": 2,
      "maxPerRoom": 2,
      "colour": "#7c3aed",
      "defaultStage": "install",
      "rateSource": "placeholder"
    },
    {
      "key": "cleaning",
      "name": "Housekeeping (deep cleaning)",
      "dayRate": 700,
      "crew": 2,
      "maxPerRoom": 3,
      "colour": "#10b981",
      "defaultStage": "handover",
      "rateSource": "placeholder"
    }
  ],
  "norms": [      // the unit cost of one kind of work 
    {
      "key": "ceiling.flat",
      "trade": "ceiling",
      "unit": "sqft",
      "hours": 0.064,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Gypsum false ceiling, flat",
      "basis": "7 h ÷ 110 sqft per fixer-day",
      "confidence": "Guessing"
    },
    {
      "key": "ceiling.drop",
      "trade": "ceiling",
      "unit": "sqft",
      "hours": 0.175,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Gypsum drops, coves and bands",
      "basis": "7 h ÷ 40 sqft per fixer-day",
      "confidence": "Guessing"
    },
    {
      "key": "ceiling.grid",
      "trade": "ceiling",
      "unit": "sqft",
      "hours": 0.028,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Grid ceiling (mineral fibre tiles)",
      "basis": "7 h ÷ 250 sqft per fixer-day",
      "confidence": "Guessing"
    },
    {
      "key": "paint.putty",
      "trade": "painting",
      "unit": "sqft",
      "hours": 0.056,
      "helperRatio": 0.25,
      "firstFix": null,
      "label": "Wall putty, 2 coats + sanding",
      "basis": "2 coats × 7 h ÷ 250 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "paint.primer",
      "trade": "painting",
      "unit": "sqft",
      "hours": 0.0175,
      "helperRatio": 0.25,
      "firstFix": null,
      "label": "Primer, 1 coat",
      "basis": "7 h ÷ 400 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "paint.emulsion",
      "trade": "painting",
      "unit": "sqft",
      "hours": 0.04,
      "helperRatio": 0.25,
      "firstFix": null,
      "label": "Emulsion, 2 finish coats",
      "basis": "2 coats × 7 h ÷ 350 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "paint.texture",
      "trade": "painting",
      "unit": "sqft",
      "hours": 0.058,
      "helperRatio": 0.25,
      "firstFix": null,
      "label": "Texture finish",
      "basis": "7 h ÷ 120 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "wallpaper",
      "trade": "wallpaper",
      "unit": "sqft",
      "hours": 0.035,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wallpaper hanging",
      "basis": "7 h ÷ 200 sqft (about 4 rolls)",
      "confidence": "Guessing"
    },
    {
      "key": "tile.wall",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.127,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Wall tiles incl. grouting",
      "basis": "7 h ÷ 55 sqft per mason-day",
      "confidence": "Guessing"
    },
    {
      "key": "floor.vitrified",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.078,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Vitrified floor tiles",
      "basis": "7 h ÷ 90 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.antiSkid",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.078,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Anti-skid floor tiles",
      "basis": "7 h ÷ 90 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.largeSlab",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.117,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Large-format slabs",
      "basis": "7 h ÷ 60 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.marble",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.187,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Marble laying + machine polishing",
      "basis": "7 h ÷ 50 sqft laying + 7 h ÷ 150 sqft polishing",
      "confidence": "Guessing"
    },
    {
      "key": "floor.granite",
      "trade": "tiling",
      "unit": "sqft",
      "hours": 0.187,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Granite laying + polishing",
      "basis": "as marble",
      "confidence": "Guessing"
    },
    {
      "key": "floor.woodenLaminate",
      "trade": "flooring",
      "unit": "sqft",
      "hours": 0.023,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Laminate wooden flooring",
      "basis": "7 h ÷ 300 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.spc",
      "trade": "flooring",
      "unit": "sqft",
      "hours": 0.02,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "SPC flooring",
      "basis": "7 h ÷ 350 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.vinylSheet",
      "trade": "flooring",
      "unit": "sqft",
      "hours": 0.0175,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Vinyl sheet flooring",
      "basis": "7 h ÷ 400 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.carpetTile",
      "trade": "flooring",
      "unit": "sqft",
      "hours": 0.014,
      "helperRatio": 0.3,
      "firstFix": null,
      "label": "Carpet tiles",
      "basis": "7 h ÷ 500 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "floor.epoxy",
      "trade": "flooring",
      "unit": "sqft",
      "hours": 0.028,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Epoxy floor coating",
      "basis": "7 h ÷ 250 sqft; curing days in settings",
      "confidence": "Guessing"
    },
    {
      "key": "skirting.hard",
      "trade": "tiling",
      "unit": "rft",
      "hours": 0.0875,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Tile / stone skirting",
      "basis": "7 h ÷ 80 rft",
      "confidence": "Guessing"
    },
    {
      "key": "skirting.laminate",
      "trade": "flooring",
      "unit": "rft",
      "hours": 0.047,
      "helperRatio": 0.3,
      "firstFix": null,
      "label": "Laminate skirting",
      "basis": "7 h ÷ 150 rft",
      "confidence": "Guessing"
    },
    {
      "key": "el.point",
      "trade": "electrical",
      "unit": "no",
      "hours": 1.2,
      "helperRatio": 0.5,
      "firstFix": 0.75,
      "label": "Socket / LAN / TV / USB / AC point",
      "basis": "about 6 points per electrician-day; 75% first fix",
      "confidence": "Guessing"
    },
    {
      "key": "el.board8",
      "trade": "electrical",
      "unit": "no",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": 0.7,
      "label": "Switchboard, 8 module",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "el.board12",
      "trade": "electrical",
      "unit": "no",
      "hours": 2.5,
      "helperRatio": 0.5,
      "firstFix": 0.7,
      "label": "Switchboard, 12 module",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "el.exhaust",
      "trade": "electrical",
      "unit": "no",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": 0.5,
      "label": "Exhaust fan point + fixing",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "el.light",
      "trade": "electrical",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0.5,
      "firstFix": 0,
      "label": "Light fitting (panel, downlight, batten, wall light)",
      "basis": "second fix only",
      "confidence": "Guessing"
    },
    {
      "key": "el.heavyLight",
      "trade": "electrical",
      "unit": "no",
      "hours": 1,
      "helperRatio": 1,
      "firstFix": 0,
      "label": "Pendant, high bay, ceiling fan",
      "basis": "needs ladder or scaffold",
      "confidence": "Guessing"
    },
    {
      "key": "el.strip",
      "trade": "electrical",
      "unit": "rft",
      "hours": 0.06,
      "helperRatio": 0.3,
      "firstFix": 0,
      "label": "Cove / profile LED strip",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.cassette",
      "trade": "hvac",
      "unit": "no",
      "hours": 10,
      "helperRatio": 1,
      "firstFix": 0.6,
      "label": "Cassette AC",
      "basis": "body hung before ceiling (60%), panel after",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.split",
      "trade": "hvac",
      "unit": "no",
      "hours": 4,
      "helperRatio": 1,
      "firstFix": 0.25,
      "label": "Split / tower AC",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.ducted",
      "trade": "hvac",
      "unit": "no",
      "hours": 16,
      "helperRatio": 1,
      "firstFix": 0.75,
      "label": "Ducted split / package unit",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.outdoor",
      "trade": "hvac",
      "unit": "no",
      "hours": 4,
      "helperRatio": 1,
      "firstFix": 1,
      "label": "Outdoor unit + stand",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.pipe",
      "trade": "hvac",
      "unit": "m",
      "hours": 0.4,
      "helperRatio": 1,
      "firstFix": 1,
      "label": "Copper piping + insulation",
      "basis": "about 18 m per technician-day",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.drain",
      "trade": "hvac",
      "unit": "m",
      "hours": 0.25,
      "helperRatio": 1,
      "firstFix": 1,
      "label": "Drain piping",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.duct",
      "trade": "hvac",
      "unit": "sqft",
      "hours": 0.15,
      "helperRatio": 1,
      "firstFix": 1,
      "label": "GI ducting (sheet area)",
      "basis": "about 45 sqft per fitter-day",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.flex",
      "trade": "hvac",
      "unit": "m",
      "hours": 0.5,
      "helperRatio": 0.5,
      "firstFix": 1,
      "label": "Flexible duct",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.insul",
      "trade": "hvac",
      "unit": "sqft",
      "hours": 0.05,
      "helperRatio": 0.5,
      "firstFix": 1,
      "label": "Duct insulation",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.grille",
      "trade": "hvac",
      "unit": "no",
      "hours": 0.75,
      "helperRatio": 0.5,
      "firstFix": 0,
      "label": "Diffuser / grille",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "hvac.fan",
      "trade": "hvac",
      "unit": "no",
      "hours": 2.5,
      "helperRatio": 1,
      "firstFix": 0.6,
      "label": "Fresh-air / exhaust fan",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fire.pipe",
      "trade": "fire",
      "unit": "m",
      "hours": 0.7,
      "helperRatio": 0.6,
      "firstFix": 1,
      "label": "MS/GI fire pipe incl. hangers",
      "basis": "about 10 m per fitter-day",
      "confidence": "Guessing"
    },
    {
      "key": "fire.head",
      "trade": "fire",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0.3,
      "firstFix": 0,
      "label": "Sprinkler / detector / call point / hooter / sign / emergency light",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fire.cable",
      "trade": "fire",
      "unit": "m",
      "hours": 0.1,
      "helperRatio": 0.3,
      "firstFix": 1,
      "label": "Fire alarm cable",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fire.ext",
      "trade": "fire",
      "unit": "no",
      "hours": 0.15,
      "helperRatio": 0,
      "firstFix": 0,
      "label": "Extinguisher mounting",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fire.gas",
      "trade": "fire",
      "unit": "m³",
      "hours": 0.4,
      "helperRatio": 1,
      "firstFix": 0.7,
      "label": "Clean-agent system (per m³ protected)",
      "basis": "plus vendor testing",
      "confidence": "Guessing"
    },
    {
      "key": "glazing",
      "trade": "glazing",
      "unit": "sqft",
      "hours": 0.117,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Glass partition / glazing",
      "basis": "7 h ÷ 60 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "fix.door",
      "trade": "fixing",
      "unit": "no",
      "hours": 4,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Door with frame: fixing",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fix.window",
      "trade": "fixing",
      "unit": "no",
      "hours": 3,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Window / ventilator: fixing",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fix.big",
      "trade": "fixing",
      "unit": "no",
      "hours": 8,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Counter, cubicle set, workstation cluster",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fix.medium",
      "trade": "fixing",
      "unit": "no",
      "hours": 3,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Rack, shelving, mirror, TV, curtains, whiteboard",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "fix.loose",
      "trade": "fixing",
      "unit": "no",
      "hours": 0.25,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Loose furniture and equipment: unpack and place",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "pl.fixture",
      "trade": "plumbing",
      "unit": "no",
      "hours": 3,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wash basin / urinal / dispenser: fixing + connection",
      "basis": "",
      "confidence": "Guessing"
    },
    {
      "key": "clean",
      "trade": "cleaning",
      "unit": "sqft",
      "hours": 0.0175,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Deep cleaning before handover",
      "basis": "7 h ÷ 400 sqft",
      "confidence": "Guessing"
    },
    {
      "key": "carp.baseUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Base unit: install",
      "basis": "≈1.5 h per box: 1 box per installer-hour, plus site fitting of hinges and handles, wall plugging and levelling",
      "confidence": "Likely",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.45,
      "rftHours": 0.762
    },
    {
      "key": "carp.sinkUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Sink unit: install",
      "basis": "Box + plumbing access cut-outs and sink support",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },
    {
      "key": "carp.drawerUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Drawer unit: install",
      "basis": "Box + aligning 3 drawers on channels",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },
    {
      "key": "carp.blindCornerUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Corner unit (blind): install",
      "basis": "Box + filler and blind panel",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },
    {
      "key": "carp.wallUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wall unit: install",
      "basis": "Box + wall plugging and levelling at height",
      "confidence": "Likely",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.45,
      "rftHours": 0.762
    },
    {
      "key": "carp.wallCornerUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wall corner unit: install",
      "basis": "Box + corner joint at height",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },
    {
      "key": "carp.tallStorageUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Tall storage unit: install",
      "basis": "Tall box, plumb check, wall ties",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.75,
      "rftHours": 1.27
    },
    {
      "key": "carp.loft",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.25,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Loft: install",
      "basis": "Box at 2.25 m, on a ladder",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.375,
      "rftHours": 0.635
    },
    {
      "key": "carp.wardrobe",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.12,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wardrobe: install",
      "basis": "≈2.4 h for a 900 × 2100 mm section: tall box, hinges, rod, shelves",
      "confidence": "Guessing"
    },
    {
      "key": "carp.bookshelf",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Bookshelf: install",
      "basis": "Tall box, mostly open",
      "confidence": "Guessing"
    },
    {
      "key": "carp.crockeryUnit",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.11,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Crockery unit: install",
      "basis": "Tall box, glass shutters",
      "confidence": "Guessing"
    },
    {
      "key": "carp.poojaUnit",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.12,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Pooja unit: install",
      "basis": "Tall box with detailing",
      "confidence": "Guessing"
    },
    //////////////////////////////CHANGES STARTED////////////////////////////
    // Swing (jhoola), carpenter. Sized by width: 2 h for the first 600 mm + 0.5 h per extra 300 mm (Method B),
    // or 0.762 h per running ft (Method A). A 1200 mm swing = 3 h either way. Ceiling hooks are in carp.accessory.swingChainSet.
    {
      "key": "carp.swingUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Swing (jhoola): install",
      "basis": "Placeholder: assemble seat frame, seat, backrest and arms, hang on the chains, level the seat",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.5,
      "rftHours": 0.762
    },
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    {
      "key": "carp.tvUnit",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.6,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "TV unit (wall-hung): install",
      "basis": "Wall-hung, plugging and cable routing; ≈3 h for 1.5 m",
      "confidence": "Guessing"
    },
    {
      "key": "carp.openWallShelf",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.25,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Wall shelf (open): install",
      "basis": "Concealed brackets",
      "confidence": "Guessing"
    },
    {
      "key": "carp.singleBedWithStorage",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 3,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Single bed with storage",
      "basis": "Assembly, hydraulic lift, headboard",
      "confidence": "Guessing"
    },
    {
      "key": "carp.queenBedWithStorage",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 4,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Queen bed with storage",
      "basis": "Assembly, two hydraulic lifts, headboard",
      "confidence": "Guessing"
    },
    {
      "key": "carp.kingBedWithStorage",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 4.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "King bed with storage",
      "basis": "Assembly, two hydraulic lifts, headboard",
      "confidence": "Guessing"
    },
    {
      "key": "carp.bedsideTable",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 0.75,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Bedside table",
      "basis": "Small box, 2 drawers",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.225,
      "rftHours": 0.381
    },
    {
      "key": "carp.dressingUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Dressing unit",
      "basis": "Box with drawers",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.45,
      "rftHours": 0.762
    },
    {
      "key": "carp.shoeRack",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.25,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Shoe rack (wall-hung)",
      "basis": "Wall-hung box",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.375,
      "rftHours": 0.635
    },
    {
      "key": "carp.seatingBench",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.25,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Seating bench",
      "basis": "Box with drawer",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.375,
      "rftHours": 0.635
    },
    {
      "key": "carp.mirrorPanel",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Mirror panel",
      "basis": "Backing board and mirror fixing",
      "confidence": "Guessing"
    },
    {
      "key": "carp.studyTable",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Study table",
      "basis": "Top, legs or wall support, drawer",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },
    {
      "key": "carp.receptionCounter",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.9,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Reception counter",
      "basis": "Free-standing: levelling, ledge, pedestal, cable cut-outs; ≈7 h for 2.4 m",
      "confidence": "Guessing"
    },
    {
      "key": "carp.cashCounter",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.8,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Billing counter",
      "basis": "Free-standing counter with pedestal",
      "confidence": "Guessing"
    },
    {
      "key": "carp.nurseStationCounter",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.9,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Nurse station counter",
      "basis": "Counter, ledge and pedestal",
      "confidence": "Guessing"
    },
    {
      "key": "carp.barCounterUnit",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Bar counter",
      "basis": "Bar-height top and footrest",
      "confidence": "Guessing"
    },
    {
      "key": "carp.filingCabinet",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Filing cabinet, 4 drawers",
      "basis": "Box + aligning 4 drawers",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.45,
      "rftHours": 0.762
    },
    {
      "key": "carp.officeCredenza",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.4,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Credenza (low storage)",
      "basis": "Low box, shutters",
      "confidence": "Guessing"
    },
    {
      "key": "carp.officeTallStorage",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Office storage, full height",
      "basis": "Tall box, wall ties",
      "confidence": "Guessing"
    },
    {
      "key": "carp.displayWallUnit",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Display wall unit",
      "basis": "Tall open box with lights",
      "confidence": "Guessing"
    },
    {
      "key": "carp.glassDisplayCounter",
      "trade": "carpentry",
      "unit": "rft",
      "hours": 0.6,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Glass display counter",
      "basis": "Box, glass shutters, top",
      "confidence": "Guessing"
    },
    {
      "key": "carp.backBarUnit",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Back bar shelving",
      "basis": "Tall open box with lights",
      "confidence": "Guessing"
    },
    {
      "key": "carp.medicineRack",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.11,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Medicine rack, glass shutters",
      "basis": "Tall box, glass shutters",
      "confidence": "Guessing"
    },
    {
      "key": "carp.lockerUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Lockers (3 rows)",
      "basis": "Box, locker doors, cam locks",
      "confidence": "Guessing",
      "sized": true,
      "baseWidth": 600,
      "stepWidth": 300,
      "stepHours": 0.6,
      "rftHours": 1.016
    },

    ///////////////////CHAGNES STARTED//////////////////////////////////
    // Bathroom storage units (new in the catalogue). Placeholder install times: edit them in the Installation tab.
    {
      "key": "carp.vanityUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Vanity unit: install",
      "basis": "Placeholder: wall-hung box, levelling, basin cut-out and plumbing access",
      "confidence": "Guessing"
    },
    {
      "key": "carp.mirrorCabinet",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Mirror cabinet: install",
      "basis": "Placeholder: wall-hung box with mirror shutter",
      "confidence": "Guessing"
    },
    {
      "key": "carp.bathroomTallUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 2,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Bathroom tall storage: install",
      "basis": "Placeholder: tall box, hinges, shelves, wall fixing",
      "confidence": "Guessing"
    },
/////////////////////CHAGNES ENDED///////////////////////////////////

    {
      "key": "carp.otherUnit",
      "trade": "carpentry",
      "unit": "unit",
      "hours": 1.5,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Any other unit: install",
      "basis": "≈1.5 h per box: 1 box per installer-hour, plus site fitting of hinges and handles, wall plugging and levelling",
      "confidence": "Guessing"
    },
    {
      "key": "carp.siteMade",
      "trade": "carpentry",
      "unit": "sqft front",
      "hours": 0.975,
      "helperRatio": 0.25,
      "firstFix": null,
      "label": "Unit made at site (carcass, shutters, laminate)",
      "basis": "Shutter 0.6 carpenter-day/sqm (CPWD-style laminate shutter) + carcass taken as 1.5 × shutter",
      "confidence": "Guessing"
    },
    {
      "key": "carp.woodPanelling",
      "trade": "carpentry",
      "unit": "sqft",
      "hours": 0.247,
      "helperRatio": 1.21,
      "firstFix": null,
      "label": "Wood panelling",
      "basis": "CPWD DAR 2023 item 8.29: carpenter 0.38 day/sqm, beldar 0.46 day/sqm",
      "confidence": "Likely"
    },
    {
      "key": "carp.flutedPanel",
      "trade": "carpentry",
      "unit": "sqft",
      "hours": 0.309,
      "helperRatio": 1.21,
      "firstFix": null,
      "label": "Fluted panel",
      "basis": "CPWD item 8.29 × 1.25 for more joints and aligning flutes",
      "confidence": "Guessing"
    },
    {
      "key": "carp.handle",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.1,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Handle: drill and fix",
      "basis": "per front",
      "confidence": "Guessing"
    },
    {
      "key": "carp.roomSetup",
      "trade": "carpentry",
      "unit": "room",
      "hours": 0.5,
      "helperRatio": 1,
      "firstFix": null,
      "label": "Setting out and clean-up",
      "basis": "per room with carpentry",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.pantryPullOut",
      "trade": "carpentry",
      "unit": "no",
      "hours": 1,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit pantry pull-out",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.plateRack",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit plate rack",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.wasteBin",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit waste bin",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.cutleryTray",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.25,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit cutlery tray",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.bottlePullOut",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.75,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit bottle pull-out",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.liftUpMechanism",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.75,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit lift-up mechanism",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.ledProfileLight",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit led profile light",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.sinkTray",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.25,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit sink tray",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.magicCorner",
      "trade": "carpentry",
      "unit": "no",
      "hours": 1.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit magic corner",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.ovenHousing",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit oven housing",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.mirrorShutter",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit mirror shutter",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.internalDrawer",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.75,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit internal drawer",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.trouserPullOut",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit trouser pull-out",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.tieRack",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.25,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit tie rack",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.hydraulicLift",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit hydraulic lift (in bed time)",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.cableManager",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.25,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit cable manager",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    {
      "key": "carp.accessory.cushion",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit cushion",
      "basis": "per piece",
      "confidence": "Guessing"
    },
    
    //////////////////////////////CHANGES STARTED////////////////////////////
    {
      "key": "carp.accessory.swingChainSet",
      "trade": "carpentry",
      "unit": "no",
      "hours": 1,
      "helperRatio": 0.5,
      "firstFix": null,
      "label": "Fix swing ceiling hooks and chains",
      "basis": "Placeholder: drill the slab, fix 2 anchor hooks, cut and fix 4 chains (per set)",
      "confidence": "Guessing"
    },
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    {
      "key": "carp.accessory.other",
      "trade": "carpentry",
      "unit": "no",
      "hours": 0.5,
      "helperRatio": 0,
      "firstFix": null,
      "label": "Fit any other accessory",
      "basis": "per piece",
      "confidence": "Guessing"
    }
  ],
  "rules": [
    {
      "source": "furniture",
      "field": "furnitureType",
      "match": ".*",
      "norm": "carp.{value}",
      "stage": "install",
      "qty": "auto",
      "note": "Unit made in the factory and fitted at site: unit = 1, sqft front = W × H, rft = W",
      "normFallback": "carp.otherUnit",
      "carpentry": true,
      "when": {
        "field": "route",
        "match": "^factory$"
      }
    },
    {
      "source": "furniture",
      "field": "furnitureType",
      "match": ".*",
      "norm": "carp.siteMade",
      "stage": "install",
      "qty": "frontSqft",
      "note": "Unit made by carpenters at site: carcass, shutters and laminate, on the front area W × H",
      "carpentry": true,
      "when": {
        "field": "route",
        "match": "^site$"
      }
    },
    {
      "source": "accessory",
      "field": "accessoryType",
      "match": ".*",
      "norm": "carp.accessory.{value}",
      "stage": "install",
      "qty": "quantity",
      "note": "",
      "normFallback": "carp.accessory.other",
      "carpentry": true
    },
    {
      "source": "furniture",
      "field": "hasFronts",
      "match": "^true$",
      "norm": "carp.handle",
      "stage": "install",
      "qty": "frontsEstimate",
      "note": "fronts estimated from width and drawers",
      "carpentry": true
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^(woodPanelling|flutedPanel)$",
      "norm": "carp.{value}",
      "stage": "install",
      "qty": "netAreaInSquareFeet",
      "note": "",
      "carpentry": true
    },
    {
      "source": "room",
      "field": "hasCarpentry",
      "match": "^true$",
      "norm": "carp.roomSetup",
      "stage": "install",
      "qty": "one",
      "note": "",
      "carpentry": true
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^(paint|texturePaint)$",
      "norm": "paint.putty",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^(paint|texturePaint)$",
      "norm": "paint.primer",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^(paint|texturePaint)$",
      "norm": "paint.emulsion",
      "stage": "finish",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^texturePaint$",
      "norm": "paint.texture",
      "stage": "finish",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^wallpaper$",
      "norm": "paint.putty",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": "putty under wallpaper"
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^wallpaper$",
      "norm": "paint.primer",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": "primer under wallpaper"
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^wallpaper$",
      "norm": "wallpaper",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "wallLayer",
      "field": "layerType",
      "match": "^wallTiles$",
      "norm": "tile.wall",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "glazing",
      "field": "kind",
      "match": "glazing",
      "norm": "glazing",
      "stage": "auto",
      "qty": "area",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^gridCeiling$",
      "norm": "ceiling.grid",
      "stage": "auto",
      "qty": "grossAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^(flat|peripheralCove|floatingIslandCove)$",
      "norm": "ceiling.flat",
      "stage": "auto",
      "qty": "flatAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^(flat|peripheralCove|floatingIslandCove)$",
      "norm": "ceiling.drop",
      "stage": "auto",
      "qty": "dropAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^(flat|peripheralCove|floatingIslandCove)$",
      "norm": "paint.putty",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": "gypsum ceiling paint"
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^(flat|peripheralCove|floatingIslandCove)$",
      "norm": "paint.primer",
      "stage": "prep",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^(flat|peripheralCove|floatingIslandCove)$",
      "norm": "paint.emulsion",
      "stage": "finish",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^none$",
      "norm": "paint.putty",
      "stage": "prep",
      "qty": "roomArea",
      "note": "slab ceiling paint"
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^none$",
      "norm": "paint.primer",
      "stage": "prep",
      "qty": "roomArea",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "ceilingType",
      "match": "^none$",
      "norm": "paint.emulsion",
      "stage": "finish",
      "qty": "roomArea",
      "note": ""
    },
    {
      "source": "ceiling",
      "field": "hasCoveLight",
      "match": "^true$",
      "norm": "el.strip",
      "stage": "second",
      "qty": "coveLightRft",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^vitrified$",
      "norm": "floor.vitrified",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": "only floors priced in the quote"
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^antiSkid$",
      "norm": "floor.antiSkid",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^largeSlab$",
      "norm": "floor.largeSlab",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^marble$",
      "norm": "floor.marble",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^granite$",
      "norm": "floor.granite",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^woodenLaminate$",
      "norm": "floor.woodenLaminate",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^spc$",
      "norm": "floor.spc",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^vinylSheet$",
      "norm": "floor.vinylSheet",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^carpetTile$",
      "norm": "floor.carpetTile",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "floor",
      "field": "finishType",
      "match": "^epoxy$",
      "norm": "floor.epoxy",
      "stage": "auto",
      "qty": "netAreaInSquareFeet",
      "note": ""
    },
    {
      "source": "skirting",
      "field": "material",
      "match": "^(tile|stone)$",
      "norm": "skirting.hard",
      "stage": "auto",
      "qty": "lengthInRunningFeet",
      "note": ""
    },
    {
      "source": "skirting",
      "field": "material",
      "match": "^laminate$",
      "norm": "skirting.laminate",
      "stage": "auto",
      "qty": "lengthInRunningFeet",
      "note": ""
    },
    {
      "source": "opening",
      "field": "openingType",
      "match": "^door$",
      "norm": "fix.door",
      "stage": "auto",
      "qty": "quantity",
      "note": "only when not by builder and in the quote"
    },
    {
      "source": "opening",
      "field": "openingType",
      "match": "^(window|ventilator)$",
      "norm": "fix.window",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "electricalPoint",
      "field": "pointType",
      "match": "^(socket|lan|tv|usb|ac)",
      "norm": "el.point",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "electricalPoint",
      "field": "pointType",
      "match": "^switchboard8",
      "norm": "el.board8",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "electricalPoint",
      "field": "pointType",
      "match": "^switchboard12",
      "norm": "el.board12",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "electricalPoint",
      "field": "pointType",
      "match": "exhaust",
      "norm": "el.exhaust",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "light",
      "field": "lightType",
      "match": "^(ledPanel|cobDownlight|ledBatten|wallLight)$",
      "norm": "el.light",
      "stage": "second",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "light",
      "field": "lightType",
      "match": "^(pendant|highBay|ceilingFanWithLight)$",
      "norm": "el.heavyLight",
      "stage": "second",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "light",
      "field": "lightType",
      "match": "Strip",
      "norm": "el.strip",
      "stage": "second",
      "qty": "lengthInRunningFeet",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^cassette$",
      "norm": "hvac.cassette",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^(splitWall|towerUnit)$",
      "norm": "hvac.split",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^(ductedSplit|packageDucted)$",
      "norm": "hvac.ducted",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^outdoorUnit$",
      "norm": "hvac.outdoor",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^refrigerantPiping$",
      "norm": "hvac.pipe",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^drainPiping$",
      "norm": "hvac.drain",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^supplyDuct$",
      "norm": "hvac.duct",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^flexibleDuct$",
      "norm": "hvac.flex",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^ductInsulation$",
      "norm": "hvac.insul",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "(Diffuser|Grille)",
      "norm": "hvac.grille",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^(freshAirFan|exhaustFan)$",
      "norm": "hvac.fan",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^firePipe$",
      "norm": "fire.pipe",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^alarmCable$",
      "norm": "fire.cable",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^extinguisher",
      "norm": "fire.ext",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "^cleanAgentSystem$",
      "norm": "fire.gas",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "service",
      "field": "itemType",
      "match": "(sprinkler|Detector|CallPoint|hooter|exitSign|emergencyLight)",
      "norm": "fire.head",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "decor",
      "field": "decorType",
      "match": "(washBasin|urinal|waterDispenser|vanityCounter)",
      "norm": "pl.fixture",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "decor",
      "field": "decorType",
      "match": "(Counter|cubicle|workstation|reception|labBench|salonStation)",
      "norm": "fix.big",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "decor",
      "field": "decorType",
      "match": "(rack|Rack|Shelf|shelf|Shelving|Mirror|Television|curtain|whiteboard|WallArt|handDryer)",
      "norm": "fix.medium",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "decor",
      "field": "decorType",
      "match": "splitAirConditioner",
      "norm": "hvac.split",
      "stage": "auto",
      "qty": "quantity",
      "note": ""
    },
    {
      "source": "decor",
      "field": "decorType",
      "match": ".*",
      "norm": "fix.loose",
      "stage": "auto",
      "qty": "quantity",
      "note": "only if no other decor rule matched: loose items",
      "fallback": true
    },
    {
      "source": "room",
      "field": "kind",
      "match": "room",
      "norm": "clean",
      "stage": "auto",
      "qty": "roomArea",
      "note": ""
    }
  ],
  "stages": [
    {
      "key": "setup",
      "name": "Site setup, protection, marking",
      "after": [],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "first",
      "name": "Services first fix: wiring, AC piping and ducts, fire pipes",
      "after": [
        "setup"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "ceiling",
      "name": "False ceiling",
      "after": [
        "first"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "wet",
      "name": "Tiling and stone work",
      "after": [
        "first"
      ],
      "waitDays": 1,
      "waitNote": "1 day to set before foot traffic"
    },
    {
      "key": "prep",
      "name": "Putty and primer (walls, ceilings)",
      "after": [
        "ceiling",
        "wet"
      ],
      "waitDays": 1,
      "waitNote": "drying between putty and primer"
    },
    {
      "key": "install",
      "name": "Carpentry, dry flooring, glass, doors, fixed items",
      "after": [
        "prep"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "finish",
      "name": "Final paint coats and texture",
      "after": [
        "install"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "paper",
      "name": "Wallpaper",
      "after": [
        "finish"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "second",
      "name": "Services second fix: lights, plates, AC units, sprinklers, plumbing fixtures",
      "after": [
        "finish"
      ],
      "waitDays": 0,
      "waitNote": ""
    },
    {
      "key": "handover",
      "name": "Deep cleaning, snagging, handover",
      "after": [
        "paper",
        "second"
      ],
      "waitDays": 0,
      "waitNote": ""
    }
  ]
};
