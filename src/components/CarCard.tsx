import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CarFront,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  Users,
  Wrench,
} from 'lucide-react';
import { getCarPhotoUrl } from '../data/carPhotos';
import { formatWhatsAppSlip } from '../solver/convoySolver';
import { Car, CarValidation, Guest } from '../types/convoy';
import { GuestChip } from './GuestChip';

interface CarCardProps {
  car: Car;
  accentIndex: number;
  guests: Guest[];
  validation: CarValidation;
  movedGuestSet: Set<string>;
  guestById: Map<string, Guest>;
  highlightedStop: string | null;
  wasRecentlyAffected: boolean;
  eventName: string;
  onEditGuest: (guest: Guest, carId: string) => void;
  onEditCar: (car: Car) => void;
  onCycleStatus: (carId: string) => void;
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
  guestById,
  highlightedStop,
  wasRecentlyAffected,
  eventName,
  onEditGuest,
  onEditCar,
  onCycleStatus,
}: CarCardProps) {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  const photoUrl = getCarPhotoUrl(car);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const isDisabled = car.status === 'Disabled';
  const isDeparted = car.status === 'Departed';
  const isBoarding = car.status === 'Boarding';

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

  const slipText = formatWhatsAppSlip(car, guests, validation, eventName);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(slipText)}`;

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

  return (
    <article
      className={`group/card flex h-full flex-col justify-between overflow-hidden rounded-3xl border bg-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isDisabled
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

      {/* Clean Card Header: Car Pill + Status/Edit + Studio Photo + Title */}
      <div className="px-5 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-2.5 py-0.5 font-mono text-xs font-bold text-[#2A1F1A]">
            {car.label}
          </span>

          <div className="flex items-center gap-1.5">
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
                  isDeparted
                    ? 'Departed (passengers locked). Click to reset to Ready'
                    : isBoarding
                    ? 'Boarding now. Click to mark Departed'
                    : 'Ready. Click to mark Boarding'
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
                  isDeparted
                    ? 'bg-[#2A1F1A] text-[#FFFFFF] hover:bg-[#3A2C25]'
                    : isBoarding
                    ? 'bg-[#F5E6D3] text-[#8A5A2B] hover:bg-[#EEDAC1]'
                    : 'bg-[#C86420] text-[#FFFFFF] hover:bg-[#B05315]'
                }`}
              >
                {isDeparted ? (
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
        <div className="mt-3 overflow-hidden rounded-xl border border-[#EADFD5]/80 bg-[#F4EBE1]">
          {!imgError ? (
            <img
              src={photoUrl}
              alt={`${car.name} (${car.label})`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`h-28 w-full object-cover rounded-xl bg-[#F4EBE1] transition-transform duration-500 group-hover/card:scale-105 ${
                isDisabled
                  ? 'opacity-40'
                  : isDeparted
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

        {/* Crisp Car Title & Driver Metadata */}
        <div className="mt-3">
          <h3 className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-[#2A1F1A]">
            <span className="truncate">{car.name}</span>
          </h3>
          <p className="text-xs text-[#786A5F] truncate">
            {car.driver} • {car.gate}
          </p>
        </div>
      </div>

      <div className="flex-1 px-5 pb-5 pt-3">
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

        {/* Primary Drop Stops */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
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
                  {stop}
                </span>
              );
            })
          )}
        </div>

        {/* Passenger List */}
        <div className="mt-4 space-y-2">
          {isDisabled ? (
            <div className="rounded-2xl border border-dashed border-[#EADFD5] bg-[#FAF4EE] px-4 py-6 text-center text-xs text-[#786A5F]">
              Flat tire reported on {car.label}. All passengers have been moved to active vehicles.
            </div>
          ) : guests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#EADFD5] bg-[#FAF4EE] px-4 py-6 text-center text-xs text-[#786A5F]">
              No passengers assigned to this car.
            </div>
          ) : (
            guests.map((guest) => (
              <GuestChip
                key={guest.id}
                guest={guest}
                isMoved={movedGuestSet.has(guest.id)}
                guestById={guestById}
                highlightedStop={highlightedStop}
                onEdit={(g) => onEditGuest(g, car.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Card Footer: Validation & Share/Copy Slip */}
      <div className="flex items-center justify-between gap-2 border-t border-[#EADFD5] px-5 py-3.5 bg-[#FFFFFF]">
        <div className="min-w-0">
          {isDisabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-3 py-1 text-xs font-semibold text-[#B84A39]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#B84A39]" />
              Offline
            </span>
          ) : validation.isValid ? (
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2A1F1A]">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FCEEE3] text-[#C86420]">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
              Valid
            </span>
          ) : (
            <span
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FBEAE8] px-3 py-1 text-xs font-semibold text-[#B84A39] truncate"
              title={validation.conflicts.map((c) => c.message).join(' | ')}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#B84A39]" />
              <span className="truncate">
                {validation.conflicts[0]?.message || 'Conflict'}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Send ${car.label} departure slip on WhatsApp`}
            aria-label={`Send ${car.label} departure slip on WhatsApp`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420]/50 hover:bg-[#FCEEE3] hover:text-[#C86420] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#C86420]" />
            WhatsApp
          </a>

          <button
            type="button"
            onClick={handleCopySlip}
            className="group inline-flex items-center gap-1.5 rounded-full bg-[#C86420] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
          >
            {copied ? (
              <>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FFFFFF]/20 text-[#FFFFFF]">
                  <Check className="h-3 w-3" />
                </span>
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#FFFFFF]" />
                Copy Slip
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
