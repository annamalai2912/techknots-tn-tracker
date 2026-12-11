"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { RotateCcw } from "lucide-react";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { District, DistrictStatus, Institution } from "@/types/database";
import { DISTRICT_STATUS_META } from "@/lib/constants/districts";

interface TamilNaduMapProps {
  districts: District[];
  institutions: Institution[];
  selectedDistrictId: string | null;
  statusFilter: DistrictStatus | "all";
  onSelectDistrict: (districtId: string) => void;
}

const TN_BOUNDS: L.LatLngBoundsExpression = [
  [8.0, 76.2],
  [13.5, 80.4],
];

const GEOJSON_NAME_TO_ID: Record<string, string> = {
  kanchipuram: "kancheepuram",
  kanniyakumari: "kanyakumari",
  "the nilgiris": "nilgiris",
  thiruvallur: "tiruvallur",
  thiruvarur: "tiruvarur",
  tuticorin: "thoothukudi",
  villupuram: "viluppuram",
};

function resolveDistrictId(feature: Feature<Geometry>): string {
  const props = (feature.properties ?? {}) as Record<string, unknown>;
  const raw = String(
    props.dtname ?? props.dist ?? props.DISTRICT ?? ""
  )
    .trim()
    .toLowerCase();
  return GEOJSON_NAME_TO_ID[raw] ?? raw;
}

let cachedGeoData: FeatureCollection | null = null;

export default function TamilNaduMap({
  districts,
  institutions,
  selectedDistrictId,
  statusFilter,
  onSelectDistrict,
}: TamilNaduMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const [geoData, setGeoData] = useState<FeatureCollection | null>(cachedGeoData);

  const districtById = useMemo(
    () => new Map(districts.map((d) => [d.id, d])),
    [districts]
  );

  const instCountByDistrict = useMemo(() => {
    const map = new Map<string, number>();
    for (const inst of institutions) {
      map.set(inst.district_id, (map.get(inst.district_id) ?? 0) + 1);
    }
    return map;
  }, [institutions]);

  const statusCounts = useMemo(() => {
    const counts: Record<DistrictStatus, number> = {
      mou_signed: 0,
      in_discussion: 0,
      contacted: 0,
      not_signed: 0,
      not_verified: 0,
    };
    for (const d of districts) counts[d.status] += 1;
    return counts;
  }, [districts]);

  useEffect(() => {
    if (cachedGeoData) return;
    let cancelled = false;
    fetch("/data/tn-districts.geojson")
      .then((res) => res.json())
      .then((data: FeatureCollection) => {
        cachedGeoData = data;
        if (!cancelled) setGeoData(data);
      })
      .catch(() => {
        // Ignore fetch errors on unmount
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      minZoom: 6,
      maxZoom: 12,
      zoomControl: false,
    });
    map.fitBounds(TN_BOUNDS, { padding: [16, 16] });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "topleft" }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      geoLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !geoData) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
      geoLayerRef.current = null;
    }

    const layer = L.geoJSON(geoData, {
      style: (feature) => {
        if (!feature) return {};
        const id = resolveDistrictId(feature);
        const district = districtById.get(id);
        const status = district?.status ?? "not_verified";
        const meta = DISTRICT_STATUS_META[status];
        const isSelected = id === selectedDistrictId;
        const hiddenByFilter =
          statusFilter !== "all" && status !== statusFilter;

        return {
          color: isSelected ? "#0F172A" : "#FFFFFF",
          weight: isSelected ? 2.5 : 1.5,
          fillColor: meta.fillColor,
          fillOpacity: hiddenByFilter ? 0.12 : isSelected ? 0.85 : 0.72,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const id = resolveDistrictId(feature);
        const district = districtById.get(id);
        const name =
          district?.name ??
          String(
            (feature.properties as Record<string, unknown>)?.dtname ?? id
          );
        const status = district?.status ?? "not_verified";
        const meta = DISTRICT_STATUS_META[status];
        const count = instCountByDistrict.get(id) ?? 0;

        featureLayer.bindTooltip(
          `<div style="font-family:var(--font-sans);min-width:130px;">
            <div style="font-weight:600;font-size:12px;color:#0F172A;">${name}</div>
            <div style="font-size:11px;color:#475569;margin-top:1px;">${meta.label} • ${count} Inst.</div>
          </div>`,
          {
            sticky: true,
            direction: "top",
            offset: [0, -6],
            className: "tk-district-tooltip",
          }
        );

        featureLayer.on({
          mouseover: (e) => {
            const target = e.target as L.Path;
            target.setStyle({
              color: "#0F172A",
              weight: 2.5,
              fillOpacity: 0.85,
            });
            target.bringToFront();
          },
          mouseout: (e) => {
            layer.resetStyle(e.target as L.Path);
          },
          click: () => {
            onSelectDistrict(id);
          },
        });
      },
    }).addTo(map);

    geoLayerRef.current = layer;
  }, [
    geoData,
    districtById,
    instCountByDistrict,
    selectedDistrictId,
    statusFilter,
    onSelectDistrict,
  ]);

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:min-h-[540px]">
      <div ref={mapContainerRef} className="h-full w-full min-h-[360px] lg:min-h-[540px] z-0" />

      {/* Top-Right Reset Pill */}
      <button
        type="button"
        onClick={() => mapRef.current?.fitBounds(TN_BOUNDS, { padding: [16, 16] })}
        className="absolute right-3 top-3 z-10 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
      >
        <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
        Reset View
      </button>

      {/* Bottom-Left District MoU Status Legend */}
      <div className="absolute bottom-3 left-3 z-10 w-52 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          District MoU Status
        </div>
        <div className="space-y-1.5">
          {(Object.keys(DISTRICT_STATUS_META) as DistrictStatus[]).map(
            (key) => {
              const meta = DISTRICT_STATUS_META[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between text-xs text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: meta.fillColor }}
                    />
                    <span>{meta.label}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {statusCounts[key]}
                  </span>
                </div>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}
