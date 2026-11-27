// // labourEngine.test.ts
// /**
//  * Labour Engine tests. Run with:  npx vitest run src/Pages/studio_pages/new_v1/labourEngine
//  * They use the code defaults (labourEngineDefaults.ts), not the firm's saved settings, so they stay stable
//  * while rates and norms are edited on the settings page.
//  */
// import { describe, expect, it } from "vitest";
// import { DEFAULT_LABOUR_ENGINE_CONFIG } from "./labourEngineDefaults";
// import { compareSizeMethods, planLabour, sizedHours } from "./labourEngineCore";
// import type { LabourEngineConfig, LabourInputRoom } from "./labourEngineTypes";

// /** Kitchen and master bedroom of STU-008 (Testing 1bhk), units only. */
// const SAMPLE_ROOMS: LabourInputRoom[] = [{"name":"Kitchen","width":3353,"depth":3048,"furniture":[{"_id":"6af2b6d6b1a85d465757127e","code":"U1","furnitureType":"drawerUnit","width":600,"height":720,"shutterType":"standard","drawerCount":3,"accessories":[{"accessoryType":"cutleryTray","label":"Cutlery tray"}]},{"_id":"6af2b6d6b1a85d4657571280","code":"U2","furnitureType":"sinkUnit","width":900,"height":720,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"wasteBin","label":"Waste bin"},{"accessoryType":"sinkTray","label":"Sink tray"}]},{"_id":"6af2b6d6b1a85d4657571283","code":"U3","furnitureType":"baseUnit","width":600,"height":720,"shutterType":"standard","drawerCount":0,"accessories":[]},{"_id":"6af2b6d6b1a85d4657571284","code":"U4","furnitureType":"tallStorageUnit","width":600,"height":2100,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"ovenHousing","label":"Oven housing"}]},{"_id":"6af2b6d6b1a85d4657571286","code":"U5","furnitureType":"wallUnit","width":600,"height":720,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"ledProfileLight","label":"LED profile light"}]},{"_id":"6af2b6d6b1a85d4657571288","code":"U6","furnitureType":"wallUnit","width":600,"height":720,"shutterType":"glass","drawerCount":0,"accessories":[{"accessoryType":"ledProfileLight","label":"LED profile light"}]},{"_id":"6af2b6d6b1a85d465757128a","code":"U7","furnitureType":"tallStorageUnit","width":600,"height":2100,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"pantryPullOut","label":"Pantry pull-out"}]},{"_id":"6af2b6d6b1a85d465757128c","code":"U8","furnitureType":"baseUnit","width":900,"height":720,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"plateRack","label":"Plate rack"}]},{"_id":"6af2b6d6b1a85d465757128e","code":"U9","furnitureType":"drawerUnit","width":600,"height":720,"shutterType":"standard","drawerCount":3,"accessories":[]},{"_id":"6af2b6d6b1a85d465757128f","code":"U10","furnitureType":"wallUnit","width":900,"height":720,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"liftUpMechanism","label":"Lift-up mechanism"},{"accessoryType":"ledProfileLight","label":"LED profile light"}]},{"_id":"6af2b6d7b1a85d4657571292","code":"U11","furnitureType":"wallUnit","width":600,"height":720,"shutterType":"open","drawerCount":0,"accessories":[]}]},{"name":"Master bedroom","width":5220,"depth":4877,"furniture":[{"_id":"6af2b6d7b1a85d465757129c","code":"U1","furnitureType":"bedsideTable","width":450,"height":450,"shutterType":"standard","drawerCount":2,"accessories":[]},{"_id":"6af2b6d7b1a85d465757129d","code":"U2","furnitureType":"queenBedWithStorage","width":1600,"height":450,"shutterType":"standard","drawerCount":0,"accessories":[]},{"_id":"6af2b6d7b1a85d465757129e","code":"U3","furnitureType":"bedsideTable","width":450,"height":450,"shutterType":"standard","drawerCount":2,"accessories":[]},{"_id":"6af2b6d7b1a85d465757129f","code":"U4","furnitureType":"dressingUnit","width":600,"height":650,"shutterType":"standard","drawerCount":3,"accessories":[]},{"_id":"6af2b6d7b1a85d46575712a0","code":"U5","furnitureType":"mirrorPanel","width":600,"height":900,"shutterType":"standard","drawerCount":0,"accessories":[]},{"_id":"6af2b6d7b1a85d46575712a1","code":"U6","furnitureType":"tvUnit","width":1500,"height":400,"shutterType":"open","drawerCount":0,"accessories":[{"accessoryType":"ledProfileLight","label":"LED profile light"},{"accessoryType":"cableManager","label":"Cable manager"}]},{"_id":"6af2b6d7b1a85d46575712a4","code":"U7","furnitureType":"wardrobe","width":900,"height":2100,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"mirrorShutter","label":"Mirror shutter"},{"accessoryType":"internalDrawer","label":"Internal drawer"},{"accessoryType":"ledProfileLight","label":"LED profile light"}]},{"_id":"6af2b6d7b1a85d46575712a8","code":"U8","furnitureType":"wardrobe","width":900,"height":2134,"shutterType":"standard","drawerCount":0,"accessories":[{"accessoryType":"trouserPullOut","label":"Royale Touche"},{"accessoryType":"tieRack","label":"Tie and belt rack"}]},{"_id":"6af2b6d7b1a85d46575712ab","code":"U9","furnitureType":"wardrobe","width":600,"height":2100,"shutterType":"glass","drawerCount":0,"accessories":[{"accessoryType":"ledProfileLight","label":"LED profile light"}]},{"_id":"6af2b6d7b1a85d46575712ad","code":"U10","furnitureType":"loft","width":900,"height":600,"shutterType":"standard","drawerCount":0,"accessories":[]},{"_id":"6af2b6d7b1a85d46575712ae","code":"U11","furnitureType":"loft","width":900,"height":600,"shutterType":"standard","drawerCount":0,"accessories":[]},{"_id":"6af2b6d7b1a85d46575712af","code":"U12","furnitureType":"loft","width":600,"height":600,"shutterType":"standard","drawerCount":0,"accessories":[]}]}];

