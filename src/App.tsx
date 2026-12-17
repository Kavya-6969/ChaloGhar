import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CarFront,
  Check,
  CheckCircle2,
  ClipboardCopy,
  MapPin,
  MessageCircle,
  Pencil,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import chalogharLogo from './assets/images/chaloghar_dark_logo_1797506897087.jpg';
import { AiMessageModal } from './components/AiMessageModal';
import { CarCard } from './components/CarCard';
import { CarModal } from './components/CarModal';
import { DramaBar } from './components/DramaBar';
import { GuestsFleetView } from './components/GuestsFleetView';
import { GuestFormSavePayload, GuestModal } from './components/GuestModal';
import { LiveRouteMap, VenueLocation } from './components/LiveRouteMap';
import {
  INITIAL_CARS,
  INITIAL_GUESTS,
  LATE_UNCLE_GUESTS,
} from './data/mockConvoy';
import {
  formatAllWhatsAppSlips,
  hasFeud,
  reshuffleAffectedCars,
  solveConvoyFull,
  validateCar,
} from './solver/convoySolver';
import {
  parseWhatsAppMessage,
  resolveAvoidGuestIds,
} from './solver/messageParser';
import {
  AssignmentMap,
  Car,
  DramaBanner,
  DropStop,
  Guest,
} from './types/convoy';

const DEFAULT_STOPS: DropStop[] = [
  'Hotel Taj',
  'Grand Palace',
  'Railway Station',
  'Airport',
];

const EVENT_TYPE_OPTIONS = [
  { value: 'Winter Wedding', label: 'Winter Wedding' },
  {
    value: 'Festival Dinner',
    label: 'Festival Dinner (Diwali / Eid / Christmas / Holi)',
  },
  { value: 'Family Picnic / Trip', label: 'Family Picnic / Trip' },
  { value: 'Reunion / Birthday', label: 'Reunion / Birthday' },
  { value: 'Custom Event', label: 'Custom Event' },
] as const;

type EventTypeOption = (typeof EVENT_TYPE_OPTIONS)[number]['value'];

function cloneInitialCars(): Car[] {
  return INITIAL_CARS.map((car) => ({ ...car }));
}

function cloneInitialGuests(): Guest[] {
  return INITIAL_GUESTS.map((guest) => ({
    ...guest,
    avoidGuestIds: [...guest.avoidGuestIds],
  }));
}

