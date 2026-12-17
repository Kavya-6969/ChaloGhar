import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Briefcase,
  CarFront,
  MapPin,
  Minus,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Car, Guest } from '../types/convoy';

const DEFAULT_FAMILIES = ['Sharma', 'Verma', 'Patel', 'Mehta'];
const DEFAULT_STOPS = [
  'Hotel Taj',
  'Grand Palace',
  'Railway Station',
  'Airport',
];

export interface GuestFormSavePayload {
  guest: Guest;
  targetCarId: string; // 'auto' | 'unassigned' | car.id
}

interface GuestModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  initialGuest: Guest | null;
  initialCarId: string | null;
  cars: Car[];
  allGuests: Guest[];
  onClose: () => void;
  onSave: (payload: GuestFormSavePayload) => void;
  onDelete?: (guestId: string) => void;
}

export function GuestModal({
  isOpen,
  mode,
  initialGuest,
  initialCarId,
  cars,
  allGuests,
  onClose,
  onSave,
  onDelete,
}: GuestModalProps) {
  const [name, setName] = useState('');
  const [familyGroup, setFamilyGroup] = useState('Sharma');
  const [dropStop, setDropStop] = useState('Hotel Taj');
  const [luggageSize, setLuggageSize] = useState<number>(1);
  const [needsFrontSeat, setNeedsFrontSeat] = useState(false);
  const [avoidGuestIds, setAvoidGuestIds] = useState<string[]>([]);
  const [targetCarId, setTargetCarId] = useState<string>('auto');
  const [error, setError] = useState<string | null>(null);

  const familySuggestions = useMemo(() => {
    const set = new Set<string>(DEFAULT_FAMILIES);
    for (const g of allGuests) {
      if (g.familyGroup.trim()) set.add(g.familyGroup.trim());
    }
    return Array.from(set);
  }, [allGuests]);

  const stopSuggestions = useMemo(() => {
    const set = new Set<string>(DEFAULT_STOPS);
    for (const g of allGuests) {
      if (g.dropStop.trim()) set.add(g.dropStop.trim());
    }
    return Array.from(set);
  }, [allGuests]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (mode === 'edit' && initialGuest) {
      setName(initialGuest.name);
      setFamilyGroup(initialGuest.familyGroup);
      setDropStop(initialGuest.dropStop);
      setLuggageSize(initialGuest.luggageSize);
      setNeedsFrontSeat(initialGuest.needsFrontSeat);
      setAvoidGuestIds([...initialGuest.avoidGuestIds]);
      setTargetCarId(initialCarId ?? 'unassigned');
    } else {
      setName('');
      setFamilyGroup('Sharma');
      setDropStop('Hotel Taj');
      setLuggageSize(1);
      setNeedsFrontSeat(false);
      setAvoidGuestIds([]);
      setTargetCarId('auto');
    }
  }, [isOpen, mode, initialGuest, initialCarId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const otherGuests = allGuests.filter((g) => g.id !== initialGuest?.id);

  const toggleAvoidGuest = (id: string) => {
    setAvoidGuestIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clampLuggage = (val: number) =>
    Math.max(0, Math.min(10, Math.round(Number.isNaN(val) ? 0 : val)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedFamily = familyGroup.trim();
    const trimmedStop = dropStop.trim();

    if (!trimmedName) {
      setError('Please enter a guest name.');
      return;
    }
    if (!trimmedFamily) {
      setError('Please enter a family group.');
      return;
    }
    if (!trimmedStop) {
      setError('Please enter a drop stop.');
      return;
    }

    const guest: Guest = {
      id:
        mode === 'edit' && initialGuest
          ? initialGuest.id
          : `g-${Date.now().toString(36)}`,
      name: trimmedName,
      familyGroup: trimmedFamily,
      dropStop: trimmedStop,
      luggageSize: clampLuggage(luggageSize),
      needsFrontSeat,
      avoidGuestIds,
      isLateAddition: initialGuest?.isLateAddition,
    };

    onSave({ guest, targetCarId });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1A]/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EADFD5] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="guest-modal-title"
                className="text-base font-bold text-[#2A1F1A]"
              >
                {mode === 'edit'
                  ? 'Edit Family Member / Guest'
                  : 'Add Family Member / Guest'}
              </h2>
              <p className="text-xs text-[#786A5F]">
                {mode === 'edit'
                  ? 'Type any custom family, stop, bag count, or update car assignment.'
                  : 'Enter any relative or guest, custom family group, or drop stop.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {error && (
            <div className="rounded-2xl border border-[#B84A39]/30 bg-[#FBEAE8] px-3 py-2 text-xs font-medium text-[#B84A39]">
              {error}
            </div>
          )}

          {/* Guest Name */}
          <div>
            <label
              htmlFor="guest-name-input"
              className="block text-xs font-semibold text-[#2A1F1A] mb-1.5"
            >
              Guest Name
            </label>
            <input
              id="guest-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Chacha Harish"
              autoFocus
              className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
            />
          </div>

          {/* Family Group & Drop Stop (Custom Editable Inputs + Quick Picks) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="guest-family-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Users className="h-3 w-3" />
                </span>
                Family Group
              </label>
              <input
                id="guest-family-input"
                type="text"
                list="family-suggestions-list"
                value={familyGroup}
                onChange={(e) => setFamilyGroup(e.target.value)}
                placeholder="Type or pick family..."
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
              <datalist id="family-suggestions-list">
                {familySuggestions.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {familySuggestions.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFamilyGroup(f)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      familyGroup.trim().toLowerCase() === f.toLowerCase()
                        ? 'border-[#C86420] bg-[#C86420] text-[#FFFFFF]'
                        : 'border-[#EADFD5] bg-[#FFFFFF] text-[#786A5F] hover:border-[#C86420] hover:text-[#2A1F1A]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="guest-stop-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <MapPin className="h-3 w-3" />
                </span>
                Drop Stop
              </label>
              <input
                id="guest-stop-input"
                type="text"
                list="stop-suggestions-list"
                value={dropStop}
                onChange={(e) => setDropStop(e.target.value)}
                placeholder="Any hotel, station, or address..."
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
              <datalist id="stop-suggestions-list">
                {stopSuggestions.map((stop) => (
                  <option key={stop} value={stop} />
                ))}
              </datalist>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {stopSuggestions.map((stop) => (
                  <button
                    key={stop}
                    type="button"
                    onClick={() => setDropStop(stop)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      dropStop.trim().toLowerCase() === stop.toLowerCase()
                        ? 'border-[#C86420] bg-[#C86420] text-[#FFFFFF]'
                        : 'border-[#EADFD5] bg-[#FFFFFF] text-[#786A5F] hover:border-[#C86420] hover:text-[#2A1F1A]'
                    }`}
                  >
                    {stop}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Luggage Size Stepper (0-10) & Needs Front Seat */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="guest-luggage-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Briefcase className="h-3 w-3" />
                </span>
                Luggage Size (0–10 bags)
              </label>
              <div className="flex items-center rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-1">
                <button
                  type="button"
                  onClick={() => setLuggageSize((prev) => clampLuggage(prev - 1))}
                  disabled={luggageSize <= 0}
                  aria-label="Decrease luggage count"
                  className="inline-flex h-7 w-8 items-center justify-center rounded-full text-[#2A1F1A] hover:bg-[#FCEEE3] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="guest-luggage-input"
                  type="number"
                  min={0}
                  max={10}
                  value={luggageSize}
                  onChange={(e) =>
                    setLuggageSize(clampLuggage(Number(e.target.value)))
                  }
                  className="w-full bg-transparent text-center font-mono text-sm font-semibold text-[#2A1F1A] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => setLuggageSize((prev) => clampLuggage(prev + 1))}
                  disabled={luggageSize >= 10}
                  aria-label="Increase luggage count"
                  className="inline-flex h-7 w-8 items-center justify-center rounded-full text-[#2A1F1A] hover:bg-[#FCEEE3] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Armchair className="h-3 w-3" />
                </span>
                Elder Front Seat
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={needsFrontSeat}
                onClick={() => setNeedsFrontSeat((prev) => !prev)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  needsFrontSeat
                    ? 'border-[#C86420] bg-[#FCEEE3] text-[#9A4712]'
                    : 'border-[#EADFD5] bg-[#FAF4EE] text-[#786A5F] hover:border-[#C86420] hover:text-[#2A1F1A]'
                }`}
              >
                <span>Needs Front Seat</span>
                <span
                  className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    needsFrontSeat
                      ? 'bg-[#C86420] justify-end'
                      : 'bg-[#EADFD5] justify-start'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full bg-[#FFFFFF] shadow-sm" />
                </span>
              </button>
            </div>
          </div>

          {/* Car Assignment */}
          <div>
            <label
              htmlFor="guest-car-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                <CarFront className="h-3 w-3" />
              </span>
              {mode === 'edit' ? 'Assigned Car' : 'Car Assignment'}
            </label>
            <select
              id="guest-car-select"
              value={targetCarId}
              onChange={(e) => setTargetCarId(e.target.value)}
              className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
            >
              {mode === 'add' && (
                <option value="auto">
                  Auto-Assign to Best Available Car (Recommended)
                </option>
              )}
              {cars.map((car) => (
                <option
                  key={car.id}
                  value={car.id}
                  disabled={
                    (car.status === 'Disabled' || car.status === 'Departed') &&
                    car.id !== initialCarId
                  }
                >
                  {car.label}: {car.name} ({car.gate} · {car.status})
                </option>
              ))}
              {mode === 'edit' && (
                <option value="unassigned">Unassigned / Overflow Tray</option>
              )}
            </select>
          </div>

          {/* Avoid / Off-Limits Guests */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A]">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FBEAE8] text-[#B84A39]">
                  <AlertTriangle className="h-3 w-3" />
                </span>
                Avoid / Off-Limits Guests
              </span>
              <span className="font-mono text-[11px] text-[#786A5F]">
                {avoidGuestIds.length} selected
              </span>
            </div>
            <div className="max-h-40 overflow-y-auto rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-2 space-y-1">
              {otherGuests.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#786A5F]">
                  No other guests in the convoy yet.
                </p>
              ) : (
                otherGuests.map((other) => {
                  const checked = avoidGuestIds.includes(other.id);
                  return (
                    <label
                      key={other.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border border-[#C86420]/40 bg-[#FCEEE3] text-[#2A1F1A]'
                          : 'text-[#786A5F] hover:bg-[#FFFFFF] hover:text-[#2A1F1A]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAvoidGuest(other.id)}
                          className="h-3.5 w-3.5 rounded border-[#EADFD5] bg-[#FFFFFF] accent-[#C86420]"
                        />
                        <span className="font-medium truncate">{other.name}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-[#786A5F]">
                        {other.familyGroup} · {other.dropStop}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD5] pt-4">
            {mode === 'edit' && initialGuest && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(initialGuest.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-3.5 py-2 text-xs font-semibold text-[#B84A39] hover:bg-[#F5D6D2] cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
              >
                <Trash2 className="h-3.5 w-3.5 text-[#B84A39]" />
                Delete Guest
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#2A1F1A] hover:border-[#C86420] hover:bg-[#FCEEE3] cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#C86420] px-4 py-2 text-xs font-bold text-[#FFFFFF] shadow-sm hover:-translate-y-0.5 hover:bg-[#B05315] cursor-pointer transition-all duration-200"
              >
                {mode === 'edit' ? 'Save Changes' : 'Add Guest'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
