import type { IncidentRecord, VolunteerUnit } from "@/types/command-center";
import { getDistance } from "@/utils/distance";

export interface VolunteerDispatchMatch {
  volunteer: VolunteerUnit;
  distanceKm: number;
}

export function getNearestResponders(
  incident: IncidentRecord,
  volunteers: VolunteerUnit[],
  limit = 3,
) {
  return volunteers
    .filter((volunteer) => volunteer.status !== "offline")
    .map((volunteer): VolunteerDispatchMatch => ({
      volunteer,
      distanceKm: getDistance(
        incident.position[0],
        incident.position[1],
        volunteer.position[0],
        volunteer.position[1],
      ),
    }))
    .sort((left, right) => left.distanceKm - right.distanceKm)
    .slice(0, limit);
}
