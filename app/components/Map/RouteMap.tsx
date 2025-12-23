"use client";

import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const createCustomIcon = (color: string) => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="background-color: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = defaultIcon;

interface TimelineEvent {
  type: "driving" | "pickup" | "dropoff" | "fueling" | "rest" | "off-duty";
  startTime: number;
  duration: number;
  description: string;
  location?: [number, number];
}

interface RouteMapProps {
  coordinates: [number, number][];
  timeline?: TimelineEvent[];
}

export default function RouteMap({ coordinates, timeline = [] }: RouteMapProps) {
  const [currentCoord, pickupCoord, dropoffCoord] = coordinates;

  const stops = timeline.filter(
    (e) => e.type === "pickup" || e.type === "dropoff" || e.type === "fueling" || e.type === "rest"
  );

  const allCoords = [
    currentCoord,
    pickupCoord,
    dropoffCoord,
    ...stops.filter((s) => s.location).map((s) => s.location!),
  ];
  const centerLat =
    allCoords.reduce((sum, coord) => sum + coord[0], 0) / allCoords.length;
  const centerLng =
    allCoords.reduce((sum, coord) => sum + coord[1], 0) / allCoords.length;

  const currentPos: [number, number] = [currentCoord[0], currentCoord[1]];
  const pickupPos: [number, number] = [pickupCoord[0], pickupCoord[1]];
  const dropoffPos: [number, number] = [dropoffCoord[0], dropoffCoord[1]];

  const routePath: [number, number][] = [currentPos, pickupPos, dropoffPos];

  return (
    <div className="w-full h-96 mt-6 rounded-lg overflow-hidden border border-gray-300">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={8}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polyline positions={routePath} color="blue" weight={4} opacity={0.7} />

        <Marker position={currentPos} icon={defaultIcon}>
          <Popup>
            <strong>Current Location</strong>
          </Popup>
        </Marker>

        <Marker position={pickupPos} icon={createCustomIcon("#3b82f6")}>
          <Popup>
            <strong>Pickup Location</strong>
            <br />
            {stops.find((s) => s.type === "pickup")?.description || "Pickup stop"}
          </Popup>
        </Marker>

        <Marker position={dropoffPos} icon={createCustomIcon("#10b981")}>
          <Popup>
            <strong>Dropoff Location</strong>
            <br />
            {stops.find((s) => s.type === "dropoff")?.description || "Dropoff stop"}
          </Popup>
        </Marker>

        {stops
          .filter((stop) => stop.location && stop.type !== "pickup" && stop.type !== "dropoff")
          .map((stop, index) => {
            const stopPos: [number, number] = [stop.location![0], stop.location![1]];
            const iconColor =
              stop.type === "fueling"
                ? "#f59e0b"
                : stop.type === "rest"
                ? "#8b5cf6"
                : "#6b7280";

            return (
              <Marker key={index} position={stopPos} icon={createCustomIcon(iconColor)}>
                <Popup>
                  <strong>{stop.description}</strong>
                  <br />
                  Duration: {stop.duration} hour(s)
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