// const withConfig = (changes: Partial<LabourEngineConfig>): LabourEngineConfig => ({ ...structuredClone(DEFAULT_LABOUR_ENGINE_CONFIG), ...changes });
// const normOf = (key: string) => {
//   const norm = DEFAULT_LABOUR_ENGINE_CONFIG.norms.find((candidate) => candidate.key === key);
//   if (!norm) throw new Error(`Missing norm ${key}`);
//   return norm;
// };

// describe("size methods", () => {
//   it("gives the same hours for all three methods at 600 mm", () => {
//     const hours = sizedHours(normOf("carp.baseUnit"), 600, "rft");
//     expect(hours.methodAHours).toBeCloseTo(1.5, 2);
//     expect(hours.methodBHours).toBe(1.5);
//     expect(hours.fixedHours).toBe(1.5);
//   });

//   it("gives A 2.25 h and B 1.95 h for a 900 mm base unit", () => {
//     const hours = sizedHours(normOf("carp.baseUnit"), 900, "rft");
//     expect(hours.methodAHours).toBeCloseTo(2.25, 2);
//     expect(hours.methodBHours).toBeCloseTo(1.95, 3);
//     expect(hours.usedHours).toBe(hours.methodAHours);
//   });

//   it("names the method used in the comparison", () => {
//     const comparison = compareSizeMethods(SAMPLE_ROOMS, DEFAULT_LABOUR_ENGINE_CONFIG);
//     expect(comparison.method).toBe("rft");
//     expect(comparison.methodName).toContain("Method A");
//     expect(comparison.totals.unitCount).toBeGreaterThan(0);
//   });
// });

