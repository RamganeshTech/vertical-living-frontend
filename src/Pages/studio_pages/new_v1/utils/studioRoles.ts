import { PRICE_MANAGER_ROLES } from "../types/studioEnums";

/**
 * Owner (CEO) and CTO set rates and percentages and can lock prices; staff work with them and may raise or
 * lower a project only within the limits in Studio settings. The backend checks the same rule on every save.
 */
export const isPriceManagerRole = (role: string | null | undefined): boolean => (PRICE_MANAGER_ROLES as readonly string[]).includes(role ?? "");
