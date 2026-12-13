import type { BusinessConfig } from "../types.js";
import { realestateDemo } from "./realestate-demo.js";
import { hotelDemo } from "./hotel-demo.js";
import { novadent } from "./novadent.js";

/** Every business Nova knows. Add a client by adding a config file here. */
export const BUSINESSES: Record<string, BusinessConfig> = {
  [realestateDemo.id]: realestateDemo,
  [hotelDemo.id]: hotelDemo,
  [novadent.id]: novadent,
};

export function getBusiness(id: string | null | undefined): BusinessConfig | null {
  if (!id) return null;
  return Object.prototype.hasOwnProperty.call(BUSINESSES, id) ? BUSINESSES[id] : null;
}
