import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CarFront,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { getCarPhotoUrl } from '../data/carPhotos';
import {
  buildGoogleMapsRouteUrl,
  getStopCoordinates,
} from '../data/stopCoordinates';
import {
  buildWhatsAppSendUrl,
  formatWhatsAppSlip,
  validateCar,
} from '../solver/convoySolver';
import { Car, CarValidation, Guest } from '../types/convoy';
import { GuestChip } from './GuestChip';

interface CarCardProps {
  car: Car;
  accentIndex: number;
  guests: Guest[];
  validation: CarValidation;
  movedGuestSet: Set<string>;
  boardedGuestSet: Set<string>;
  guestById: Map<string, Guest>;
  highlightedStop: string | null;
  wasRecentlyAffected: boolean;
  isHeavyFog: boolean;
  eventName: string;
  venueLocation: { lat: number; lng: number };
  draggedGuest: { guest: Guest; sourceCarId: string | null } | null;
  onEditGuest: (guest: Guest, carId: string) => void;
  onEditCar: (car: Car) => void;
  onCycleStatus: (carId: string) => void;
  onOpenSos: (carId: string) => void;
  onToggleBoarded: (guestId: string) => void;
  onSetCarBoardedAll: (guestIds: string[], boarded: boolean) => void;
  onDragStartGuest: (guestId: string, sourceCarId: string) => void;
  onDragEndGuest: () => void;
  onDropGuestOnCar: (targetCarId: string) => void;
}

export const CAR_ACCENTS = [
  {
    name: 'Burnt Terracotta',
    hex: '#C86420',
  },
  {
    name: 'Warm Caramel',
    hex: '#D48042',
  },
  {
    name: 'Amber Spice',
    hex: '#9A4712',
  },
] as const;

