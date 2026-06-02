"use client";

import { getDistance } from "@/utils/distance";

const volunteers = [
  { name: "Rahul", lat: 28.62, lon: 77.21 },
  { name: "Anita", lat: 28.61, lon: 77.19 },
];

const incident = { lat: 28.6139, lon: 77.209 };

export default function VolunteerMatcher() {
  const sorted = volunteers.sort(
    (a, b) =>
      getDistance(a.lat, a.lon, incident.lat, incident.lon) -
      getDistance(b.lat, b.lon, incident.lat, incident.lon),
  );

  return (
    <div>
      <h2 className="font-semibold mb-3">Closest Volunteers</h2>

      {sorted.map((v) => (
        <div key={v.name} className="p-3 border rounded mb-2">
          {v.name}
        </div>
      ))}
    </div>
  );
}
