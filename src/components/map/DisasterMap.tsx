"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

import { incidents, volunteerUnits } from "@/data/commandCenter";
import VolunteerMarkers from "./VolunteerMarkers";

export default function DisasterMap() {
  useEffect(() => {
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  }, []);

  return (
    <div className="h-125 w-full md:h-160">
      <MapContainer
        center={[28.6139, 77.209]}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full rounded-xl shadow-xl"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {incidents.slice(0, 2).map((incident) => (
          <Marker key={incident.id} position={incident.position}>
            <Popup>{incident.title}</Popup>
          </Marker>
        ))}

        <VolunteerMarkers volunteers={volunteerUnits} />
      </MapContainer>
    </div>
  );
}
