"use client";

import { useEffect, useState } from "react";
import {
  APIProvider,
  Map,
  Marker,
  InfoWindow,
  useMap,
} from "@vis.gl/react-google-maps";
import { useSceneStore } from "@/store/scene";
import type { MapMarker, Place } from "@/lib/types";

const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY;

export default function MapView() {
  const scene = useSceneStore((s) => s.scene);
  if (!scene) return null;

  if (!MAPS_KEY) {
    return (
      <div className="glass flex h-64 items-center justify-center rounded-2xl p-6 text-center text-sm text-white/70">
        Map disabled — set <code className="mx-1">NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY</code>{" "}
        to show {scene.place.name} and the suggested spots on Google Maps.
      </div>
    );
  }

  return (
    <div className="h-72 overflow-hidden rounded-2xl border border-white/15 md:h-80">
      <APIProvider apiKey={MAPS_KEY}>
        <Map
          defaultCenter={{ lat: scene.place.lat, lng: scene.place.lng }}
          defaultZoom={12}
          gestureHandling="greedy"
          disableDefaultUI={false}
          style={{ width: "100%", height: "100%" }}
        >
          <Markers place={scene.place} markers={scene.map_markers} />
          <FitBounds place={scene.place} markers={scene.map_markers} />
        </Map>
      </APIProvider>
    </div>
  );
}

function Markers({ place, markers }: { place: Place; markers: MapMarker[] }) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <>
      {markers.map((m, i) => (
        <Marker
          key={`${m.name}-${i}`}
          position={{ lat: m.lat, lng: m.lng }}
          onClick={() => setActive(i)}
        />
      ))}
      {active !== null && markers[active] && (
        <InfoWindow
          position={{ lat: markers[active].lat, lng: markers[active].lng }}
          onCloseClick={() => setActive(null)}
        >
          <div style={{ color: "#111", minWidth: 160 }}>
            <strong>{markers[active].name}</strong>
            {typeof markers[active].rating === "number" && (
              <div style={{ fontSize: 12 }}>★ {markers[active].rating}</div>
            )}
            <a
              href={mapsLink(markers[active], place)}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 12, color: "#1a73e8" }}
            >
              Open in Google Maps ↗
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

/** Fit the viewport to include the place + all markers whenever they change. */
function FitBounds({ place, markers }: { place: Place; markers: MapMarker[] }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const points = [{ lat: place.lat, lng: place.lng }, ...markers];
    if (points.length <= 1) {
      map.setCenter({ lat: place.lat, lng: place.lng });
      map.setZoom(12);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    map.fitBounds(bounds, 64);
  }, [map, place, markers]);
  return null;
}

function mapsLink(m: MapMarker, place: Place): string {
  if (m.place_id) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      m.name,
    )}&query_place_id=${m.place_id}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`;
}