function formatCarList(carIds: string[], cars: Car[]): string {
  const labels = carIds
    .map((id) => cars.find((c) => c.id === id)?.label)
    .filter(Boolean) as string[];
  if (labels.length === 0) return 'no cars';
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(', ')} & ${labels[labels.length - 1]}`;
}

const INITIAL_SOLUTION = solveConvoyFull(INITIAL_CARS, INITIAL_GUESTS);

export default function App() {
  const [cars, setCars] = useState<Car[]>(() => cloneInitialCars());
  const [guests, setGuests] = useState<Guest[]>(() => cloneInitialGuests());
  const [assignments, setAssignments] = useState<AssignmentMap>(
    () => INITIAL_SOLUTION.assignments
  );
  const [unassignedGuestIds, setUnassignedGuestIds] = useState<string[]>(
    () => INITIAL_SOLUTION.unassignedGuestIds
  );
  const [movedGuestIds, setMovedGuestIds] = useState<string[]>([]);
  const [affectedCarIds, setAffectedCarIds] = useState<string[]>([]);
  const [lateUncleTriggered, setLateUncleTriggered] = useState(false);
  const [banner, setBanner] = useState<DramaBanner | null>(null);
  const [highlightedStop, setHighlightedStop] = useState<DropStop | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [guestModal, setGuestModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    guest: Guest | null;
    carId: string | null;
  }>({
    isOpen: false,
    mode: 'add',
    guest: null,
    carId: null,
  });
  const [carModal, setCarModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    car: Car | null;
  }>({
    isOpen: false,
    mode: 'add',
    car: null,
  });
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [eventType, setEventType] = useState<EventTypeOption>('Winter Wedding');
  const [customEventName, setCustomEventName] = useState('Family Gathering');
  const [activeTab, setActiveTab] = useState<'convoy' | 'map' | 'guests'>(
    'convoy'
  );
  const [venueLocation, setVenueLocation] = useState<VenueLocation>({
    lat: 28.6139,
    lng: 77.209,
    source: 'default',
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [celebrationKey, setCelebrationKey] = useState<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

  const triggerCelebration = () => {
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    setCelebrationKey(Date.now());
    celebrationTimerRef.current = window.setTimeout(() => {
      setCelebrationKey(null);
      celebrationTimerRef.current = null;
    }, 1800);
  };

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  const activeEventName = useMemo(() => {
    if (eventType === 'Custom Event') {
      return customEventName.trim() || 'Custom Event';
    }
    return eventType;
  }, [eventType, customEventName]);

  const guestById = useMemo(
    () => new Map(guests.map((g) => [g.id, g])),
    [guests]
  );

  const availableStops = useMemo(() => {
    const seen = new Set<string>();
    const stops: string[] = [];
    for (const preset of DEFAULT_STOPS) {
      if (guests.some((g) => g.dropStop === preset)) {
        seen.add(preset);
        stops.push(preset);
      }
    }
    for (const g of guests) {
      const s = g.dropStop.trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        stops.push(s);
      }
    }
    return stops;
  }, [guests]);

  const nextCarNumber = useMemo(() => {
    let maxNum = cars.length;
    for (const c of cars) {
      const match = /^Car\s+(\d+)$/i.exec(c.label.trim());
      if (match) {
        maxNum = Math.max(maxNum, Number(match[1]));
      }
    }
    return maxNum + 1;
  }, [cars]);

  const effectiveHighlightedStop =
    highlightedStop && availableStops.includes(highlightedStop)
      ? highlightedStop
      : null;

  const movedGuestSet = useMemo(
    () => new Set(movedGuestIds),
    [movedGuestIds]
  );

  const affectedCarSet = useMemo(
    () => new Set(affectedCarIds),
    [affectedCarIds]
  );

  const carEvaluations = useMemo(() => {
    return cars.map((car) => {
      const assigned = (assignments[car.id] || [])
        .map((id) => guestById.get(id))
        .filter((g): g is Guest => Boolean(g));
      const validation = validateCar(car, assigned);
      return { car, assigned, validation };
    });
  }, [cars, assignments, guestById]);

  const stats = useMemo(() => {
    const activeCars = cars.filter((c) => c.status !== 'Disabled');
    const assignedCount = carEvaluations.reduce(
      (sum, item) => sum + item.assigned.length,
      0
    );
    const totalLuggagePacked = carEvaluations.reduce(
      (sum, item) => sum + item.validation.luggageUsed,
      0
    );
    const totalTrunkCapacity = activeCars.reduce(
      (sum, c) => sum + c.trunkCapacity,
      0
    );
    const carConflictCount = carEvaluations.reduce(
      (sum, item) => sum + item.validation.conflicts.length,
      0
    );
    const totalConflicts = carConflictCount + unassignedGuestIds.length;
    const departedCarCount = cars.filter((c) => c.status === 'Departed').length;
    const departedGuestCount = carEvaluations.reduce(
      (sum, item) =>
        item.car.status === 'Departed' ? sum + item.assigned.length : sum,
      0
    );
    const allDeparted =
      assignedCount > 0 &&
      departedGuestCount === assignedCount &&
      unassignedGuestIds.length === 0;
    const peaceScore =
      totalConflicts === 0
        ? 100
        : Math.max(
            12,
            Math.min(
              94,
              Math.round(
                (1 -
                  totalConflicts / Math.max(1, guests.length + totalConflicts)) *
                  100
              )
            )
          );

    return {
      assignedCount,
      totalGuests: guests.length,
      totalConflicts,
      peaceScore,
      activeCarCount: activeCars.length,
      totalCars: cars.length,
      totalLuggagePacked,
      totalTrunkCapacity,
      departedCarCount,
      departedGuestCount,
      allDeparted,
    };
  }, [cars, guests.length, carEvaluations, unassignedGuestIds.length]);

  const nextFeudCandidate = useMemo(() => {
    for (const { car, assigned } of carEvaluations) {
      if (
        (car.status !== 'Ready' && car.status !== 'Boarding') ||
        assigned.length < 2
      ) {
        continue;
      }
      for (let i = 0; i < assigned.length; i++) {
        for (let j = i + 1; j < assigned.length; j++) {
          const g1 = assigned[i];
          const g2 = assigned[j];
          if (!hasFeud(g1, g2)) {
            return { car, g1, g2 };
          }
        }
      }
    }
    return null;
  }, [carEvaluations]);

  const car2 = cars.find((c) => c.id === 'car-2');
  const car2Disabled = !car2 || car2.status === 'Disabled';

  const handleAutoAssign = () => {
    const result = solveConvoyFull(cars, guests, assignments);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds(result.movedGuestIds);
    setAffectedCarIds(result.affectedCarIds);
    if (result.totalConflicts === 0 && guests.length > 0) {
      triggerCelebration();
    }
    setBanner({
      id: Date.now(),
      tone: result.totalConflicts === 0 ? 'success' : 'warning',
      title: `${activeEventName} Convoy Auto-Assigned`,
      summary:
        result.totalConflicts === 0
          ? `Optimized ${stats.totalGuests} guests across ${stats.activeCarCount} active cars for ${activeEventName} with 0 conflicts${
              result.movedGuestIds.length > 0
                ? ` (${result.movedGuestIds.length} ${
                    result.movedGuestIds.length === 1 ? 'guest' : 'guests'
                  } shifted for tighter stop grouping).`
                : '.'
            }`
          : `Assigned ${guests.length - result.unassignedGuestIds.length}/${guests.length} guests for ${activeEventName} with ${result.totalConflicts} conflict(s) due to fleet constraints.`,
    });
  };

  const handleReset = () => {
    const freshCars = cloneInitialCars();
    const freshGuests = cloneInitialGuests();
    const result = solveConvoyFull(freshCars, freshGuests);
    setCars(freshCars);
    setGuests(freshGuests);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds([]);
    setAffectedCarIds([]);
    setLateUncleTriggered(false);
    setHighlightedStop(null);
    setBanner({
      id: Date.now(),
      tone: 'info',
      title: `${activeEventName} Scenario Reset`,
      summary: `Restored all 5 family cars and 18 guests for ${activeEventName} with 0 conflicts.`,
    });
  };

  const handleTriggerLateUncle = () => {
    if (lateUncleTriggered) return;
    const addedGuests = LATE_UNCLE_GUESTS.map((g) => ({
      ...g,
      avoidGuestIds: [...g.avoidGuestIds],
    }));
    const nextGuests = [...guests, ...addedGuests];
    const result = reshuffleAffectedCars(cars, nextGuests, assignments, {
      displacedGuestIds: addedGuests.map((g) => g.id),
    });

    setGuests(nextGuests);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds(result.movedGuestIds);
    setAffectedCarIds(result.affectedCarIds);
    setLateUncleTriggered(true);

    const receivingCarIds = result.affectedCarIds.filter((id) =>
      addedGuests.some((ag) => (result.assignments[id] || []).includes(ag.id))
    );

    const placedLateCount = addedGuests.filter(
      (ag) => !result.unassignedGuestIds.includes(ag.id)
    ).length;

    if (result.totalConflicts === 0) {
      triggerCelebration();
    }

    setBanner({
      id: Date.now(),
      tone: result.totalConflicts === 0 ? 'success' : 'warning',
      title: 'Late Uncle Arrived (+3 Guests & 4 Bags)',
      summary:
        result.totalConflicts === 0
          ? `Added Tauji Brijesh, Taiji Rekha & Cousin Aryan into ${formatCarList(
              receivingCarIds.length > 0 ? receivingCarIds : result.affectedCarIds,
              cars
            )} with 0 conflicts.`
          : `Placed ${placedLateCount} of ${addedGuests.length} late arrivals; ${result.unassignedGuestIds.length} guest(s) exceed remaining fleet capacity.`,
    });
  };

  const handleTriggerFlatTire = () => {
    const car2 = cars.find((c) => c.id === 'car-2');
    if (!car2 || car2.status === 'Disabled') return;

    const displacedIds = [...(assignments['car-2'] || [])];
    const nextCars = cars.map((c) =>
      c.id === 'car-2' ? { ...c, status: 'Disabled' as const } : c
    );

    const result = reshuffleAffectedCars(nextCars, guests, assignments, {
      displacedGuestIds: displacedIds,
    });

    setCars(nextCars);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds(result.movedGuestIds);
    setAffectedCarIds(result.affectedCarIds);

    const receivingCars = result.affectedCarIds.filter((id) => id !== 'car-2');
    setBanner({
      id: Date.now(),
      tone: result.totalConflicts === 0 ? 'warning' : 'warning',
      title: 'Car 2 Disabled (Flat Tire)',
      summary:
        result.totalConflicts === 0
          ? `Car 2 disabled! Moved ${displacedIds.length} guests to ${formatCarList(
              receivingCars,
              nextCars
            )} with 0 conflicts.`
          : `Car 2 disabled! Reassigned ${
              displacedIds.length - result.unassignedGuestIds.length
            } of ${displacedIds.length} displaced guests (${result.totalConflicts} conflict(s) remaining).`,
    });
  };

  const handleTriggerNewFeud = () => {
    if (!nextFeudCandidate) return;
    const { car, g1, g2 } = nextFeudCandidate;

    // Pick the non-elder (or second guest) to move out so elders retain front seats when possible
    const guestToMove = g2.needsFrontSeat && !g1.needsFrontSeat ? g1 : g2;

    const nextGuests = guests.map((g) => {
      if (g.id === g1.id) {
        return { ...g, avoidGuestIds: [...g.avoidGuestIds, g2.id] };
      }
      if (g.id === g2.id) {
        return { ...g, avoidGuestIds: [...g.avoidGuestIds, g1.id] };
      }
      return g;
    });

    const result = reshuffleAffectedCars(cars, nextGuests, assignments, {
      displacedGuestIds: [guestToMove.id],
      forceUnlockedCarIds: [car.id],
    });

    setGuests(nextGuests);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds(result.movedGuestIds);
    setAffectedCarIds(result.affectedCarIds);

    setBanner({
      id: Date.now(),
      tone: result.totalConflicts === 0 ? 'info' : 'warning',
      title: `New Family Feud: ${g1.name} ↔ ${g2.name}`,
      summary:
        result.totalConflicts === 0
          ? `Separated ${g1.name} and ${g2.name}! Reshuffled ${formatCarList(
              result.affectedCarIds,
              cars
            )} (${result.movedGuestIds.length} moved) with 0 conflicts.`
          : `Added feud between ${g1.name} and ${g2.name}, but ${result.totalConflicts} conflict(s) remain.`,
    });
  };

  const allSlipsWhatsappUrl = useMemo(() => {
    const text = formatAllWhatsAppSlips(
      cars,
      assignments,
      guestById,
      activeEventName
    );
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [cars, assignments, guestById, activeEventName]);

  const handleCopyAllSlips = async () => {
    const text = formatAllWhatsAppSlips(
      cars,
      assignments,
      guestById,
      activeEventName
    );
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleRequestLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice(
        'Browser geolocation is unavailable — using default venue pickup hub.'
      );
      return;
    }

    setIsLocating(true);
    setLocationNotice('Requesting live GPS location for pickup pin...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setVenueLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          source: 'gps',
          accuracy: Math.round(position.coords.accuracy),
        });
        setIsLocating(false);
        setLocationNotice(
          `Live blue pickup pin placed (±${Math.round(
            position.coords.accuracy
          )}m accuracy).`
        );
      },
      (err) => {
        setIsLocating(false);
        setLocationNotice(
          err.code === 1
            ? 'Location permission denied — showing default venue pickup hub.'
            : 'Could not read GPS signal — showing default venue pickup hub.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  const openAddGuestModal = () => {
    setGuestModal({
      isOpen: true,
      mode: 'add',
      guest: null,
      carId: null,
    });
  };

  const openEditGuestModal = (guest: Guest, carId: string | null) => {
    setGuestModal({
      isOpen: true,
      mode: 'edit',
      guest,
      carId,
    });
  };

  const handleSaveGuest = ({ guest, targetCarId }: GuestFormSavePayload) => {
    const avoidSet = new Set(guest.avoidGuestIds);

    if (guestModal.mode === 'add') {
      const nextGuests = [
        ...guests.map((existing) =>
          avoidSet.has(existing.id) && !existing.avoidGuestIds.includes(guest.id)
            ? { ...existing, avoidGuestIds: [...existing.avoidGuestIds, guest.id] }
            : existing
        ),
        guest,
      ];

      if (targetCarId === 'auto') {
        const result = reshuffleAffectedCars(cars, nextGuests, assignments, {
          displacedGuestIds: [guest.id],
        });
        setGuests(nextGuests);
        setAssignments(result.assignments);
        setUnassignedGuestIds(result.unassignedGuestIds);
        setMovedGuestIds(result.movedGuestIds);
        setAffectedCarIds(result.affectedCarIds);
        setBanner({
          id: Date.now(),
          tone: result.totalConflicts === 0 ? 'success' : 'warning',
          title: `Added ${guest.name}`,
          summary:
            result.totalConflicts === 0
              ? `Auto-assigned ${guest.name} to ${formatCarList(
                  result.affectedCarIds,
                  cars
                )} with 0 conflicts.`
              : `Added ${guest.name}; ${result.totalConflicts} conflict(s) detected with current fleet constraints.`,
        });
      } else {
        const nextAssignments: AssignmentMap = { ...assignments };
        const nextUnassigned = [...unassignedGuestIds];
        if (targetCarId === 'unassigned') {
          nextUnassigned.push(guest.id);
        } else {
          nextAssignments[targetCarId] = [
            ...(nextAssignments[targetCarId] || []),
            guest.id,
          ];
        }
        setGuests(nextGuests);
        setAssignments(nextAssignments);
        setUnassignedGuestIds(nextUnassigned);
        setMovedGuestIds([guest.id]);
        setAffectedCarIds(targetCarId === 'unassigned' ? [] : [targetCarId]);
        setBanner({
          id: Date.now(),
          tone: 'info',
          title: `Added ${guest.name}`,
          summary:
            targetCarId === 'unassigned'
              ? `Added ${guest.name} to the unassigned tray.`
              : `Placed ${guest.name} directly into ${formatCarList(
                  [targetCarId],
                  cars
                )}.`,
        });
      }

      setGuestModal((prev) => ({ ...prev, isOpen: false }));
      return;
    }

    // Edit existing guest with symmetric feud updates
    const nextGuests = guests.map((existing) => {
      if (existing.id === guest.id) return guest;
      const hasThis = existing.avoidGuestIds.includes(guest.id);
      const shouldHave = avoidSet.has(existing.id);
      if (shouldHave && !hasThis) {
        return {
          ...existing,
          avoidGuestIds: [...existing.avoidGuestIds, guest.id],
        };
      }
      if (!shouldHave && hasThis) {
        return {
          ...existing,
          avoidGuestIds: existing.avoidGuestIds.filter((id) => id !== guest.id),
        };
      }
      return existing;
    });

    const prevCarId = guestModal.carId ?? 'unassigned';
    const nextAssignments: AssignmentMap = {};
    for (const [cId, ids] of Object.entries(assignments)) {
      nextAssignments[cId] = ids.filter((id) => id !== guest.id);
    }
    let nextUnassigned = unassignedGuestIds.filter((id) => id !== guest.id);

    if (targetCarId === 'unassigned') {
      nextUnassigned = [...nextUnassigned, guest.id];
    } else if (targetCarId !== 'auto') {
      nextAssignments[targetCarId] = [
        ...(nextAssignments[targetCarId] || []),
        guest.id,
      ];
    }

    const carChanged = prevCarId !== targetCarId;
    const touchedCars = Array.from(
      new Set(
        [prevCarId, targetCarId].filter(
          (id) => id && id !== 'unassigned' && id !== 'auto'
        )
      )
    );

    setGuests(nextGuests);
    setAssignments(nextAssignments);
    setUnassignedGuestIds(nextUnassigned);
    if (carChanged) {
      setMovedGuestIds([guest.id]);
      setAffectedCarIds(touchedCars);
    }

    setBanner({
      id: Date.now(),
      tone: 'info',
      title: `Updated ${guest.name}`,
      summary: carChanged
        ? `Moved ${guest.name} to ${
            targetCarId === 'unassigned'
              ? 'Unassigned Tray'
              : formatCarList([targetCarId], cars)
          } and re-validated rules.`
        : `Saved changes for ${guest.name} and re-validated car rules.`,
    });
    setGuestModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleDeleteGuest = (guestId: string) => {
    const targetName = guestById.get(guestId)?.name || 'Guest';
    const nextGuests = guests
      .filter((g) => g.id !== guestId)
      .map((g) => ({
        ...g,
        avoidGuestIds: g.avoidGuestIds.filter((id) => id !== guestId),
      }));

    const nextAssignments: AssignmentMap = {};
    for (const [cId, ids] of Object.entries(assignments)) {
      nextAssignments[cId] = ids.filter((id) => id !== guestId);
    }
    const nextUnassigned = unassignedGuestIds.filter((id) => id !== guestId);

    setGuests(nextGuests);
    setAssignments(nextAssignments);
    setUnassignedGuestIds(nextUnassigned);
    setMovedGuestIds((prev) => prev.filter((id) => id !== guestId));
    setGuestModal((prev) => ({ ...prev, isOpen: false }));
    setBanner({
      id: Date.now(),
      tone: 'info',
      title: `Removed ${targetName}`,
      summary: `${targetName} was removed from the convoy manifest.`,
    });
  };

  const openAddCarModal = () => {
    setCarModal({
      isOpen: true,
      mode: 'add',
      car: null,
    });
  };

  const openEditCarModal = (car: Car) => {
    setCarModal({
      isOpen: true,
      mode: 'edit',
      car,
    });
  };

  const handleSaveCar = (savedCar: Car, mode: 'add' | 'edit') => {
    if (mode === 'add') {
      const nextCars = [...cars, savedCar];
      const nextAssignments: AssignmentMap = {
        ...assignments,
        [savedCar.id]: [],
      };
      setCars(nextCars);
      setAssignments(nextAssignments);
      setAffectedCarIds([savedCar.id]);
      setBanner({
        id: Date.now(),
        tone: 'success',
        title: `Added ${savedCar.label} (${savedCar.name})`,
        summary: `Added to fleet at ${savedCar.gate} with Driver ${savedCar.driver} (${savedCar.seatCapacity} seats, ${savedCar.trunkCapacity} trunk · ${savedCar.status}).`,
      });
      setCarModal((prev) => ({ ...prev, isOpen: false }));
      return;
    }

    const prevCar = cars.find((c) => c.id === savedCar.id);
    const nextCars = cars.map((c) =>
      c.id === savedCar.id ? savedCar : c
    );

    const wasActiveNowDisabled =
      prevCar?.status !== 'Disabled' && savedCar.status === 'Disabled';
    const existingPassengers = assignments[savedCar.id] || [];

    if (wasActiveNowDisabled && existingPassengers.length > 0) {
      const result = reshuffleAffectedCars(nextCars, guests, assignments, {
        displacedGuestIds: existingPassengers,
      });
      setCars(nextCars);
      setAssignments(result.assignments);
      setUnassignedGuestIds(result.unassignedGuestIds);
      setMovedGuestIds(result.movedGuestIds);
      setAffectedCarIds(result.affectedCarIds);
      const receiving = result.affectedCarIds.filter(
        (id) => id !== savedCar.id
      );
      setBanner({
        id: Date.now(),
        tone: 'warning',
        title: `${savedCar.label} Marked Disabled`,
        summary:
          result.totalConflicts === 0
            ? `Reassigned ${existingPassengers.length} passenger(s) to ${formatCarList(
                receiving,
                nextCars
              )} with 0 conflicts.`
            : `Reassigned ${
                existingPassengers.length - result.unassignedGuestIds.length
              } of ${existingPassengers.length} passenger(s); ${result.totalConflicts} conflict(s) remain.`,
      });
    } else {
      setCars(nextCars);
      setBanner({
        id: Date.now(),
        tone: 'info',
        title: `Updated ${savedCar.label} (${savedCar.name})`,
        summary: `Saved driver (${savedCar.driver}), ${savedCar.gate}, ${savedCar.seatCapacity} seats, ${savedCar.trunkCapacity} trunk (${savedCar.status}).`,
      });
    }

    setCarModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleDeleteCar = (carId: string) => {
    const targetCar = cars.find((c) => c.id === carId);
    if (!targetCar) return;

    const displacedIds = assignments[carId] || [];
    const nextCars = cars.filter((c) => c.id !== carId);
    const cleanedAssignments: AssignmentMap = {};
    for (const [cId, ids] of Object.entries(assignments)) {
      if (cId !== carId) cleanedAssignments[cId] = ids;
    }

    if (displacedIds.length > 0) {
      const result = reshuffleAffectedCars(
        nextCars,
        guests,
        cleanedAssignments,
        { displacedGuestIds: displacedIds }
      );
      setCars(nextCars);
      setAssignments(result.assignments);
      setUnassignedGuestIds(result.unassignedGuestIds);
      setMovedGuestIds(result.movedGuestIds);
      setAffectedCarIds(result.affectedCarIds);
      setBanner({
        id: Date.now(),
        tone: result.totalConflicts === 0 ? 'info' : 'warning',
        title: `Removed ${targetCar.label} (${targetCar.name})`,
        summary:
          result.totalConflicts === 0
            ? `Removed ${targetCar.label} and reassigned ${displacedIds.length} passenger(s) to ${formatCarList(
                result.affectedCarIds,
                nextCars
              )} with 0 conflicts.`
            : `Removed ${targetCar.label}; ${result.unassignedGuestIds.length} passenger(s) moved to overflow tray.`,
      });
    } else {
      setCars(nextCars);
      setAssignments(cleanedAssignments);
      setBanner({
        id: Date.now(),
        tone: 'info',
        title: `Removed ${targetCar.label} (${targetCar.name})`,
        summary: `${targetCar.label} was removed from the convoy fleet.`,
      });
    }

    setCarModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleCycleCarStatus = (carId: string) => {
    const target = cars.find((c) => c.id === carId);
    if (!target || target.status === 'Disabled') return;

    const nextStatus =
      target.status === 'Ready'
        ? ('Boarding' as const)
        : target.status === 'Boarding'
        ? ('Departed' as const)
        : ('Ready' as const);

    const nextCars = cars.map((c) =>
      c.id === carId ? { ...c, status: nextStatus } : c
    );
    setCars(nextCars);

    if (nextStatus === 'Departed' && unassignedGuestIds.length === 0) {
      const assignedTotal = carEvaluations.reduce(
        (sum, item) => sum + item.assigned.length,
        0
      );
      const departedTotal = carEvaluations.reduce((sum, item) => {
        const status = item.car.id === carId ? nextStatus : item.car.status;
        return status === 'Departed' ? sum + item.assigned.length : sum;
      }, 0);
      if (assignedTotal > 0 && departedTotal === assignedTotal) {
        triggerCelebration();
        setBanner({
          id: Date.now(),
          tone: 'success',
          title: `All ${activeEventName} Cars Departed!`,
          summary: `100% of guests (${departedTotal}/${assignedTotal}) are safely on their way with zero left behind.`,
        });
      }
    }
  };

  const handleParseAndAddMessage = async (message: string, apiKey: string) => {
    const parsed = await parseWhatsAppMessage(
      message,
      apiKey,
      guests,
      availableStops
    );

    if (parsed.guests.length === 0) {
      throw new Error('Could not find any guest details in that message.');
    }

    const baseTs = Date.now().toString(36);
    const createdGuests: Guest[] = parsed.guests.map((draft, idx) => ({
      id: `g-ai-${baseTs}-${idx}`,
      name: draft.name,
      familyGroup: draft.familyGroup,
      dropStop: draft.dropStop,
      luggageSize: draft.luggageSize,
      needsFrontSeat: draft.needsFrontSeat,
      avoidGuestIds: resolveAvoidGuestIds(draft.avoidGuestNames, guests),
    }));

    // Also resolve any intra-batch avoid references and bidirectional links
    const combinedPool = [...guests, ...createdGuests];
    for (let i = 0; i < createdGuests.length; i++) {
      const intraIds = resolveAvoidGuestIds(
        parsed.guests[i].avoidGuestNames,
        combinedPool
      );
      createdGuests[i].avoidGuestIds = Array.from(
        new Set([...createdGuests[i].avoidGuestIds, ...intraIds])
      ).filter((id) => id !== createdGuests[i].id);
    }

    const nextGuests = [
      ...guests.map((existing) => {
        const avoidingCreated = createdGuests
          .filter((cg) => cg.avoidGuestIds.includes(existing.id))
          .map((cg) => cg.id);
        if (avoidingCreated.length === 0) return existing;
        return {
          ...existing,
          avoidGuestIds: Array.from(
            new Set([...existing.avoidGuestIds, ...avoidingCreated])
          ),
        };
      }),
      ...createdGuests,
    ];

    const result = reshuffleAffectedCars(cars, nextGuests, assignments, {
      displacedGuestIds: createdGuests.map((g) => g.id),
    });

    setGuests(nextGuests);
    setAssignments(result.assignments);
    setUnassignedGuestIds(result.unassignedGuestIds);
    setMovedGuestIds(result.movedGuestIds);
    setAffectedCarIds(result.affectedCarIds);
    setIsAiModalOpen(false);

    const modePrefix = parsed.usedGemini ? 'AI parsed' : 'Smart Parser extracted';
    const summaryText =
      createdGuests.length === 1
        ? (() => {
            const g = createdGuests[0];
            const parts = [
              `${g.luggageSize} ${g.luggageSize === 1 ? 'bag' : 'bags'}`,
              g.dropStop,
            ];
            if (g.needsFrontSeat) parts.push('Front Seat');
            const assignedCar = cars.find((c) =>
              (result.assignments[c.id] || []).includes(g.id)
            );
            const targetText = assignedCar
              ? `Assigned to ${assignedCar.label}`
              : 'Placed in Overflow Tray';
            return `${modePrefix} ${g.name} (${parts.join(', ')}) -> ${targetText} with ${result.totalConflicts} conflict${result.totalConflicts === 1 ? '' : 's'}!`;
          })()
        : `${modePrefix} ${createdGuests.length} guests (${createdGuests
            .map((g) => g.name)
            .join(', ')}) -> Assigned across ${formatCarList(
            result.affectedCarIds,
            cars
          )} with ${result.totalConflicts} conflict${result.totalConflicts === 1 ? '' : 's'}.`;

    if (result.totalConflicts === 0) {
      triggerCelebration();
    }

    setBanner({
      id: Date.now(),
      tone: result.totalConflicts === 0 ? 'success' : 'warning',
      title: parsed.usedGemini
        ? 'AI WhatsApp Parser Complete'
        : 'WhatsApp Message Parsed (Demo Mode)',
      summary: parsed.fallbackNote
        ? `${summaryText} (${parsed.fallbackNote})`
        : summaryText,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF4EE] text-[#2A1F1A] relative overflow-x-hidden">
      {/* Warm Cream Studio Canvas */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FAF4EE]"
      />

      {/* Minimalist Floating Top Navigation Bar */}
      <header className="sticky top-0 z-30 pt-4 px-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 rounded-3xl lg:rounded-full bg-[#F4EBE1]/95 backdrop-blur-sm border border-[#EADFD5] shadow-sm px-4 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          {/* Zone 1: Crest Logo + Title + Compact Event Selector */}
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#EADFD5] bg-[#2A1F1A]">
              <img
                src={chalogharLogo}
                alt="ChaloGhar logo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover scale-[1.16]"
              />
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2A1F1A] whitespace-nowrap">
              ChaloGhar
            </h1>

            <select
              id="event-type-select"
              aria-label="Event Type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventTypeOption)}
              className="rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#2A1F1A] transition-colors hover:border-[#C86420] focus:border-[#C86420] focus:outline-none focus:ring-1 focus:ring-[#C86420] cursor-pointer"
            >
              {EVENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {eventType === 'Custom Event' && (
              <input
                type="text"
                value={customEventName}
                onChange={(e) => setCustomEventName(e.target.value)}
                placeholder="Occasion name..."
                aria-label="Custom Event Name"
                className="w-36 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
            )}
          </div>

          {/* Zone 2: Sleek 3-Tab Navigation Switcher */}
          <nav
            aria-label="Primary Pages"
            className="inline-flex items-center self-start lg:self-auto rounded-full border border-[#EADFD5] bg-[#FFFFFF] p-1 shrink-0 gap-1"
          >
            {(
              [
                {
                  id: 'convoy',
                  label: 'Convoy',
                  icon: CarFront,
                },
                {
                  id: 'map',
                  label: 'Live Map',
                  icon: MapPin,
                },
                {
                  id: 'guests',
                  label: 'Guests & Fleet',
                  icon: Users,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
                    isActive
                      ? 'bg-[#C86420] text-white shadow-sm'
                      : 'text-[#2A1F1A] hover:bg-[#FCEEE3]'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FCEEE3] text-[#C86420]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoAssign}
              className="group inline-flex items-center gap-2 rounded-full bg-[#C86420] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-white transition-transform duration-200 group-hover:scale-110" />
              Auto-Assign
            </button>

            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              className="group inline-flex items-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FCEEE3] hover:border-[#C86420]/40 hover:shadow-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                <Sparkles className="h-3 w-3 transition-transform duration-200 group-hover:scale-110" />
              </span>
              AI Paste
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6">
        {/* Shared Toast / Banner Notification */}
        {banner && (
          <div className="relative">
            {celebrationKey !== null && (
              <div
                key={celebrationKey}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -top-2 z-20 flex justify-center overflow-visible"
              >
                {[
                  { tx: '-150px', ty: '-26px', color: 'bg-[#C86420]' },
                  { tx: '-105px', ty: '-38px', color: 'bg-[#8A5A2B]' },
                  { tx: '-68px', ty: '-22px', color: 'bg-[#2A1F1A]' },
                  { tx: '-34px', ty: '-40px', color: 'bg-[#C86420]' },
                  { tx: '0px', ty: '-44px', color: 'bg-[#F5E6D3]' },
                  { tx: '38px', ty: '-36px', color: 'bg-[#C86420]' },
                  { tx: '76px', ty: '-24px', color: 'bg-[#8A5A2B]' },
                  { tx: '115px', ty: '-38px', color: 'bg-[#C86420]' },
                  { tx: '155px', ty: '-24px', color: 'bg-[#2A1F1A]' },
                  { tx: '-130px', ty: '-14px', color: 'bg-[#C86420]' },
                  { tx: '132px', ty: '-12px', color: 'bg-[#8A5A2B]' },
                  { tx: '16px', ty: '-26px', color: 'bg-[#C86420]' },
                ].map((p, idx) => (
                  <span
                    key={idx}
                    style={
                      {
                        '--tx': p.tx,
                        '--ty': p.ty,
                        animationDelay: `${idx * 25}ms`,
                      } as React.CSSProperties
                    }
                    className={`sparkle-particle absolute h-2 w-2 rounded-sm ${p.color}`}
                  />
                ))}
              </div>
            )}

            <div
              role="status"
              aria-live="polite"
              className="toast-enter flex items-start justify-between gap-4 rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] px-5 py-3.5 text-[#2A1F1A] shadow-sm transition-all duration-200"
            >
              <div className="flex items-start gap-3">
                {banner.tone === 'success' ? (
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#C86420] text-white shadow-xs">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                ) : banner.tone === 'warning' ? (
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FBEAE8] text-[#B84A39]">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                ) : (
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FCEEE3] text-[#C86420]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                )}
                <div>
                  <p className="text-sm font-semibold text-[#2A1F1A]">
                    {banner.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#786A5F]">
                    {banner.summary}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Dismiss notification"
                className="rounded-full p-1 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'convoy' && (
          <>
            {/* Top Stats Cards + Minimal Icon-Toolbar Row */}
            <section
              aria-label="Convoy Overview and Quick Actions"
              className="flex flex-col gap-4 xl:flex-row xl:items-stretch"
            >
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="flex items-center gap-4 rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-3xl font-bold leading-none tabular-nums text-[#2A1F1A]">
                      {stats.assignedCount}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#786A5F]">
                      Guests
                    </p>
                  </div>
                </div>

                {/* Live Peace Score Mini-Gauge Card */}
                <div className="flex items-center gap-3.5 rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                    <svg
                      className="-rotate-90 h-12 w-12"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="#F4EBE1"
                        strokeWidth="4"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke={stats.totalConflicts === 0 ? '#C86420' : '#B84A39'}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={125.66}
                        strokeDashoffset={
                          125.66 - (125.66 * stats.peaceScore) / 100
                        }
                        className="transition-all duration-500"
                      />
                    </svg>
                    {stats.totalConflicts === 0 ? (
                      <div className="absolute flex h-8 w-8 items-center justify-center rounded-xl bg-[#FCEEE3] text-[#C86420]">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                    ) : (
                      <div className="absolute flex h-8 w-8 items-center justify-center rounded-xl bg-[#FBEAE8] text-[#B84A39]">
                        <ShieldAlert className="h-4.5 w-4.5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-2xl sm:text-3xl font-bold leading-none tabular-nums text-[#2A1F1A]">
                      {stats.peaceScore}%
                    </p>
                    <p
                      className={`mt-1 text-xs font-semibold truncate ${
                        stats.totalConflicts === 0
                          ? 'text-[#786A5F]'
                          : 'text-[#B84A39]'
                      }`}
                      title={
                        stats.totalConflicts === 0
                          ? '100% Peace — 0 Conflicts'
                          : `${stats.totalConflicts} conflict(s) detected`
                      }
                    >
                      {stats.totalConflicts === 0 ? 'Peace Score' : 'Drama Alert!'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
                    <CarFront className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-3xl font-bold leading-none tabular-nums text-[#2A1F1A]">
                      {stats.activeCarCount}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#786A5F]">
                      Cars
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-3xl font-bold leading-none tabular-nums text-[#2A1F1A]">
                      {stats.totalLuggagePacked}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#786A5F]">
                      Bags
                    </p>
                  </div>
                </div>
              </div>

              {/* Minimal Icon + Label Toolbar Row */}
              <div
                aria-label="Quick Convoy Actions"
                className="grid grid-cols-2 sm:flex sm:flex-wrap xl:flex-nowrap items-center justify-center gap-2 rounded-3xl border border-[#EADFD5] bg-[#F4EBE1] p-3 shadow-xs shrink-0"
              >
                <button
                  type="button"
                  onClick={openAddGuestModal}
                  title="+ Guest"
                  aria-label="+ Guest"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#C86420] px-4 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B05315] hover:shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/20 text-white">
                    <UserPlus className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  </span>
                  <span>+ Guest</span>
                </button>

                <button
                  type="button"
                  onClick={openAddCarModal}
                  title="+ Car"
                  aria-label="+ Car"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FCEEE3] hover:border-[#C86420]/40 hover:shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FCEEE3] text-[#C86420]">
                    <CarFront className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  </span>
                  <span>+ Car</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyAllSlips}
                  title={copiedAll ? 'Copied All Slips' : 'Copy All'}
                  aria-label="Copy All"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FCEEE3] hover:border-[#C86420]/40 hover:shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
                >
                  {copiedAll ? (
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#C86420] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FCEEE3] text-[#C86420]">
                      <ClipboardCopy className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                    </span>
                  )}
                  <span>{copiedAll ? 'Copied' : 'Copy All'}</span>
                </button>

                <a
                  href={allSlipsWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Send All Slips on WhatsApp"
                  aria-label="Send All Slips on WhatsApp"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FCEEE3] hover:border-[#C86420]/40 hover:shadow-md whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FCEEE3] text-[#C86420]">
                    <MessageCircle className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  </span>
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset"
                  aria-label="Reset"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#2A1F1A] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FCEEE3] hover:border-[#C86420]/40 hover:shadow-md whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FCEEE3] text-[#C86420]">
                    <RotateCcw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-rotate-45" />
                  </span>
                  <span>Reset</span>
                </button>
              </div>
            </section>

            {/* Sleek Minimal Departure Progress Bar */}
            <section
              aria-label="Convoy Departure Progress"
              className="flex items-center gap-4 px-1"
            >
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#EADFD5]">
                <div
                  className="h-full rounded-full bg-[#C86420] transition-all duration-500 ease-out"
                  style={{
                    width: `${
                      stats.assignedCount > 0
                        ? Math.round(
                            (stats.departedGuestCount / stats.assignedCount) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {stats.allDeparted && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C86420] px-3 py-1 text-xs font-semibold text-white shadow-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />
                    All Clear
                  </span>
                )}
                <span className="font-mono text-xs font-semibold tabular-nums text-[#786A5F]">
                  {stats.departedGuestCount} / {stats.assignedCount} departed
                </span>
              </div>
            </section>

            {/* Slim Centered Chaos Simulator Pills */}
            <DramaBar
              lateUncleTriggered={lateUncleTriggered}
              car2Disabled={car2Disabled}
              canAddFeud={Boolean(nextFeudCandidate)}
              onTriggerLateUncle={handleTriggerLateUncle}
              onTriggerFlatTire={handleTriggerFlatTire}
              onTriggerNewFeud={handleTriggerNewFeud}
            />

            {/* Unassigned / Overflow Warning Tray */}
            {unassignedGuestIds.length > 0 && (
              <section className="rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] px-5 py-4 shadow-xs">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#2A1F1A]">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FBEAE8] text-[#B84A39]">
                    <ShieldAlert className="h-4 w-4" />
                  </span>
                  Overflow Guests Pending Ride ({unassignedGuestIds.length})
                </div>
                <p className="mt-1 text-xs text-[#786A5F]">
                  Current active fleet capacity cannot fit these guests without
                  breaking a hard rule. Reset scenario or adjust cars.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {unassignedGuestIds.map((id) => {
                    const g = guestById.get(id);
                    if (!g) return null;
                    return (
                      <span
                        key={g.id}
                        className="inline-flex items-center gap-2 rounded-full border border-[#EADFD5] bg-[#FAF4EE] px-3 py-1.5 text-xs text-[#2A1F1A]"
                      >
                        <span className="font-semibold">{g.name}</span>
                        <span className="text-[#786A5F]">· {g.dropStop}</span>
                        <span className="font-mono text-[#786A5F]">
                          · {g.luggageSize} bag{g.luggageSize === 1 ? '' : 's'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditGuestModal(g, null)}
                          aria-label={`Edit ${g.name}`}
                          className="rounded-full p-0.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#C86420] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Clean Stop Filter Pills */}
            <section
              aria-label="Filter by Drop Stop"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                onClick={() => setHighlightedStop(null)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                  effectiveHighlightedStop === null
                    ? 'border-[#C86420] bg-[#C86420] text-white shadow-xs'
                    : 'border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:bg-[#FCEEE3]'
                }`}
              >
                <span>All Stops</span>
              </button>
              {availableStops.map((stop) => {
                const isSelected = effectiveHighlightedStop === stop;
                return (
                  <button
                    key={stop}
                    type="button"
                    onClick={() =>
                      setHighlightedStop((prev) => (prev === stop ? null : stop))
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                      isSelected
                        ? 'border-[#C86420] bg-[#C86420] text-white shadow-xs'
                        : 'border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:bg-[#FCEEE3]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#FCEEE3] text-[#C86420]'
                      }`}
                    >
                      <MapPin className="h-2.5 w-2.5" />
                    </span>
                    <span>{stop}</span>
                  </button>
                );
              })}
            </section>

            {/* Fleet Grid */}
            <section aria-label="Fleet Assignment Cards">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 items-stretch">
                {carEvaluations.map(({ car, assigned, validation }, index) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    accentIndex={index}
                    guests={assigned}
                    validation={validation}
                    movedGuestSet={movedGuestSet}
                    guestById={guestById}
                    highlightedStop={effectiveHighlightedStop}
                    wasRecentlyAffected={affectedCarSet.has(car.id)}
                    eventName={activeEventName}
                    onEditGuest={(g, carId) => openEditGuestModal(g, carId)}
                    onEditCar={(c) => openEditCarModal(c)}
                    onCycleStatus={handleCycleCarStatus}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'map' && (
          <LiveRouteMap
            carEvaluations={carEvaluations}
            availableStops={availableStops}
            highlightedStop={effectiveHighlightedStop}
            eventName={activeEventName}
            venueLocation={venueLocation}
            isLocating={isLocating}
            locationNotice={locationNotice}
            onRequestLocation={handleRequestLocation}
            onSelectStop={(stop) => setHighlightedStop(stop)}
            onViewStopInConvoy={(stop) => {
              setHighlightedStop(stop);
              setActiveTab('convoy');
            }}
            onCycleStatus={handleCycleCarStatus}
          />
        )}

        {activeTab === 'guests' && (
          <GuestsFleetView
            guests={guests}
            guestById={guestById}
            carEvaluations={carEvaluations}
            assignments={assignments}
            unassignedGuestIds={unassignedGuestIds}
            onAddGuest={openAddGuestModal}
            onEditGuest={openEditGuestModal}
            onDeleteGuest={handleDeleteGuest}
            onAddCar={openAddCarModal}
            onEditCar={openEditCarModal}
            onDeleteCar={handleDeleteCar}
            onCycleCarStatus={handleCycleCarStatus}
            onOpenAiPaste={() => setIsAiModalOpen(true)}
          />
        )}
      </main>

      <GuestModal
        isOpen={guestModal.isOpen}
        mode={guestModal.mode}
        initialGuest={guestModal.guest}
        initialCarId={guestModal.carId}
        cars={cars}
        allGuests={guests}
        onClose={() => setGuestModal((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveGuest}
        onDelete={handleDeleteGuest}
      />

      <CarModal
        isOpen={carModal.isOpen}
        mode={carModal.mode}
        car={carModal.car}
        nextCarNumber={nextCarNumber}
        onClose={() => setCarModal((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveCar}
        onDelete={handleDeleteCar}
      />

      <AiMessageModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onParseAndAdd={handleParseAndAddMessage}
      />
    </div>
  );
}