export function CarCard({
  car,
  accentIndex,
  guests,
  validation,
  movedGuestSet,
  boardedGuestSet,
  guestById,
  highlightedStop,
  wasRecentlyAffected,
  isHeavyFog,
  eventName,
  venueLocation,
  draggedGuest,
  onEditGuest,
  onEditCar,
  onCycleStatus,
  onOpenSos,
  onToggleBoarded,
  onSetCarBoardedAll,
  onDragStartGuest,
  onDragEndGuest,
  onDropGuestOnCar,
}: CarCardProps) {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const dragCounterRef = useRef(0);

  const photoUrl = getCarPhotoUrl(car);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!draggedGuest) {
      dragCounterRef.current = 0;
      setIsDragOver(false);
    }
  }, [draggedGuest]);

  const isDisabled = car.status === 'Disabled';
  const isDeparted = car.status === 'Departed';
  const isReachedSafely = car.status === 'Reached Safely';
  const isBoarding = car.status === 'Boarding';
  const isCarLocked = isDisabled || isDeparted || isReachedSafely;

  const isConvoyA =
    isHeavyFog &&
    !isDisabled &&
    (validation.distinctStops.includes('Airport') ||
      validation.distinctStops.includes('Railway Station'));

  const accent = CAR_ACCENTS[accentIndex % CAR_ACCENTS.length];

  const seatPct =
    car.seatCapacity > 0
      ? Math.min(100, Math.round((validation.seatsUsed / car.seatCapacity) * 100))
      : 0;
  const luggagePct =
    car.trunkCapacity > 0
      ? Math.min(
          100,
          Math.round((validation.luggageUsed / car.trunkCapacity) * 100)
        )
      : validation.luggageUsed > 0
      ? 100
      : 0;

  const seatsOver = validation.seatsUsed > car.seatCapacity;
  const luggageOver = validation.luggageUsed > car.trunkCapacity;

  const stopCoords = useMemo(() => {
    return getStopCoordinates(
      validation.distinctStops,
      venueLocation.lat,
      venueLocation.lng
    );
  }, [validation.distinctStops, venueLocation.lat, venueLocation.lng]);

  const routeSummary = useMemo(() => {
    if (stopCoords.length === 0) return null;
    return stopCoords.reduce(
      (furthest, cur) => (cur.km > furthest.km ? cur : furthest),
      stopCoords[0]
    );
  }, [stopCoords]);

  const mapsUrl = useMemo(() => {
    if (isDisabled || validation.distinctStops.length === 0) return null;
    return buildGoogleMapsRouteUrl(
      venueLocation.lat,
      venueLocation.lng,
      validation.distinctStops
    );
  }, [isDisabled, venueLocation.lat, venueLocation.lng, validation.distinctStops]);

  const slipText = formatWhatsAppSlip(
    car,
    guests,
    validation,
    eventName,
    mapsUrl
  );
  const whatsappUrl = buildWhatsAppSendUrl(slipText, car.driverPhone);

  const boardedCount = useMemo(
    () => guests.filter((g) => boardedGuestSet.has(g.id)).length,
    [guests, boardedGuestSet]
  );
  const allBoarded = guests.length > 0 && boardedCount === guests.length;

  const canShowDropPreview =
    isDragOver &&
    draggedGuest !== null &&
    draggedGuest.sourceCarId !== car.id;

  const dropPreview = useMemo(() => {
    if (!canShowDropPreview || !draggedGuest) return null;
    if (isDisabled || isDeparted || isReachedSafely) {
      return {
        canDrop: false,
        isValid: false,
        headline: `Cannot drop here — ${car.label} is ${car.status}`,
        detail: isDisabled
          ? 'Car is disabled due to maintenance.'
          : isReachedSafely
          ? 'Car has already reached safely.'
          : 'Car has already departed.',
      };
    }

    const simulated = validateCar(car, [...guests, draggedGuest.guest]);
    if (simulated.isValid) {
      return {
        canDrop: true,
        isValid: true,
        headline: `Drop ${draggedGuest.guest.name} into ${car.label} · 0 Conflicts`,
        detail: `Preview: Seats ${simulated.seatsUsed}/${car.seatCapacity} · Trunk ${simulated.luggageUsed}/${car.trunkCapacity}`,
      };
    }

    return {
      canDrop: true,
      isValid: false,
      headline: `Conflict preview: ${simulated.conflicts
        .map((c) => c.message)
        .join(' · ')}`,
      detail: `Dropping ${draggedGuest.guest.name} here will trigger a rule conflict.`,
    };
  }, [
    canShowDropPreview,
    draggedGuest,
    isDisabled,
    isDeparted,
    isReachedSafely,
    car,
    guests,
  ]);

  const handleCopySlip = async () => {
    try {
      await navigator.clipboard.writeText(slipText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = slipText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const driverAndPickupLine = car.gateLandmark?.trim()
    ? `${car.driver} • ${car.gate} (${car.gateLandmark.trim()})`
    : `${car.driver} • ${car.gate}`;

  return (
    <article
      onDragEnter={(e) => {
        if (!draggedGuest || draggedGuest.sourceCarId === car.id) return;
        e.preventDefault();
        dragCounterRef.current += 1;
        setIsDragOver(true);
      }}
      onDragOver={(e) => {
        if (!draggedGuest || draggedGuest.sourceCarId === car.id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = isCarLocked ? 'none' : 'move';
      }}
      onDragLeave={() => {
        if (!draggedGuest || draggedGuest.sourceCarId === car.id) return;
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragCounterRef.current = 0;
        setIsDragOver(false);
        if (!draggedGuest || draggedGuest.sourceCarId === car.id) return;
        onDropGuestOnCar(car.id);
      }}
      className={`group/card flex h-full flex-col justify-between overflow-hidden rounded-3xl border bg-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        dropPreview
          ? dropPreview.isValid
            ? 'border-2 border-dashed border-[#C86420] bg-[#FCEEE3]/20 ring-2 ring-[#C86420]/20'
            : 'border-2 border-dashed border-[#B84A39] bg-[#FBEAE8]/25 ring-2 ring-[#B84A39]/20'
          : isDisabled
          ? 'border-[#EADFD5] opacity-95'
          : wasRecentlyAffected
          ? 'border-[#C86420]'
          : 'border-[#EADFD5]'
      }`}
    >
      {/* 4px Warm Terracotta / Caramel Top Accent Stripe */}
      <div
        aria-hidden="true"
        className="h-1 w-full shrink-0"
        style={{ backgroundColor: accent.hex }}
      />

      {/* Card Header: 1 Clean Top Row (Car + PIN + optional Convoy A | Status + SOS icon + Edit icon) */}
      <div className="px-6 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-mono text-xs font-bold text-[#2A1F1A] whitespace-nowrap">
              {car.label}
            </span>
            <span
              title="4-Digit Boarding PIN"
              className="inline-flex items-center rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-2 py-0.5 font-mono text-[11px] font-bold text-[#9A4712] whitespace-nowrap"
            >
              PIN: {car.boardingPin}
            </span>
            {isConvoyA && (
              <span
                title="Heavy Fog Convoy A (Airport & Railway Station)"
                className="inline-flex items-center rounded-full border border-[#F59E0B]/40 bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E] whitespace-nowrap"
              >
                Convoy A
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isDisabled ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#B84A39]">
                <Wrench className="h-3.5 w-3.5 text-[#B84A39]" />
                Disabled
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onCycleStatus(car.id)}
                title={
                  isReachedSafely
                    ? 'Reached Safely. Click to reset to Ready'
                    : isDeparted
                    ? 'Departed. Click to mark Reached Safely'
                    : isBoarding
                    ? 'Boarding now. Click to mark Departed'
                    : 'Ready. Click to mark Boarding'
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
                  isReachedSafely
                    ? 'bg-[#15803D] text-[#FFFFFF] hover:bg-[#166534]'
                    : isDeparted
                    ? 'bg-[#2A1F1A] text-[#FFFFFF] hover:bg-[#3A2C25]'
                    : isBoarding
                    ? 'bg-[#F5E6D3] text-[#8A5A2B] hover:bg-[#EEDAC1]'
                    : 'bg-[#C86420] text-[#FFFFFF] hover:bg-[#B05315]'
                }`}
              >
                {isReachedSafely ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FFFFFF]" />
                    Reached Safely
                  </>
                ) : isDeparted ? (
                  <>
                    <Navigation className="h-3.5 w-3.5 text-[#FCEEE3]" />
                    Departed
                  </>
                ) : isBoarding ? (
                  <>
                    <span className="h-2 w-2 rounded-full bg-[#8A5A2B]" />
                    Boarding
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#FFFFFF]" />
                    Ready
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenSos(car.id)}
              title={`SOS & Emergency Details for ${car.label}`}
              aria-label={`SOS for ${car.label}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#DC2626] text-[#FFFFFF] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B91C1C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onEditCar(car)}
              aria-label={`Edit ${car.label}`}
              title={`Edit ${car.label}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#C86420] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Warm Studio Vehicle Photo Header */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#EADFD5]/80 bg-[#F4EBE1]">
          {!imgError ? (
            <img
              src={photoUrl}
              alt={`${car.name} (${car.label})`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`h-28 w-full object-cover rounded-xl bg-[#F4EBE1] transition-transform duration-500 group-hover/card:scale-105 ${
                isDisabled
                  ? 'opacity-40'
                  : isDeparted || isReachedSafely
                  ? 'opacity-85'
                  : 'opacity-100'
              }`}
            />
          ) : (
            <div className="flex h-28 w-full items-center justify-center rounded-xl bg-[#F4EBE1]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
                <CarFront className="h-6 w-6" />
              </div>
            </div>
          )}
        </div>

        {/* Car Name + Single Combined Driver & Gate Landmark Line */}
        <div className="mt-4">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#2A1F1A] truncate">
            {car.name}
          </h3>
          <p
            className="mt-0.5 text-xs text-[#786A5F] truncate"
            title={driverAndPickupLine}
          >
            {driverAndPickupLine}
          </p>
        </div>
      </div>

      {/* Card Body with Generous p-6 Horizontal Padding */}
      <div className="flex-1 px-6 pb-6 pt-4">
        {/* Clean Capacity Bars */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-3.5">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2A1F1A]">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Users className="h-3 w-3" />
                </span>
                Seats
              </span>
              <span
                className={`font-mono font-bold tabular-nums text-[#2A1F1A] ${
                  seatsOver ? 'text-[#B84A39] underline decoration-dashed' : ''
                }`}
              >
                {validation.seatsUsed}/{car.seatCapacity}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EADFD5]">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  isDisabled
                    ? 'bg-[#D8CCC0]'
                    : seatsOver
                    ? 'bg-[#B84A39]'
                    : 'bg-[#C86420]'
                }`}
                style={{ width: `${isDisabled ? 0 : seatPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2A1F1A]">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Briefcase className="h-3 w-3" />
                </span>
                Trunk
              </span>
              <span
                className={`font-mono font-bold tabular-nums text-[#2A1F1A] ${
                  luggageOver ? 'text-[#B84A39] underline decoration-dashed' : ''
                }`}
              >
                {validation.luggageUsed}/{car.trunkCapacity}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EADFD5]">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  isDisabled
                    ? 'bg-[#D8CCC0]'
                    : luggageOver
                    ? 'bg-[#B84A39]'
                    : 'bg-[#C86420]'
                }`}
                style={{ width: `${isDisabled ? 0 : luggagePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Drop Stops Row */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#786A5F] mr-1">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
              <MapPin className="h-3 w-3" />
            </span>
            Stops:
          </span>
          {isDisabled ? (
            <span className="text-xs text-[#786A5F]">
              Out of service — guests reassigned
            </span>
          ) : validation.distinctStops.length === 0 ? (
            <span className="text-xs text-[#786A5F]">No stops assigned</span>
          ) : (
            validation.distinctStops.map((stop) => {
              const isHighlighted = highlightedStop === stop;
              return (
                <span
                  key={stop}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    isHighlighted
                      ? 'border-[#C86420] bg-[#C86420] text-[#FFFFFF]'
                      : 'border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A]'
                  }`}
                >
                  {isHighlighted && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#FCEEE3]"
                    />
                  )}
                  <span>{stop}</span>
                </span>
              );
            })
          )}
        </div>

        {/* Rule Conflict Warning (if any) */}
        {!isDisabled && !validation.isValid && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-2xl border border-[#B84A39]/30 bg-[#FBEAE8] px-3 py-2 text-xs font-semibold text-[#B84A39]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {validation.conflicts.map((c) => c.message).join(' · ')}
            </span>
          </div>
        )}

        {/* Live Drag-and-Drop Conflict Preview Banner */}
        {dropPreview && (
          <div
            role="status"
            className={`mt-3 rounded-2xl border px-3.5 py-2.5 text-xs ${
              dropPreview.isValid
                ? 'border-[#C86420]/40 bg-[#FCEEE3] text-[#9A4712]'
                : 'border-[#B84A39]/40 bg-[#FBEAE8] text-[#B84A39]'
            }`}
          >
            <p className="font-semibold flex items-center gap-1.5">
              {dropPreview.isValid ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{dropPreview.headline}</span>
            </p>
            <p className="mt-0.5 text-[11px] opacity-90">{dropPreview.detail}</p>
          </div>
        )}

        {/* Boarding Checklist Summary Header */}
        {!isDisabled && guests.length > 0 && (
          <div className="mt-4 flex items-center justify-between gap-2 px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#786A5F]">
              <ClipboardCheck className="h-3.5 w-3.5 text-[#C86420]" />
              Boarding ({boardedCount}/{guests.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onSetCarBoardedAll(
                  guests.map((g) => g.id),
                  !allBoarded
                )
              }
              className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#C86420] hover:bg-[#FCEEE3] cursor-pointer transition-colors"
            >
              {allBoarded ? 'Uncheck all' : 'Mark all boarded'}
            </button>
          </div>
        )}

        {/* Passenger List */}
        <div className="mt-2.5 space-y-2">
          {isDisabled ? (
            <div className="rounded-2xl border border-dashed border-[#EADFD5] bg-[#FAF4EE] px-4 py-6 text-center text-xs text-[#786A5F]">
              Flat tire reported on {car.label}. All passengers have been moved to active vehicles.
            </div>
          ) : guests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#EADFD5] bg-[#FAF4EE] px-4 py-6 text-center text-xs text-[#786A5F]">
              {draggedGuest && draggedGuest.sourceCarId !== car.id
                ? `Drop ${draggedGuest.guest.name} here to assign to ${car.label}.`
                : 'No passengers assigned to this car.'}
            </div>
          ) : (
            guests.map((guest) => (
              <GuestChip
                key={guest.id}
                guest={guest}
                carId={car.id}
                isMoved={movedGuestSet.has(guest.id)}
                isBoarded={boardedGuestSet.has(guest.id)}
                isCarLocked={isCarLocked}
                guestById={guestById}
                highlightedStop={highlightedStop}
                onEdit={(g) => onEditGuest(g, car.id)}
                onToggleBoarded={onToggleBoarded}
                onDragStartGuest={onDragStartGuest}
                onDragEndGuest={onDragEndGuest}
              />
            ))
          )}
        </div>
      </div>

      {/* Card Footer: 1 Clean Action Row (Left: Route ETA & km | Right: Icon-only Copy + WhatsApp) */}
      <div className="flex items-center justify-between gap-3 border-t border-[#EADFD5] px-6 py-4 bg-[#FFFFFF]">
        <div className="min-w-0">
          {isDisabled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B84A39]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Offline
            </span>
          ) : routeSummary && mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open ${car.label} route in Google Maps (${validation.distinctStops.join(' → ')})`}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#786A5F] hover:text-[#C86420] transition-colors whitespace-nowrap truncate"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C86420]" />
              <span>
                ~{routeSummary.etaMin} min • {routeSummary.km} km
              </span>
            </a>
          ) : routeSummary ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#786A5F] whitespace-nowrap">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C86420]" />
              <span>
                ~{routeSummary.etaMin} min • {routeSummary.km} km
              </span>
            </span>
          ) : (
            <span className="text-xs text-[#786A5F]">No stops assigned</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySlip}
            aria-label={copied ? 'Copied departure slip' : 'Copy departure slip'}
            title={copied ? 'Copied!' : 'Copy departure slip'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
              copied
                ? 'border-[#C86420] bg-[#FCEEE3] text-[#C86420]'
                : 'border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#C86420]'
            }`}
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={
              car.driverPhone
                ? `Send ${car.label} slip directly to ${car.driver} on WhatsApp`
                : `Send ${car.label} slip on WhatsApp`
            }
            aria-label={`Send ${car.label} on WhatsApp`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C86420] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#FFFFFF]" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </article>
  );
}