// describe("same numbers as the HTML Labour Engine", () => {
//   it("matches carpentry on STU-008 kitchen + master bedroom, factory-fitted, Method A", () => {
//     /* the HTML engine used a ₹800 helper rate */
//     const plan = planLabour(SAMPLE_ROOMS, { config: withConfig({ defaultFurnitureRoute: "factory", helperRate: 800 }) });
//     const carpentry = plan.trades.carpentry;
//     expect(carpentry.skilledManDays).toBeCloseTo(8.7896, 3);
//     expect(carpentry.days).toBe(4.5);
//     expect(carpentry.cost).toBeCloseTo(14090.82, 1);
//     expect(plan.workingDays).toBe(5.5);
//   });
// });

// describe("build route", () => {
//   it("costs a site-made wardrobe more than a factory-fitted one", () => {
//     const sitePlan = planLabour(SAMPLE_ROOMS, { config: withConfig({ defaultFurnitureRoute: "site" }) });
//     const factoryPlan = planLabour(SAMPLE_ROOMS, { config: withConfig({ defaultFurnitureRoute: "factory" }) });
//     const wardrobe = Object.values(sitePlan.moduleLabour).find((module) => module.furnitureType === "wardrobe");
//     expect(wardrobe).toBeDefined();
//     if (!wardrobe) return;
//     expect(wardrobe.route).toBe("site");
//     expect(wardrobe.totalCost).toBeGreaterThan(factoryPlan.moduleLabour[wardrobe.itemKey].totalCost * 3);
//   });

//   it("uses the route chosen on the quote over the default", () => {
//     const unitKey = "6af2b6d6b1a85d465757127e";
//     const plan = planLabour(SAMPLE_ROOMS, { config: withConfig({ defaultFurnitureRoute: "site" }), settings: { moduleRoutes: { [unitKey]: "factory" } } });
//     expect(plan.moduleLabour[unitKey].route).toBe("factory");
//   });

//   it("always fits mirror panels, never builds them at site", () => {
//     const rooms: LabourInputRoom[] = [{ name: "Foyer", furniture: [{ _id: "mirror-1", furnitureType: "mirrorPanel", width: 600, height: 900 }] }];
//     const plan = planLabour(rooms, { config: withConfig({ defaultFurnitureRoute: "site" }) });
//     expect(plan.moduleLabour["mirror-1"].route).toBe("factory");
//   });
// });

// describe("module labour", () => {
//   it("adds up each unit's own hours and rates", () => {
//     const rooms: LabourInputRoom[] = [{ name: "Bedroom", furniture: [{ _id: "w1", furnitureType: "wardrobe", width: 900, height: 2100, shutterType: "open" }] }];
//     const plan = planLabour(rooms, { config: withConfig({ defaultFurnitureRoute: "factory" }) });
//     const wardrobe = plan.moduleLabour.w1;
//     /* 20.34 sq ft front × 0.12 h = 2.44 h; × ₹1,300 ÷ 7 h + helper 1.22 h × ₹700 ÷ 7 h (Prabhu sir, R3) */
//     expect(wardrobe.skilledHours).toBeCloseTo(2.4408, 3);
//     expect(wardrobe.totalCost).toBeCloseTo(575.33, 1);
//   });
// });

// describe("old or empty designs", () => {
//   it("never throws on missing fields and gives zero work", () => {
//     const rooms: LabourInputRoom[] = [{}, { name: "Empty", walls: [{}], furniture: [{}] }];
//     expect(() => planLabour(rooms, { config: DEFAULT_LABOUR_ENGINE_CONFIG })).not.toThrow();
//   });

//   it("gives zero days for no rooms", () => {
//     const plan = planLabour([], { config: DEFAULT_LABOUR_ENGINE_CONFIG });
//     expect(plan.workingDays).toBe(0);
//     expect(plan.labourCost).toBe(0);
//   });
// });

// describe("stages", () => {
//   it("never ends a stage before a stage it waits for", () => {
//     const plan = planLabour(SAMPLE_ROOMS, { config: DEFAULT_LABOUR_ENGINE_CONFIG });
//     for (const key of plan.stageOrder) {
//       const stage = plan.stages[key];
//       for (const previous of stage.after) {
//         if (plan.stages[previous]) expect(stage.startDay).toBeGreaterThanOrEqual(plan.stages[previous].endDay);
//       }
//     }
//   });
// });
