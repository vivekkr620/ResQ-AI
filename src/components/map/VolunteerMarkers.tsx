"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import L from "leaflet";
import { Marker, Popup } from "react-leaflet";

import type { VolunteerUnit } from "@/types/command-center";

interface VolunteerMarkersProps {
  volunteers: VolunteerUnit[];
}

export default function VolunteerMarkers({
  volunteers: sourceVolunteers,
}: VolunteerMarkersProps) {
  const [volunteers, setVolunteers] =
    useState<VolunteerUnit[]>(sourceVolunteers);

  const icon = useMemo(
    () =>
      L.divIcon({
        className: "resq-marker-wrapper",
        html: '<span class="resq-marker volunteer-marker"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    [],
  );

  const drift = useEffectEvent(() => {
    setVolunteers((previous) =>
      previous.map((volunteer) => ({
        ...volunteer,
        position: [
          volunteer.position[0] + (Math.random() - 0.5) * 0.0012,
          volunteer.position[1] + (Math.random() - 0.5) * 0.0012,
        ],
      })),
    );
  });

  useEffect(() => {
    const timer = setInterval(() => {
      drift();
    }, 2500);

    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {volunteers.map((volunteer) => (
        <Marker key={volunteer.id} position={volunteer.position} icon={icon}>
          <Popup>
            <div className="space-y-2">
              <p className="font-semibold">{volunteer.name}</p>
              <p>{volunteer.callsign}</p>
              <p>{volunteer.specialty}</p>
              <p>Status: {volunteer.status}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  );
}
