import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  CarFront,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { getDefaultCarPhotoUrl } from '../data/carPhotos';
import { Car, CarStatus } from '../types/convoy';

interface CarModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  car: Car | null;
  nextCarNumber: number;
  onClose: () => void;
  onSave: (savedCar: Car, mode: 'add' | 'edit') => void;
  onDelete?: (carId: string) => void;
}

export function CarModal({
  isOpen,
  mode,
  car,
  nextCarNumber,
  onClose,
  onSave,
  onDelete,
}: CarModalProps) {
  const [name, setName] = useState('');
  const [driver, setDriver] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [gate, setGate] = useState('');
  const [gateLandmark, setGateLandmark] = useState('');
  const [seatCapacity, setSeatCapacity] = useState(5);
  const [trunkCapacity, setTrunkCapacity] = useState(3);
  const [status, setStatus] = useState<CarStatus>('Ready');
  const [photoUrl, setPhotoUrl] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPreviewError(false);
    if (mode === 'edit' && car) {
      setName(car.name);
      setDriver(car.driver);
      setDriverPhone(car.driverPhone || '');
      setGate(car.gate);
      setGateLandmark(car.gateLandmark || '');
      setSeatCapacity(car.seatCapacity);
      setTrunkCapacity(car.trunkCapacity);
      setStatus(car.status);
      setPhotoUrl(car.photoUrl || '');
    } else {
      setName('');
      setDriver('');
      setDriverPhone('');
      setGate('Gate 1');
      setGateLandmark('');
      setSeatCapacity(6);
      setTrunkCapacity(4);
      setStatus('Ready');
      setPhotoUrl('');
    }
  }, [isOpen, mode, car]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectivePreviewUrl =
    photoUrl.trim() || getDefaultCarPhotoUrl(name || 'Innova Crysta');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Please select a photo smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setPreviewError(false);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDriver = driver.trim();
    const trimmedDriverPhone = driverPhone.trim();
    const trimmedGate = gate.trim();
    const trimmedGateLandmark = gateLandmark.trim();
    const trimmedPhoto = photoUrl.trim();

    if (!trimmedName) {
      setError('Please enter a car name or model.');
      return;
    }
    if (!trimmedDriver) {
      setError('Please enter a driver name.');
      return;
    }
    if (!trimmedGate) {
      setError('Please enter a pickup gate.');
      return;
    }

    const savedCar: Car =
      mode === 'edit' && car
        ? {
            ...car,
            name: trimmedName,
            driver: trimmedDriver,
            driverPhone: trimmedDriverPhone || undefined,
            gate: trimmedGate,
            gateLandmark: trimmedGateLandmark || undefined,
            boardingPin:
              car.boardingPin ||
              String(Math.floor(1000 + Math.random() * 9000)),
            seatCapacity: Math.max(1, Math.min(20, Number(seatCapacity) || 1)),
            trunkCapacity: Math.max(0, Math.min(20, Number(trunkCapacity) || 0)),
            status,
            photoUrl: trimmedPhoto || undefined,
          }
        : {
            id: `car-${Date.now().toString(36)}`,
            label: `Car ${nextCarNumber}`,
            name: trimmedName,
            driver: trimmedDriver,
            driverPhone: trimmedDriverPhone || undefined,
            gate: trimmedGate,
            gateLandmark: trimmedGateLandmark || undefined,
            boardingPin: String(Math.floor(1000 + Math.random() * 9000)),
            seatCapacity: Math.max(1, Math.min(20, Number(seatCapacity) || 1)),
            trunkCapacity: Math.max(0, Math.min(20, Number(trunkCapacity) || 0)),
            status: status === 'Boarding' ? 'Boarding' : 'Ready',
            photoUrl: trimmedPhoto || undefined,
          };

    onSave(savedCar, mode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1A]/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EADFD5] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
              <CarFront className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="car-modal-title"
                className="text-base font-bold text-[#2A1F1A]"
              >
                {mode === 'edit' && car
                  ? `Edit ${car.label} · ${car.name}`
                  : `Add Car ${nextCarNumber} to Fleet`}
              </h2>
              <p className="text-xs text-[#786A5F]">
                {mode === 'edit'
                  ? 'Update model, photo, driver, gate, capacity, or status.'
                  : 'Enter any vehicle model, photo, driver, gate, and capacity.'}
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

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {error && (
            <div className="rounded-2xl border border-[#B84A39]/30 bg-[#FBEAE8] px-3 py-2 text-xs font-medium text-[#B84A39]">
              {error}
            </div>
          )}

          {/* Car Name / Model */}
          <div>
            <label
              htmlFor="car-name-input"
              className="block text-xs font-semibold text-[#2A1F1A] mb-1.5"
            >
              Car Name / Model
            </label>
            <input
              id="car-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Tempo Traveller or Toyota Fortuner"
              autoFocus
              className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
            />
          </div>

          {/* Car Photo URL / Upload */}
          <div className="rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="car-photo-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <ImagePlus className="h-3 w-3" />
                </span>
                Vehicle Photo (Optional)
              </label>
              <div className="flex items-center gap-1.5">
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl('');
                      setPreviewError(false);
                    }}
                    className="rounded-full px-2 py-0.5 text-[11px] font-medium text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer"
                  >
                    Use Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#C86420] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#B05315] cursor-pointer transition-colors"
                >
                  <Upload className="h-3 w-3 text-[#FFFFFF]" />
                  Upload
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-[#EADFD5] bg-[#F4EBE1] flex items-center justify-center">
                {previewError ? (
                  <CarFront className="h-5 w-5 text-[#C86420]" />
                ) : (
                  <img
                    src={effectivePreviewUrl}
                    alt={name || 'Vehicle preview'}
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewError(true)}
                    className="h-full w-full object-cover bg-[#F4EBE1]"
                  />
                )}
              </div>
              <input
                id="car-photo-input"
                type="url"
                value={photoUrl.startsWith('data:') ? '' : photoUrl}
                onChange={(e) => {
                  setPhotoUrl(e.target.value);
                  setPreviewError(false);
                }}
                placeholder={
                  photoUrl.startsWith('data:')
                    ? 'Custom photo uploaded'
                    : 'Paste custom photo URL...'
                }
                className="w-full rounded-xl border border-[#EADFD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>
          </div>

          {/* Driver Name & Driver Phone */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="car-driver-input"
                className="block text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                Driver Name
              </label>
              <input
                id="car-driver-input"
                type="text"
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                placeholder="e.g., Ramesh Yadav"
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>

            <div>
              <label
                htmlFor="car-driver-phone-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Phone className="h-3 w-3" />
                </span>
                Driver Phone (Optional)
              </label>
              <input
                id="car-driver-phone-input"
                type="tel"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="e.g., 9876543210"
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 font-mono text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>
          </div>

          {/* Pickup Gate & Landmark Guidance */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="car-gate-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <MapPin className="h-3 w-3" />
                </span>
                Pickup Gate
              </label>
              <input
                id="car-gate-input"
                type="text"
                value={gate}
                onChange={(e) => setGate(e.target.value)}
                placeholder="e.g., Gate 1"
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>

            <div>
              <label
                htmlFor="car-landmark-input"
                className="block text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                Gate Landmark (Optional)
              </label>
              <input
                id="car-landmark-input"
                type="text"
                value={gateLandmark}
                onChange={(e) => setGateLandmark(e.target.value)}
                placeholder="e.g., Near Main Mandap Arch"
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>
          </div>

          {/* Capacities (1-20 seats, 0-20 trunk) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="car-seats-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Users className="h-3 w-3" />
                </span>
                Seat Capacity (1–20)
              </label>
              <input
                id="car-seats-input"
                type="number"
                min={1}
                max={20}
                value={seatCapacity}
                onChange={(e) => setSeatCapacity(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 font-mono text-sm text-[#2A1F1A] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>

            <div>
              <label
                htmlFor="car-trunk-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A] mb-1.5"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <Briefcase className="h-3 w-3" />
                </span>
                Trunk Capacity (0–20)
              </label>
              <input
                id="car-trunk-input"
                type="number"
                min={0}
                max={20}
                value={trunkCapacity}
                onChange={(e) => setTrunkCapacity(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2 font-mono text-sm text-[#2A1F1A] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            </div>
          </div>

          {/* Status Toggle */}
          <div>
            <span className="block text-xs font-semibold text-[#2A1F1A] mb-1.5">
              {mode === 'add' ? 'Initial Status' : 'Vehicle Status'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-1.5">
              <button
                type="button"
                onClick={() => setStatus('Ready')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  status === 'Ready'
                    ? 'bg-[#C86420] text-[#FFFFFF] shadow-xs'
                    : 'text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready
              </button>
              <button
                type="button"
                onClick={() => setStatus('Boarding')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  status === 'Boarding'
                    ? 'bg-[#F5E6D3] text-[#8A5A2B] shadow-xs'
                    : 'text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    status === 'Boarding' ? 'bg-[#8A5A2B]' : 'bg-[#C86420]'
                  }`}
                />
                Boarding
              </button>
              {mode === 'edit' && (
                <>
                  <button
                    type="button"
                    onClick={() => setStatus('Departed')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      status === 'Departed'
                        ? 'bg-[#2A1F1A] text-[#FFFFFF] shadow-xs'
                        : 'text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A]'
                    }`}
                  >
                    <Navigation
                      className={`h-3.5 w-3.5 ${
                        status === 'Departed' ? 'text-[#FCEEE3]' : ''
                      }`}
                    />
                    Departed
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('Reached Safely')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      status === 'Reached Safely'
                        ? 'bg-[#15803D] text-[#FFFFFF] shadow-xs'
                        : 'text-[#786A5F] hover:bg-[#DCFCE7]/60 hover:text-[#15803D]'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Reached Safely
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('Disabled')}
                    className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      status === 'Disabled'
                        ? 'bg-[#FBEAE8] text-[#B84A39] shadow-xs'
                        : 'text-[#786A5F] hover:bg-[#FBEAE8]/60 hover:text-[#B84A39]'
                    }`}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Disabled
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD5] pt-4">
            {mode === 'edit' && car && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(car.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-3.5 py-2 text-xs font-semibold text-[#B84A39] hover:-translate-y-0.5 hover:bg-[#F5D6D2] cursor-pointer transition-all duration-200"
              >
                <Trash2 className="h-3.5 w-3.5 text-[#B84A39]" />
                Delete Car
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
                {mode === 'edit' ? 'Save Car' : 'Add Car'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
