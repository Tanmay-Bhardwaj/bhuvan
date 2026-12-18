"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { cn } from "@/lib/format";

interface Props {
  geojsonUrl: string;
  dataBySlug?: Record<string, number>;
  colorScale?: (v: number) => string;
  onFeatureClick?: (props: any) => void;
  selectedSlug?: string;
  height?: string;
  center?: [number, number];
  zoom?: number;
}

export default function MapView({ geojsonUrl, dataBySlug, colorScale, onFeatureClick, selectedSlug, height = "520px", center = [78.9629, 20.5937], zoom = 4.2 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center,
      zoom,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      fetch(geojsonUrl).then((r) => r.json()).then((geo) => {
        map.addSource("regions", { type: "geojson", data: geo });
        map.addLayer({
          id: "regions-fill",
          type: "fill",
          source: "regions",
          paint: {
            "fill-color": [
              "case",
              ["has", "slug"],
              ["coalesce", ["get", "color"], "#e2e8e2"],
              "#e2e8e2",
            ],
            "fill-opacity": 0.75,
          },
        });
        map.addLayer({
          id: "regions-line",
          type: "line",
          source: "regions",
          paint: { "line-color": "#171917", "line-width": 0.6, "line-opacity": 0.4 },
        });
        // apply data colors
        if (dataBySlug && colorScale) {
          const features = geo.features.map((f: any) => {
            const slug = f.properties.slug;
            const v = dataBySlug[slug];
            return { ...f, properties: { ...f.properties, color: v !== undefined ? colorScale(v) : "#e8ece8" } };
          });
          (map.getSource("regions") as maplibregl.GeoJSONSource).setData({ type: "FeatureCollection", features });
        }
        setLoaded(true);
      });
    });
    map.on("click", "regions-fill", (e) => {
      const f = e.features?.[0];
      if (f && onFeatureClick) onFeatureClick(f.properties);
    });
    map.on("mouseenter", "regions-fill", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "regions-fill", () => { map.getCanvas().style.cursor = ""; });
    return () => map.remove();
  }, [geojsonUrl]);

  // update colors when data changes
  useEffect(() => {
    if (!mapRef.current || !loaded || !dataBySlug || !colorScale) return;
    fetch(geojsonUrl).then((r) => r.json()).then((geo) => {
      const features = geo.features.map((f: any) => {
        const slug = f.properties.slug;
        const v = dataBySlug[slug];
        return { ...f, properties: { ...f.properties, color: v !== undefined ? colorScale(v) : "#e8ece8" } };
      });
      const src = mapRef.current!.getSource("regions") as maplibregl.GeoJSONSource;
      src.setData({ type: "FeatureCollection", features });
    });
  }, [dataBySlug, colorScale, loaded, geojsonUrl]);

  // highlight selected
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    mapRef.current.setPaintProperty("regions-fill", "fill-opacity", [
      "case",
      ["==", ["get", "slug"], selectedSlug ?? ""],
      0.95,
      0.75,
    ]);
  }, [selectedSlug, loaded]);

  return (
    <div className="relative rounded-card overflow-hidden border border-line/10" style={{ height }}>
      <div ref={containerRef} className="w-full h-full" />
      {!loaded && <div className="absolute inset-0 skeleton" />}
    </div>
  );
}
