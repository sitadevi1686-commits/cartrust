"use client";
// Click-to-pick search area: a point plus the radius circle, with the dealers already found shown as dots.
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export default function AreaMap({ point, radiusKm, dealers, onPick }) {
  const box = useRef(null);
  const map = useRef(null); // { L, map, area, dots }
  const [ready, setReady] = useState(false);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    let dead = false;
    import("leaflet").then(({ default: L }) => { // Leaflet needs window, so it loads on the client only
      if (dead || !box.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false }).setView([20.6, 78.9], 5);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(m);
      m.on("click", (e) => pick.current(e.latlng.lat, e.latlng.lng));
      map.current = { L, map: m, area: L.layerGroup().addTo(m), dots: L.layerGroup().addTo(m) };
      setTimeout(() => m.invalidateSize(), 0);
      setReady(true);
    });
    return () => { dead = true; map.current?.map.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const c = map.current;
    if (!c) return;
    c.area.clearLayers();
    if (!point) return;
    const circle = c.L.circle([point.lat, point.lon], { radius: radiusKm * 1000, color: "#d5001c", weight: 2, fillOpacity: 0.08 }).addTo(c.area);
    c.L.circleMarker([point.lat, point.lon], { radius: 6, color: "#fff", weight: 2, fillColor: "#d5001c", fillOpacity: 1 }).addTo(c.area);
    c.map.fitBounds(circle.getBounds(), { maxZoom: 15, animate: false });
  }, [point, radiusKm, ready]);

  useEffect(() => {
    const c = map.current;
    if (!c) return;
    c.dots.clearLayers();
    for (const d of dealers) {
      if (d.lat == null || d.lon == null) continue;
      c.L.circleMarker([d.lat, d.lon], { radius: 4, weight: 1, color: "#111", fillColor: d.email ? "#1a9e5a" : "#888", fillOpacity: 0.9 })
        .bindTooltip(d.name).addTo(c.dots);
    }
  }, [dealers, ready]);

  return <div ref={box} className="adm-map" role="application" aria-label="Map: click to pick the centre of the search area" />;
}
