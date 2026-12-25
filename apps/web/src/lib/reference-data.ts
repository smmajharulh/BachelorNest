import type { AmenityDTO, AreaDTO, LandmarkDTO } from "@bachelornest/shared";
import { api } from "./api";

// Reference data rarely changes → cache for an hour on the Next.js server.
const hourly = { next: { revalidate: 3600 } };

export async function getAreas() {
  return (await api<AreaDTO[]>("/areas", hourly)).data;
}
export async function getAmenities() {
  return (await api<AmenityDTO[]>("/amenities", hourly)).data;
}
export async function getLandmarks() {
  return (await api<LandmarkDTO[]>("/landmarks", hourly)).data;
}
