import { useMemo, useState } from 'react';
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
import { Car, CarValidation, Guest } from '../types/convoy';
import { CAR_ACCENTS } from './CarCard';

export interface VenueLocation {
  lat: number;
  lng: number;
  source: 'default' | 'gps';
  accuracy?: number;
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

interface StopCoordinate {
  stop: string;
  x: number;
  y: number;
  km: number;
  etaMin: number;
}

const PRESET_STOP_POSITIONS: Record<
  string,
  { x: number; y: number; km: number; etaMin: number }
> = {
  'Hotel Taj': { x: 675, y: 138, km: 4.2, etaMin: 11 },
  'Grand Palace': { x: 215, y: 152, km: 5.1, etaMin: 14 },
  'Railway Station': { x: 228, y: 406, km: 6.4, etaMin: 17 },
  Airport: { x: 710, y: 392, km: 14.8, etaMin: 26 },
};

function getStopCoordinates(stops: string[]): StopCoordinate[] {
  const customStops: string[] = [];
  const results: StopCoordinate[] = [];

  for (const stop of stops) {
    if (PRESET_STOP_POSITIONS[stop]) {
      results.push({ stop, ...PRESET_STOP_POSITIONS[stop] });
    } else {
      customStops.push(stop);
    }
  }

  customStops.forEach((stop, idx) => {
    const angle = ((idx * 67 + 25) * Math.PI) / 180;
    const rx = 250 + (idx % 2) * 45;
    const ry = 148 + (idx % 2) * 24;
    results.push({
      stop,
      x: Math.round(450 + Math.cos(angle) * rx),
      y: Math.round(270 + Math.sin(angle) * ry),
      km: Number((3.8 + idx * 2.1).toFixed(1)),
      etaMin: 10 + idx * 4,
    });
  });

  return results;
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
  const [zoom, setZoom] = useState(1);

  const stopCoords = useMemo(
    () => getStopCoordinates(availableStops),
    [availableStops]
  );

  const coordByStop = useMemo(
    () => new Map(stopCoords.map((s) => [s.stop, s])),
    [stopCoords]
  );

  const venuePoint = useMemo(() => {
    if (venueLocation.source === 'default') {
      return { x: 450, y: 270 };
    }
    // Offset slightly within the central hub based on real GPS fractional coords so the blue pin shifts visibly
    const dx = Math.round((((venueLocation.lng * 1000) % 1) - 0.5) * 44);
    const dy = Math.round((((venueLocation.lat * 1000) % 1) - 0.5) * 32);
    return { x: 450 + dx, y: 270 + dy };
  }, [venueLocation]);

  const routes = useMemo(() => {
    const items: Array<{
      id: string;
      car: Car;
      carIndex: number;
      accentHex: string;
      stop: string;
      passengerCount: number;
      d: string;
      isDimmed: boolean;
    }> = [];

    const pairCounter = new Map<string, number>();

    carEvaluations.forEach(({ car, assigned, validation }, carIndex) => {
      if (car.status === 'Disabled' || validation.distinctStops.length === 0) {
        return;
      }
      const accentHex = CAR_ACCENTS[carIndex % CAR_ACCENTS.length].hex;

      validation.distinctStops.forEach((stop) => {
        const dest = coordByStop.get(stop);
        if (!dest) return;

        const countSoFar = pairCounter.get(stop) || 0;
        pairCounter.set(stop, countSoFar + 1);

        const midX = (venuePoint.x + dest.x) / 2;
        const midY = (venuePoint.y + dest.y) / 2;
        const dx = dest.x - venuePoint.x;
        const dy = dest.y - venuePoint.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const offsetSign = countSoFar % 2 === 0 ? 1 : -1;
        const offsetMag = 24 + Math.floor(countSoFar / 2) * 26;
        const cx = Math.round(midX + nx * offsetSign * offsetMag);
        const cy = Math.round(midY + ny * offsetSign * offsetMag);

        const passengerCount = assigned.filter(
          (g) => g.dropStop === stop
        ).length;

        items.push({
          id: `${car.id}-${stop}`,
          car,
          carIndex,
          accentHex,
          stop,
          passengerCount,
          d: `M ${venuePoint.x} ${venuePoint.y} Q ${cx} ${cy} ${dest.x} ${dest.y}`,
          isDimmed: highlightedStop !== null && highlightedStop !== stop,
        });
      });
    });

    return items;
  }, [carEvaluations, coordByStop, venuePoint, highlightedStop]);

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

  return (
    <section
      aria-label="Live Convoy Route Map"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch"
    >
      {/* Interactive Clean Vector Map Panel */}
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
                {eventName} pickup hub · Click any stop pin to inspect assigned
                cars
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
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out map"
                title="Zoom out"
                className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                title="Reset map zoom"
                className="px-2 font-mono text-[11px] font-semibold text-[#2A1F1A] cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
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

        {/* SVG Clean Warm Cream Interactive Map Canvas */}
        <div className="relative flex-1 min-h-[430px] sm:min-h-[500px] overflow-hidden bg-[#FFFFFF]">
          <svg
            viewBox="0 0 900 540"
            className="h-full w-full select-none"
            role="img"
            aria-label="Interactive convoy route map showing venue and drop stops"
          >
            <defs>
              <radialGradient id="mapBgGlow" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="70%" stopColor="#faf4ee" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#f4ebe1" stopOpacity="0.9" />
              </radialGradient>
            </defs>

            <rect width="900" height="540" fill="url(#mapBgGlow)" />

            <g
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: '450px 270px',
                transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Subtle Urban Grid */}
              {Array.from({ length: 18 }).map((_, i) => (
                <line
                  key={`vx-${i}`}
                  x1={i * 52}
                  y1={0}
                  x2={i * 52}
                  y2={540}
                  stroke="rgba(42,31,26,0.04)"
                  strokeWidth="1"
                />
              ))}
              {Array.from({ length: 11 }).map((_, i) => (
                <line
                  key={`hy-${i}`}
                  x1={0}
                  y1={i * 52}
                  x2={900}
                  y2={i * 52}
                  stroke="rgba(42,31,26,0.04)"
                  strokeWidth="1"
                />
              ))}

              {/* Decorative City River & Arterial Ring Roads */}
              <path
                d="M -20 465 Q 240 420 450 475 T 930 430"
                fill="none"
                stroke="rgba(200,100,32,0.07)"
                strokeWidth="22"
                strokeLinecap="round"
              />
              <ellipse
                cx="450"
                cy="270"
                rx="175"
                ry="112"
                fill="none"
                stroke="rgba(42,31,26,0.1)"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <ellipse
                cx="450"
                cy="270"
                rx="320"
                ry="205"
                fill="none"
                stroke="rgba(42,31,26,0.08)"
                strokeWidth="1.5"
              />
              <path
                d="M 40 80 L 860 455 M 90 455 L 820 95"
                fill="none"
                stroke="rgba(42,31,26,0.06)"
                strokeWidth="2"
              />

              {/* Animated Route Lines from Venue -> Assigned Stops */}
              {routes.map((route) => (
                <g key={route.id} opacity={route.isDimmed ? 0.16 : 0.9}>
                  <path
                    d={route.d}
                    fill="none"
                    stroke={route.accentHex}
                    strokeWidth={route.isDimmed ? 2 : 5}
                    strokeOpacity={0.14}
                    strokeLinecap="round"
                  />
                  <path
                    d={route.d}
                    fill="none"
                    stroke={route.accentHex}
                    strokeWidth={route.isDimmed ? 1.5 : 2.5}
                    strokeDasharray="8 6"
                    strokeLinecap="round"
                    className="route-flow"
                  />
                </g>
              ))}

              {/* Drop Stop Pins */}
              {stopSummaries.map((item) => {
                const isSelected = highlightedStop === item.stop;
                const isDimmed =
                  highlightedStop !== null && highlightedStop !== item.stop;

                return (
                  <g
                    key={item.stop}
                    transform={`translate(${item.x}, ${item.y})`}
                    onClick={() =>
                      onSelectStop(isSelected ? null : item.stop)
                    }
                    className="cursor-pointer"
                    opacity={isDimmed ? 0.45 : 1}
                  >
                    <circle
                      r={isSelected ? 24 : 18}
                      fill={isSelected ? 'rgba(200,100,32,0.22)' : 'rgba(200,100,32,0.12)'}
                      stroke="#C86420"
                      strokeWidth={isSelected ? 2 : 1.25}
                    />
                    <circle
                      r={isSelected ? 11.5 : 9.5}
                      fill={isSelected ? '#2A1F1A' : '#C86420'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <circle
                      r="3.2"
                      fill={isSelected ? '#FCEEE3' : '#FFFFFF'}
                    />

                    {/* Label Card on Map */}
                    <g transform="translate(0, 26)">
                      <rect
                        x="-74"
                        y="0"
                        width="148"
                        height="36"
                        rx="18"
                        fill={isSelected ? '#C86420' : '#FFFFFF'}
                        stroke={isSelected ? '#C86420' : '#EADFD5'}
                        strokeWidth={isSelected ? 1.5 : 1}
                      />
                      <text
                        x="0"
                        y="15"
                        textAnchor="middle"
                        fill={isSelected ? '#FFFFFF' : '#2A1F1A'}
                        fontSize="11.5"
                        fontWeight="700"
                      >
                        {item.stop}
                      </text>
                      <text
                        x="0"
                        y="29"
                        textAnchor="middle"
                        fill={isSelected ? '#FCEEE3' : '#786A5F'}
                        fontSize="9.5"
                      >
                        {item.carsForStop.length}{' '}
                        {item.carsForStop.length === 1 ? 'car' : 'cars'} ·{' '}
                        {item.km} km · ~{item.etaMin}m
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Live Venue / User GPS Hub Pin */}
              <g transform={`translate(${venuePoint.x}, ${venuePoint.y})`}>
                <circle
                  r="28"
                  fill="rgba(42,31,26,0.10)"
                  className="animate-pulse"
                />
                <circle
                  r="14"
                  fill="rgba(42,31,26,0.18)"
                  stroke="#2A1F1A"
                  strokeWidth="1.5"
                />
                <circle
                  r="8"
                  fill="#2A1F1A"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />

                <g transform="translate(0, -38)">
                  <rect
                    x="-64"
                    y="0"
                    width="128"
                    height="26"
                    rx="13"
                    fill="#2A1F1A"
                    stroke="#2A1F1A"
                    strokeWidth="1.4"
                  />
                  <text
                    x="0"
                    y="16.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {venueLocation.source === 'gps'
                      ? 'My Live Location'
                      : 'Venue Pickup Hub'}
                  </text>
                </g>
              </g>
            </g>
          </svg>

          {/* Bottom-Left Map Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-full border border-[#EADFD5] bg-[#FFFFFF]/95 px-4 py-2 text-[11px] text-[#2A1F1A] shadow-sm">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2A1F1A]" />
              Venue Hub
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C86420]" />
              Drop Stop
            </span>
            {highlightedStop && (
              <button
                type="button"
                onClick={() => onSelectStop(null)}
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
              onClick={() => onSelectStop(null)}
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
                      onSelectStop(isSelected ? null : item.stop)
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
                    {item.guestCount} {item.guestCount === 1 ? 'guest' : 'guests'} · ~{item.etaMin}m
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
                          className="flex items-center justify-between gap-2 rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3 py-2 text-xs"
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
                              car.status === 'Departed'
                                ? 'bg-[#2A1F1A] text-[#FFFFFF]'
                                : car.status === 'Boarding'
                                ? 'bg-[#F5E6D3] text-[#8A5A2B]'
                                : 'bg-[#C86420] text-[#FFFFFF]'
                            }`}
                          >
                            {car.status === 'Departed' && (
                              <Navigation className="inline h-2.5 w-2.5 mr-1 text-[#FCEEE3]" />
                            )}
                            {car.status === 'Ready' && (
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
