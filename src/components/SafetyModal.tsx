import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  KeyRound,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { getStopCoordinates } from '../data/stopCoordinates';
import { Car, CarValidation, Guest } from '../types/convoy';

interface SafetyModalProps {
  isOpen: boolean;
  initialCarId: string | null;
  carEvaluations: Array<{
    car: Car;
    assigned: Guest[];
    validation: CarValidation;
  }>;
  eventName: string;
  venueLocation: { lat: number; lng: number };
  onClose: () => void;
  onMarkReachedSafely: (carId: string) => void;
  onEditCar: (car: Car) => void;
}

export function SafetyModal({
  isOpen,
  initialCarId,
  carEvaluations,
  eventName,
  venueLocation,
  onClose,
  onMarkReachedSafely,
  onEditCar,
}: SafetyModalProps) {
  const [selectedCarId, setSelectedCarId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialCarId && carEvaluations.some((c) => c.car.id === initialCarId)) {
      setSelectedCarId(initialCarId);
    } else if (carEvaluations.length > 0) {
      setSelectedCarId(carEvaluations[0].car.id);
    }
  }, [isOpen, initialCarId, carEvaluations]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || carEvaluations.length === 0) return null;

  const currentEval =
    carEvaluations.find((c) => c.car.id === selectedCarId) || carEvaluations[0];
  const { car, assigned, validation } = currentEval;

  const stopCoords = getStopCoordinates(
    validation.distinctStops,
    venueLocation.lat,
    venueLocation.lng
  );

  const stopsSummary =
    stopCoords.length > 0
      ? stopCoords
          .map((s) => `${s.stop} (${s.km} km · ~${s.etaMin} min)`)
          .join(', ')
      : 'No active drop stops';

  const cleanPhone = (car.driverPhone || '').trim();
  const telDigits = cleanPhone.replace(/[^\d+]/g, '');
  const telHref = telDigits
    ? `tel:${
        /^\d{10}$/.test(telDigits) ? `+91${telDigits}` : telDigits
      }`
    : null;

  const passengerSummary =
    assigned.length > 0
      ? assigned
          .map(
            (g) =>
              `- ${g.name} (${g.familyGroup}) -> ${g.dropStop} [${g.luggageSize} ${
                g.luggageSize === 1 ? 'bag' : 'bags'
              }]`
          )
          .join('\n')
      : '- No passengers assigned';

  const gateDisplay = car.gateLandmark?.trim()
    ? `${car.gate} (${car.gateLandmark.trim()})`
    : car.gate;

  const sosMessage = [
    `*CHALOGHAR SOS / SAFETY CHECK — ${eventName.toUpperCase()}*`,
    `Vehicle: *${car.label} (${car.name})* | PIN: ${car.boardingPin}`,
    `Driver: ${car.driver}${cleanPhone ? ` (${cleanPhone})` : ''}`,
    `Pickup Gate: ${gateDisplay}`,
    `Current Status: ${car.status}`,
    `Active Drop Stop(s): ${stopsSummary}`,
    '',
    `*Passengers (${assigned.length}):*`,
    passengerSummary,
  ].join('\n');

  const sosWhatsappUrl = `https://wa.me/?text=${encodeURIComponent(sosMessage)}`;

  const reachedCount = carEvaluations.filter(
    (e) => e.car.status === 'Reached Safely'
  ).length;
  const onTheWayCount = carEvaluations.filter(
    (e) => e.car.status === 'Departed'
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1A]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-hub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EADFD5] bg-[#FBEAE8]/40 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#DC2626] text-[#FFFFFF] shadow-xs">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="safety-hub-modal-title"
                className="text-base font-bold text-[#2A1F1A]"
              >
                Convoy Safety Hub &amp; SOS
              </h2>
              <p className="text-xs text-[#786A5F]">
                {onTheWayCount} on the way · {reachedCount} reached safely ·
                Instant driver call &amp; emergency WhatsApp dispatch
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safety Hub"
            className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Vehicle Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {carEvaluations.map((item) => {
              const isSelected = item.car.id === car.id;
              return (
                <button
                  key={item.car.id}
                  type="button"
                  onClick={() => setSelectedCarId(item.car.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#2A1F1A] bg-[#2A1F1A] text-[#FFFFFF]'
                      : 'border-[#EADFD5] bg-[#FAF4EE] text-[#2A1F1A] hover:border-[#C86420]'
                  }`}
                >
                  <CarFront className="h-3 w-3" />
                  <span>{item.car.label}</span>
                  {item.car.status === 'Reached Safely' && (
                    <ShieldCheck
                      className={`h-3 w-3 ${
                        isSelected ? 'text-[#86EFAC]' : 'text-[#15803D]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Car Details Card */}
          <div className="rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-2.5 py-0.5 text-[#2A1F1A]">
                    {car.label}
                  </span>
                  <h3 className="text-base font-bold text-[#2A1F1A]">
                    {car.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#9A4712]">
                    <KeyRound className="h-3 w-3 text-[#C86420]" />
                    PIN: {car.boardingPin}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#786A5F]">
                  Pickup: <span className="font-semibold text-[#2A1F1A]">{gateDisplay}</span>
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  car.status === 'Reached Safely'
                    ? 'bg-[#15803D] text-[#FFFFFF]'
                    : car.status === 'Departed'
                    ? 'bg-[#2A1F1A] text-[#FFFFFF]'
                    : car.status === 'Boarding'
                    ? 'bg-[#F5E6D3] text-[#8A5A2B]'
                    : car.status === 'Disabled'
                    ? 'bg-[#FBEAE8] text-[#B84A39]'
                    : 'bg-[#C86420] text-[#FFFFFF]'
                }`}
              >
                {car.status}
              </span>
            </div>

            {/* Driver & Tap-to-Call Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EADFD5] bg-[#FFFFFF] p-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#786A5F]">
                  Driver Contact
                </p>
                <p className="text-sm font-bold text-[#2A1F1A]">{car.driver}</p>
                <p className="font-mono text-xs text-[#786A5F]">
                  {cleanPhone || 'No phone number added yet'}
                </p>
              </div>

              {telHref ? (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2A1F1A] px-4 py-2 text-xs font-bold text-[#FFFFFF] shadow-xs hover:bg-[#3A2C25] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Driver
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditCar(car);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-3 py-1.5 text-xs font-semibold text-[#2A1F1A] hover:border-[#C86420] hover:bg-[#FCEEE3] cursor-pointer"
                >
                  <Pencil className="h-3 w-3 text-[#C86420]" />
                  Add Phone
                </button>
              )}
            </div>

            {/* Active Drop Stops & ETA */}
            <div className="rounded-xl border border-[#EADFD5] bg-[#FFFFFF] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#786A5F] mb-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#C86420]" />
                Active Drop Stop(s)
              </p>
              {stopCoords.length === 0 ? (
                <p className="text-xs text-[#786A5F]">No drop stops assigned.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {stopCoords.map((s) => (
                    <span
                      key={s.stop}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-2.5 py-1 text-xs font-semibold text-[#2A1F1A]"
                    >
                      <span>{s.stop}</span>
                      <span className="font-mono text-[11px] text-[#C86420]">
                        {s.km} km · ~{s.etaMin} min
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Passengers on Board */}
            <div className="rounded-xl border border-[#EADFD5] bg-[#FFFFFF] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#786A5F] mb-1.5">
                <Users className="h-3.5 w-3.5 text-[#C86420]" />
                Passengers ({assigned.length})
              </p>
              {assigned.length === 0 ? (
                <p className="text-xs text-[#786A5F]">No passengers assigned.</p>
              ) : (
                <ul className="space-y-1 text-xs text-[#2A1F1A]">
                  {assigned.map((g) => (
                    <li
                      key={g.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="font-medium">
                        {g.name}{' '}
                        <span className="text-[#786A5F]">({g.familyGroup})</span>
                      </span>
                      <span className="text-[#786A5F]">
                        {g.dropStop} · {g.luggageSize}{' '}
                        {g.luggageSize === 1 ? 'bag' : 'bags'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD5] bg-[#FFFFFF] px-5 py-4">
          {car.status !== 'Disabled' && car.status !== 'Reached Safely' ? (
            <button
              type="button"
              onClick={() => onMarkReachedSafely(car.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-2 text-xs font-bold text-[#FFFFFF] shadow-xs hover:bg-[#166534] cursor-pointer transition-colors"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Reached Safely
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1">
              {car.status === 'Reached Safely' && (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Checked In Safely
                </>
              )}
            </span>
          )}

          <a
            href={sosWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#DC2626] px-4 py-2 text-xs font-bold text-[#FFFFFF] shadow-sm hover:bg-[#B91C1C] transition-colors"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <MessageCircle className="h-3.5 w-3.5" />
            Send Emergency Alert on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
