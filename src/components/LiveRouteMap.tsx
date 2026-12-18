import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowUpRight,
  CarFront,
  CheckCircle2,
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  RotateCcw,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getStopCoordinates,
  StopCoordinate,
} from '../data/stopCoordinates';
import { Car, CarValidation, Guest } from '../types/convoy';
import { CAR_ACCENTS } from './CarCard';

export interface VenueLocation {
  lat: number;
  lng: number;
  source: 'default' | 'gps';
  accuracy?: number;
  areaName?: string;
  flyNonce?: number;
}

interface LiveRouteMapProps {
  carEvaluations: Array<{
    car: Car;
    assigned: Guest[];
    validation: CarValidation;
  }>;
  availableStops: string[];
  highlightedStop: string | null;
  eventName: string;
  venueLocation: VenueLocation;
  isLocating: boolean;
  locationNotice: string | null;
  onRequestLocation: () => void;
  onSelectStop: (stop: string | null) => void;
  onViewStopInConvoy: (stop: string) => void;
  onCycleStatus: (carId: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function LiveRouteMap({
  carEvaluations,
  availableStops,
  highlightedStop,
  eventName,
  venueLocation,
  isLocating,
  locationNotice,
  onRequestLocation,
  onSelectStop,
  onViewStopInConvoy,
  onCycleStatus,
}: LiveRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const stopMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const lastFlyNonceRef = useRef<number>(venueLocation.flyNonce ?? 0);
  const pendingPopupStopRef = useRef<string | null>(null);

  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;
  const onViewStopInConvoyRef = useRef(onViewStopInConvoy);
  onViewStopInConvoyRef.current = onViewStopInConvoy;

  const [zoomLevel, setZoomLevel] = useState(12);

  const stopCoords = useMemo(
    () =>
      getStopCoordinates(
        availableStops,
        venueLocation.lat,
        venueLocation.lng
      ),
    [availableStops, venueLocation.lat, venueLocation.lng]
  );

  const stopSummaries = useMemo(() => {
    return stopCoords.map((coord) => {
      const carsForStop = carEvaluations
        .map((item, idx) => ({ ...item, idx }))
        .filter(
          ({ car, validation }) =>
            car.status !== 'Disabled' &&
            validation.distinctStops.includes(coord.stop)
        );
      const guestCount = carsForStop.reduce(
        (sum, item) =>
          sum +
          item.assigned.filter((g) => g.dropStop === coord.stop).length,
        0
      );
      return {
        ...coord,
        carsForStop,
        guestCount,
      };
    });
  }, [stopCoords, carEvaluations]);

  // Initialize Leaflet map instance once on mount
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [venueLocation.lat, venueLocation.lng],
      zoom: venueLocation.source === 'gps' ? 13 : 12,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;
    setZoomLevel(map.getZoom());

    const handleZoom = () => {
      setZoomLevel(map.getZoom());
    };
    map.on('zoomend', handleZoom);

    // Ensure proper tile sizing after tab mount
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 80);

    return () => {
      window.clearTimeout(resizeTimer);
      map.off('zoomend', handleZoom);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      stopMarkersRef.current.clear();
    };
  }, []);

  // Fly smoothly to user's live GPS coordinates whenever Use My Location updates flyNonce
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const nonce = venueLocation.flyNonce ?? 0;
    if (nonce > 0 && nonce !== lastFlyNonceRef.current) {
      lastFlyNonceRef.current = nonce;
      map.flyTo([venueLocation.lat, venueLocation.lng], 13, {
        duration: 1.1,
      });
    }
  }, [venueLocation.lat, venueLocation.lng, venueLocation.flyNonce]);

  // Render Venue Hub marker, dashed #C86420 routes, and interactive Drop Stop pins
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    stopMarkersRef.current.clear();

    // 1. Dashed Terracotta (#C86420) Route Lines from Venue Hub -> Each Drop Stop
    stopSummaries.forEach((item) => {
      const isDimmed =
        highlightedStop !== null && highlightedStop !== item.stop;
      const hasCars = item.carsForStop.length > 0;

      // Soft warm halo underneath
      L.polyline(
        [
          [venueLocation.lat, venueLocation.lng],
          [item.lat, item.lng],
        ],
        {
          color: '#C86420',
          weight: isDimmed ? 3 : 7,
          opacity: isDimmed ? 0.06 : hasCars ? 0.14 : 0.06,
          lineCap: 'round',
          interactive: false,
        }
      ).addTo(group);

      // Crisp dashed terracotta line
      const line = L.polyline(
        [
          [venueLocation.lat, venueLocation.lng],
          [item.lat, item.lng],
        ],
        {
          color: '#C86420',
          weight: isDimmed ? 2 : hasCars ? 3.2 : 2,
          opacity: isDimmed ? 0.25 : hasCars ? 0.92 : 0.45,
          dashArray: '8 6',
          lineCap: 'round',
        }
      ).addTo(group);

      line.on('click', () => {
        onSelectStopRef.current(
          highlightedStop === item.stop ? null : item.stop
        );
      });
    });

    // 2. Pulsing Espresso / Terracotta Venue Pickup Hub Marker
    const hubTitle =
      venueLocation.source === 'gps'
        ? 'Venue Pickup Hub (You)'
        : 'Venue Pickup Hub';
    const hubSubtitle = venueLocation.areaName
      ? `${hubTitle} · ${venueLocation.areaName}`
      : hubTitle;

    const hubIcon = L.divIcon({
      className: '',
      iconSize: [210, 56],
      iconAnchor: [105, 36],
      popupAnchor: [0, -30],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
          <div style="background:#2A1F1A;color:#FFFFFF;border:1.5px solid #C86420;border-radius:9999px;padding:3px 10px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(42,31,26,0.22);margin-bottom:5px;">
            ${escapeHtml(hubSubtitle)}
          </div>
          <div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
            <span class="venue-marker-pulse" style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(200,100,32,0.35);border:1.5px solid #C86420;"></span>
            <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#2A1F1A;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(42,31,26,0.35);display:flex;align-items:center;justify-content:center;">
              <span style="width:5px;height:5px;border-radius:9999px;background:#C86420;"></span>
            </span>
          </div>
        </div>
      `,
    });

    const hubMarker = L.marker([venueLocation.lat, venueLocation.lng], {
      icon: hubIcon,
      zIndexOffset: 500,
    }).addTo(group);

    hubMarker.bindPopup(
      `
      <div style="min-width:190px;">
        <div style="font-size:13px;font-weight:700;color:#2A1F1A;">${escapeHtml(
          hubTitle
        )}</div>
        ${
          venueLocation.areaName
            ? `<div style="font-size:11px;color:#C86420;font-weight:600;margin-top:2px;">${escapeHtml(
                venueLocation.areaName
              )}</div>`
            : ''
        }
        <div style="font-size:11px;color:#786A5F;margin-top:4px;font-family:var(--font-mono);">
          ${venueLocation.lat.toFixed(4)}, ${venueLocation.lng.toFixed(4)}
        </div>
      </div>
      `,
      { className: 'chaloghar-leaflet-popup' }
    );

    // 3. Interactive Drop Stop Pins with Clean Popups
    stopSummaries.forEach((item) => {
      const isSelected = highlightedStop === item.stop;
      const isDimmed =
        highlightedStop !== null && highlightedStop !== item.stop;

      const pinBg = isSelected ? '#2A1F1A' : '#C86420';
      const cardBg = isSelected ? '#C86420' : '#FFFFFF';
      const cardBorder = isSelected ? '#C86420' : '#EADFD5';
      const cardTitle = isSelected ? '#FFFFFF' : '#2A1F1A';
      const cardMeta = isSelected ? '#FCEEE3' : '#786A5F';

      const stopIcon = L.divIcon({
        className: '',
        iconSize: [164, 62],
        iconAnchor: [82, 12],
        popupAnchor: [0, -10],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;opacity:${
            isDimmed ? 0.45 : 1
          };transition:opacity 180ms ease;cursor:pointer;">
            <div style="width:22px;height:22px;border-radius:9999px;background:${pinBg};border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(42,31,26,0.28);display:flex;align-items:center;justify-content:center;">
              <span style="width:6px;height:6px;border-radius:9999px;background:#FFFFFF;"></span>
            </div>
            <div style="margin-top:4px;background:${cardBg};border:1px solid ${cardBorder};border-radius:9999px;padding:3px 10px;text-align:center;box-shadow:0 3px 10px rgba(42,31,26,0.1);white-space:nowrap;">
              <div style="font-size:11px;font-weight:700;color:${cardTitle};line-height:1.2;">${escapeHtml(
                item.stop
              )}</div>
              <div style="font-size:9.5px;color:${cardMeta};line-height:1.2;">${
                item.carsForStop.length
              } ${item.carsForStop.length === 1 ? 'car' : 'cars'} · ${
                item.km
              } km · ~${item.etaMin}m</div>
            </div>
          </div>
        `,
      });

      const marker = L.marker([item.lat, item.lng], {
        icon: stopIcon,
        zIndexOffset: isSelected ? 400 : 200,
      }).addTo(group);

      const carsHtml =
        item.carsForStop.length === 0
          ? `<div style="font-size:11px;color:#786A5F;padding:6px 0;">No active cars heading here yet.</div>`
          : item.carsForStop
              .map(({ car, assigned }) => {
                const count = assigned.filter(
                  (g) => g.dropStop === item.stop
                ).length;
                const gateLabel = car.gateLandmark?.trim()
                  ? `${car.gate} · ${car.gateLandmark.trim()}`
                  : car.gate;
                const badgeStyle =
                  car.status === 'Reached Safely'
                    ? 'background:#DCFCE7;color:#166534;'
                    : 'background:#FCEEE3;color:#9A4712;';
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:10px;background:#FAF4EE;border:1px solid #EADFD5;font-size:11px;">
                    <div style="min-width:0;">
                      <div style="font-weight:700;color:#2A1F1A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                        car.label
                      )} · ${escapeHtml(car.name)} · PIN ${escapeHtml(
                  car.boardingPin
                )}</div>
                      <div style="font-size:10px;color:#786A5F;">${escapeHtml(
                        car.driver
                      )} · ${escapeHtml(gateLabel)} · ${count} ${
                  count === 1 ? 'guest' : 'guests'
                }</div>
                    </div>
                    <span style="flex-shrink:0;border-radius:9999px;padding:2px 7px;font-size:10px;font-weight:600;${badgeStyle}">${escapeHtml(
                      car.status
                    )}</span>
                  </div>
                `;
              })
              .join('');

      const popupHtml = `
        <div style="min-width:225px;max-width:265px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:13.5px;font-weight:700;color:#2A1F1A;">${escapeHtml(
              item.stop
            )}</span>
            <span style="font-size:10.5px;font-weight:600;color:#C86420;background:#FCEEE3;padding:2px 8px;border-radius:9999px;white-space:nowrap;">${
              item.km
            } km · ~${item.etaMin} min</span>
          </div>
          <div style="font-size:11px;color:#786A5F;margin-top:3px;margin-bottom:8px;">
            From ${escapeHtml(hubTitle)} · ${item.guestCount} ${
        item.guestCount === 1 ? 'guest' : 'guests'
      }
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${carsHtml}
          </div>
          <button
            type="button"
            data-inspect-stop="${escapeHtml(item.stop)}"
            style="margin-top:9px;width:100%;border:none;border-radius:9999px;background:#C86420;color:#FFFFFF;font-size:11px;font-weight:700;padding:6px 10px;cursor:pointer;"
          >
            Highlight &amp; Inspect in Convoy →
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml, { className: 'chaloghar-leaflet-popup' });

      marker.on('click', () => {
        pendingPopupStopRef.current = item.stop;
        onSelectStopRef.current(item.stop);
      });

      marker.on('popupopen', () => {
        const popupEl = marker.getPopup()?.getElement();
        const btn = popupEl?.querySelector<HTMLButtonElement>(
          '[data-inspect-stop]'
        );
        if (btn) {
          btn.onclick = () => {
            onViewStopInConvoyRef.current(item.stop);
          };
        }
      });

      stopMarkersRef.current.set(item.stop, marker);

      if (pendingPopupStopRef.current === item.stop) {
        pendingPopupStopRef.current = null;
        marker.openPopup();
      }
    });
  }, [stopSummaries, venueLocation, highlightedStop]);

  // Open popup when a stop is selected from the sidebar
  const handleSelectStopAndFocus = (stop: string | null) => {
    pendingPopupStopRef.current = stop;
    onSelectStop(stop);
    if (!stop || !mapRef.current) return;
    const marker = stopMarkersRef.current.get(stop);
    if (marker) {
      mapRef.current.panTo(marker.getLatLng(), { animate: true });
      if (highlightedStop === stop) {
        pendingPopupStopRef.current = null;
        marker.openPopup();
      }
    }
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleResetView = () => {
    mapRef.current?.flyTo([venueLocation.lat, venueLocation.lng], 13, {
      duration: 0.75,
    });
  };

  return (
    <section
      aria-label="Live Convoy Route Map"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch"
    >
      {/* Interactive OpenStreetMap Leaflet Panel */}
      <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] shadow-sm">
        {/* Map Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EADFD5] px-5 py-4 bg-[#F4EBE1]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-[#2A1F1A] truncate">
                Live Convoy Route Map
              </h2>
              <p className="text-xs text-[#786A5F] truncate">
                {eventName} pickup hub
                {venueLocation.areaName ? ` (${venueLocation.areaName})` : ''} ·
                Click any stop pin for distance, ETA &amp; cars
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRequestLocation}
              disabled={isLocating}
              className="group inline-flex items-center gap-2 rounded-full bg-[#C86420] px-4 py-2 text-xs font-semibold text-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md cursor-pointer disabled:opacity-60"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFFFFF]" />
              ) : (
                <Crosshair className="h-3.5 w-3.5 text-[#FFFFFF] transition-transform duration-200 group-hover:scale-110" />
              )}
              {isLocating ? 'Locating...' : 'Use My Location'}
            </button>

            <div className="inline-flex items-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] p-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom out map"
                title="Zoom out"
                className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Center on Venue Pickup Hub"
                title="Center on Venue Pickup Hub"
                className="px-2 font-mono text-[11px] font-semibold text-[#2A1F1A] cursor-pointer"
              >
                z{zoomLevel}
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in map"
                title="Zoom in"
                className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Location Notice Bar */}
        {locationNotice && (
          <div className="flex items-center justify-between gap-2 border-b border-[#EADFD5] bg-[#FAF4EE] px-5 py-2 text-xs text-[#2A1F1A]">
            <span className="truncate">{locationNotice}</span>
            <span className="font-mono text-[11px] text-[#786A5F] shrink-0 tabular-nums">
              {venueLocation.lat.toFixed(4)}, {venueLocation.lng.toFixed(4)}
            </span>
          </div>
        )}

        {/* Real Interactive Leaflet OpenStreetMap Canvas */}
        <div className="relative flex-1 p-3.5 bg-[#FFFFFF]">
          <div
            ref={mapContainerRef}
            role="region"
            aria-label="Interactive OpenStreetMap convoy route map"
            className="chaloghar-leaflet-container h-[400px] sm:h-[465px] w-full rounded-2xl overflow-hidden border border-[#EADFD5]"
          />

          {/* Bottom-Left Map Legend */}
          <div className="pointer-events-none absolute bottom-6 left-6 z-[400] flex flex-wrap items-center gap-3 rounded-full border border-[#EADFD5] bg-[#FFFFFF]/95 px-4 py-2 text-[11px] text-[#2A1F1A] shadow-sm">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2A1F1A] ring-2 ring-[#C86420]/40" />
              {venueLocation.source === 'gps'
                ? 'Venue Pickup Hub (You)'
                : 'Venue Hub'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C86420]" />
              Drop Stop
            </span>
            {highlightedStop && (
              <button
                type="button"
                onClick={() => handleSelectStopAndFocus(null)}
                className="pointer-events-auto inline-flex items-center gap-1 font-semibold text-[#C86420] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Show All Routes
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Right Sidebar: Cars Heading to Each Stop */}
      <aside
        aria-label="Cars by Drop Stop"
        className="lg:col-span-4 flex flex-col rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[#2A1F1A]">
              Stops &amp; Dispatched Cars
            </h3>
            <p className="text-xs text-[#786A5F]">
              {highlightedStop
                ? `Showing routes for ${highlightedStop}`
                : 'Select a stop to isolate convoy routes'}
            </p>
          </div>
          {highlightedStop && (
            <button
              type="button"
              onClick={() => handleSelectStopAndFocus(null)}
              className="rounded-full border border-[#C86420] bg-[#C86420] px-3 py-1 text-xs font-semibold text-[#FFFFFF] hover:bg-[#B05315] cursor-pointer"
            >
              All
            </button>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto max-h-[500px] pr-1">
          {stopSummaries.map((item) => {
            const isSelected = highlightedStop === item.stop;
            return (
              <div
                key={item.stop}
                className={`rounded-2xl border p-3.5 transition-all duration-200 ${
                  isSelected
                    ? 'border-[#C86420] bg-[#FCEEE3]/30 shadow-xs'
                    : 'border-[#EADFD5] bg-[#FFFFFF] hover:border-[#C86420]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectStopAndFocus(isSelected ? null : item.stop)
                    }
                    className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? 'bg-[#C86420] text-[#FFFFFF]'
                          : 'bg-[#FCEEE3] text-[#C86420]'
                      }`}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-semibold text-sm text-[#2A1F1A] truncate">
                      {item.stop}
                    </span>
                  </button>
                  <span className="font-mono text-[11px] text-[#786A5F] shrink-0 tabular-nums">
                    {item.km} km · ~{item.etaMin}m
                  </span>
                </div>

                {item.carsForStop.length === 0 ? (
                  <p className="mt-2 text-xs text-[#786A5F]">
                    No active cars routed here yet.
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-1.5">
                    {item.carsForStop.map(({ car, assigned, idx }) => {
                      const accent = CAR_ACCENTS[idx % CAR_ACCENTS.length];
                      const stopGuestsCount = assigned.filter(
                        (g) => g.dropStop === item.stop
                      ).length;

                      return (
                        <div
                          key={`${item.stop}-${car.id}`}
                          className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs ${
                            isSelected
                              ? 'border-[#C86420]/50 bg-[#FFFFFF]'
                              : 'border-[#EADFD5] bg-[#FAF4EE]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: accent.hex }}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#2A1F1A] truncate">
                                {car.label} · {car.name}
                              </p>
                              <p className="text-[11px] text-[#786A5F] truncate">
                                {car.driver} · {car.gate} ·{' '}
                                <span className="inline-flex items-center gap-0.5">
                                  <Users className="inline h-3 w-3 text-[#C86420]" />{' '}
                                  {stopGuestsCount}
                                </span>
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onCycleStatus(car.id)}
                            title="Click to flip car status"
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                              car.status === 'Reached Safely'
                                ? 'bg-[#15803D] text-[#FFFFFF]'
                                : car.status === 'Departed'
                                ? 'bg-[#2A1F1A] text-[#FFFFFF]'
                                : car.status === 'Boarding'
                                ? 'bg-[#F5E6D3] text-[#8A5A2B]'
                                : 'bg-[#C86420] text-[#FFFFFF]'
                            }`}
                          >
                            {car.status === 'Departed' && (
                              <Navigation className="inline h-2.5 w-2.5 mr-1 text-[#FCEEE3]" />
                            )}
                            {(car.status === 'Ready' ||
                              car.status === 'Reached Safely') && (
                              <CheckCircle2 className="inline h-2.5 w-2.5 mr-1 text-[#FFFFFF]" />
                            )}
                            {car.status}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onViewStopInConvoy(item.stop)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2A1F1A] hover:text-[#C86420] cursor-pointer"
                  >
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                      <CarFront className="h-2.5 w-2.5" />
                    </span>
                    Inspect Cars in Convoy
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </section>
  );
}
