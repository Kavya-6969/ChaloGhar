import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Briefcase,
  CarFront,
  CheckCircle2,
  MapPin,
  Navigation,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { getCarPhotoUrl } from '../data/carPhotos';
import { AssignmentMap, Car, CarValidation, Guest } from '../types/convoy';
import { CAR_ACCENTS } from './CarCard';

interface GuestsFleetViewProps {
  guests: Guest[];
  guestById: Map<string, Guest>;
  carEvaluations: Array<{
    car: Car;
    assigned: Guest[];
    validation: CarValidation;
  }>;
  assignments: AssignmentMap;
  unassignedGuestIds: string[];
  onAddGuest: () => void;
  onEditGuest: (guest: Guest, carId: string | null) => void;
  onDeleteGuest: (guestId: string) => void;
  onAddCar: () => void;
  onEditCar: (car: Car) => void;
  onDeleteCar: (carId: string) => void;
  onCycleCarStatus: (carId: string) => void;
  onOpenAiPaste: () => void;
}

type GuestFilter = 'all' | 'unassigned' | 'frontSeat' | 'feuds';

export function GuestsFleetView({
  guests,
  guestById,
  carEvaluations,
  assignments,
  unassignedGuestIds,
  onAddGuest,
  onEditGuest,
  onDeleteGuest,
  onAddCar,
  onEditCar,
  onDeleteCar,
  onCycleCarStatus,
  onOpenAiPaste,
}: GuestsFleetViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [guestFilter, setGuestFilter] = useState<GuestFilter>('all');

  const guestToCarMap = useMemo(() => {
    const map = new Map<string, Car>();
    for (const { car } of carEvaluations) {
      for (const gId of assignments[car.id] || []) {
        map.set(gId, car);
      }
    }
    return map;
  }, [carEvaluations, assignments]);

  const unassignedSet = useMemo(
    () => new Set(unassignedGuestIds),
    [unassignedGuestIds]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      if (guestFilter === 'unassigned' && !unassignedSet.has(g.id)) {
        return false;
      }
      if (guestFilter === 'frontSeat' && !g.needsFrontSeat) {
        return false;
      }
      if (guestFilter === 'feuds' && g.avoidGuestIds.length === 0) {
        return false;
      }

      if (!normalizedQuery) return true;
      const car = guestToCarMap.get(g.id);
      return (
        g.name.toLowerCase().includes(normalizedQuery) ||
        g.familyGroup.toLowerCase().includes(normalizedQuery) ||
        g.dropStop.toLowerCase().includes(normalizedQuery) ||
        (car &&
          (`${car.label} ${car.name} ${car.driver}`)
            .toLowerCase()
            .includes(normalizedQuery))
      );
    });
  }, [guests, guestFilter, unassignedSet, normalizedQuery, guestToCarMap]);

  const filteredCars = useMemo(() => {
    if (!normalizedQuery) return carEvaluations;
    return carEvaluations.filter(({ car, assigned }) => {
      return (
        car.label.toLowerCase().includes(normalizedQuery) ||
        car.name.toLowerCase().includes(normalizedQuery) ||
        car.driver.toLowerCase().includes(normalizedQuery) ||
        car.gate.toLowerCase().includes(normalizedQuery) ||
        assigned.some((g) => g.name.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [carEvaluations, normalizedQuery]);

  return (
    <div className="space-y-6">
      {/* Top Action & Search Toolbar */}
      <section
        aria-label="Guests and Fleet Controls"
        className="flex flex-col gap-4 rounded-3xl border border-[#EADFD5] bg-[#F4EBE1] p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#786A5F]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guests, families, stops, cars, or drivers..."
            aria-label="Search guests and fleet"
            className="w-full rounded-full border border-[#EADFD5] bg-[#FFFFFF] pl-10 pr-4 py-2.5 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAddGuest}
            className="group inline-flex items-center gap-2 rounded-full bg-[#C86420] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md whitespace-nowrap cursor-pointer"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FFFFFF]/20 text-[#FFFFFF]">
              <UserPlus className="h-3 w-3 transition-transform duration-200 group-hover:scale-110" />
            </span>
            + Add Guest
          </button>

          <button
            type="button"
            onClick={onAddCar}
            className="group inline-flex items-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#2A1F1A] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420]/50 hover:bg-[#FCEEE3] hover:shadow-md whitespace-nowrap cursor-pointer"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
              <CarFront className="h-3 w-3 transition-transform duration-200 group-hover:scale-110" />
            </span>
            + Add Car
          </button>

          <button
            type="button"
            onClick={onOpenAiPaste}
            className="group inline-flex items-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#2A1F1A] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420]/50 hover:bg-[#FCEEE3] hover:shadow-md whitespace-nowrap cursor-pointer"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
              <Sparkles className="h-3 w-3 transition-transform duration-200 group-hover:scale-110" />
            </span>
            AI Paste Message
          </button>
        </div>
      </section>

      {/* Fleet Vehicles Roster */}
      <section
        aria-label="Fleet Vehicles Management"
        className="rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-6 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#2A1F1A]">
              Fleet Vehicles ({filteredCars.length})
            </h2>
            <p className="text-xs text-[#786A5F]">
              Manage vehicle models, custom photos, drivers, pickup gates, and
              departure statuses.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCars.map(({ car, validation }, idx) => {
            const photoUrl = getCarPhotoUrl(car);
            const accent = CAR_ACCENTS[idx % CAR_ACCENTS.length];

            return (
              <div
                key={car.id}
                className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[#EADFD5] bg-[#FFFFFF] p-3.5 pt-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: accent.hex }}
                />

                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#EADFD5] bg-[#F4EBE1]">
                    <img
                      src={photoUrl}
                      alt={car.name}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover bg-[#F4EBE1] ${
                        car.status === 'Disabled' ? 'opacity-40' : ''
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2A1F1A]">
                        {car.label}
                      </span>
                      <span className="truncate font-semibold text-sm text-[#2A1F1A]">
                        {car.name}
                      </span>
                      <span className="rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9A4712]">
                        PIN: {car.boardingPin}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#786A5F] truncate">
                      {car.driver}
                      {car.driverPhone ? ` (${car.driverPhone})` : ''} · {car.gate}
                      {car.gateLandmark ? ` • ${car.gateLandmark}` : ''}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#786A5F] tabular-nums">
                      <span>
                        Seats {validation.seatsUsed}/{car.seatCapacity}
                      </span>
                      <span>·</span>
                      <span>
                        Trunk {validation.luggageUsed}/{car.trunkCapacity}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {car.status === 'Disabled' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBEAE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#B84A39]">
                      <Wrench className="h-3 w-3 text-[#B84A39]" />
                      Disabled
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCycleCarStatus(car.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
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
                        <Navigation className="h-2.5 w-2.5 text-[#FCEEE3]" />
                      )}
                      {(car.status === 'Ready' ||
                        car.status === 'Reached Safely') && (
                        <CheckCircle2 className="h-2.5 w-2.5 text-[#FFFFFF]" />
                      )}
                      {car.status}
                    </button>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditCar(car)}
                      aria-label={`Edit ${car.label}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#C86420] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCar(car.id)}
                      aria-label={`Delete ${car.label}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FBEAE8] text-[#B84A39] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5D6D2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Searchable Guest Directory */}
      <section
        aria-label="Guest Directory"
        className="rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-6 shadow-sm"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#2A1F1A]">
              Guest Directory ({filteredGuests.length})
            </h2>
            <p className="text-xs text-[#786A5F]">
              View luggage counts, elder front-seat needs, off-limits feuds, and
              assigned vehicles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${guests.length})` },
                { id: 'frontSeat', label: 'Front Seat' },
                { id: 'feuds', label: 'Has Feud' },
                {
                  id: 'unassigned',
                  label: `Overflow (${unassignedGuestIds.length})`,
                },
              ] as const
            ).map((f) => {
              const isActive = guestFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGuestFilter(f.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer hover:-translate-y-0.5 ${
                    isActive
                      ? 'border-[#C86420] bg-[#C86420] text-[#FFFFFF] shadow-sm'
                      : 'border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:border-[#C86420]/50 hover:bg-[#FCEEE3]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[#FCEEE3]"
                    />
                  )}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredGuests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#EADFD5] bg-[#FAF4EE] px-6 py-10 text-center text-sm text-[#786A5F]">
            No guests match your current search or filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredGuests.map((guest) => {
              const assignedCar = guestToCarMap.get(guest.id) || null;
              const feudNames = guest.avoidGuestIds
                .map((id) => guestById.get(id)?.name)
                .filter(Boolean) as string[];

              return (
                <div
                  key={guest.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EADFD5] bg-[#FFFFFF] px-4 py-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#2A1F1A] truncate">
                        {guest.name}
                      </span>
                      <span className="text-xs text-[#786A5F]">
                        · {guest.familyGroup}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#786A5F]">
                      <span className="inline-flex items-center gap-1 text-[#2A1F1A]">
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                          <MapPin className="h-2.5 w-2.5" />
                        </span>
                        {guest.dropStop}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#2A1F1A]">
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                          <Briefcase className="h-2.5 w-2.5" />
                        </span>
                        {guest.luggageSize}{' '}
                        {guest.luggageSize === 1 ? 'bag' : 'bags'}
                      </span>
                      <span>·</span>
                      {assignedCar ? (
                        <span className="inline-flex items-center gap-1 text-[#2A1F1A] font-medium">
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                            <CarFront className="h-2.5 w-2.5" />
                          </span>
                          {assignedCar.label} ({assignedCar.name})
                        </span>
                      ) : (
                        <span className="text-[#B84A39] font-semibold underline decoration-dashed">
                          Unassigned / Overflow
                        </span>
                      )}
                    </div>

                    {(guest.needsFrontSeat || feudNames.length > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {guest.needsFrontSeat && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEEE3] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A4712]">
                            <Armchair className="h-3 w-3 text-[#C86420]" />
                            Front Seat
                          </span>
                        )}
                        {feudNames.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBEAE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#B84A39]">
                            <AlertTriangle className="h-3 w-3 text-[#B84A39]" />
                            Avoids {feudNames.join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onEditGuest(guest, assignedCar ? assignedCar.id : null)
                      }
                      aria-label={`Edit ${guest.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#C86420] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGuest(guest.id)}
                      aria-label={`Delete ${guest.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FBEAE8] text-[#B84A39] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5D6D2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
