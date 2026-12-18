import {
  AssignmentMap,
  Car,
  CarConflict,
  CarValidation,
  DropStop,
  Guest,
  SolverResult,
} from '../types/convoy';

export function hasFeud(a: Guest, b: Guest): boolean {
  return (
    a.id !== b.id &&
    (a.avoidGuestIds.includes(b.id) || b.avoidGuestIds.includes(a.id))
  );
}

export function validateCar(car: Car, assignedGuests: Guest[]): CarValidation {
  const conflicts: CarConflict[] = [];
  const seatsUsed = assignedGuests.length;
  const luggageUsed = assignedGuests.reduce((sum, g) => sum + g.luggageSize, 0);
  const frontSeatCount = assignedGuests.filter((g) => g.needsFrontSeat).length;
  const distinctStops = Array.from(
    new Set(assignedGuests.map((g) => g.dropStop))
  ) as DropStop[];

  if (car.status === 'Disabled' && seatsUsed > 0) {
    conflicts.push({
      type: 'disabled',
      message: 'Car is disabled',
    });
  }

  if (seatsUsed > car.seatCapacity) {
    conflicts.push({
      type: 'seats',
      message: `Seats exceeded (${seatsUsed}/${car.seatCapacity})`,
    });
  }

  if (luggageUsed > car.trunkCapacity) {
    conflicts.push({
      type: 'luggage',
      message: `Trunk overloaded (${luggageUsed}/${car.trunkCapacity})`,
    });
  }

  if (frontSeatCount > 1) {
    conflicts.push({
      type: 'frontSeat',
      message: `${frontSeatCount} elders need front seat (max 1)`,
    });
  }

  for (let i = 0; i < assignedGuests.length; i++) {
    for (let j = i + 1; j < assignedGuests.length; j++) {
      if (hasFeud(assignedGuests[i], assignedGuests[j])) {
        conflicts.push({
          type: 'feud',
          message: `Feud: ${assignedGuests[i].name} ↔ ${assignedGuests[j].name}`,
        });
      }
    }
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
    seatsUsed,
    luggageUsed,
    frontSeatCount,
    distinctStops,
  };
}

function isCarAssignable(car: Car): boolean {
  return car.status === 'Ready' || car.status === 'Boarding';
}

function canPlaceGuestInCar(
  car: Car,
  currentGuests: Guest[],
  candidate: Guest
): boolean {
  if (!isCarAssignable(car)) return false;
  if (currentGuests.length + 1 > car.seatCapacity) return false;

  const currentLuggage = currentGuests.reduce((s, g) => s + g.luggageSize, 0);
  if (currentLuggage + candidate.luggageSize > car.trunkCapacity) return false;

  if (candidate.needsFrontSeat) {
    if (currentGuests.some((g) => g.needsFrontSeat)) return false;
  }

  if (currentGuests.some((g) => hasFeud(g, candidate))) return false;

  return true;
}

function canReplaceGroupInCar(car: Car, nextGuests: Guest[]): boolean {
  if (!isCarAssignable(car)) return false;
  if (nextGuests.length > car.seatCapacity) return false;
  const luggage = nextGuests.reduce((s, g) => s + g.luggageSize, 0);
  if (luggage > car.trunkCapacity) return false;
  const frontCount = nextGuests.filter((g) => g.needsFrontSeat).length;
  if (frontCount > 1) return false;
  for (let i = 0; i < nextGuests.length; i++) {
    for (let j = i + 1; j < nextGuests.length; j++) {
      if (hasFeud(nextGuests[i], nextGuests[j])) return false;
    }
  }
  return true;
}

function scoreSoftAssignments(
  cars: Car[],
  assignments: AssignmentMap,
  guestById: Map<string, Guest>
): number {
  let score = 0;
  for (const car of cars) {
    if (!isCarAssignable(car)) continue;
    const ids = assignments[car.id] || [];
    if (ids.length === 0) continue;

    const list = ids.map((id) => guestById.get(id)!).filter(Boolean);
    const stops = new Set(list.map((g) => g.dropStop));
    // Strong penalty for each extra stop beyond 1
    score -= Math.max(0, stops.size - 1) * 1000;

    // Reward same-family clustering inside a car
    const familyCounts = new Map<string, number>();
    for (const g of list) {
      familyCounts.set(g.familyGroup, (familyCounts.get(g.familyGroup) || 0) + 1);
    }
    for (const count of familyCounts.values()) {
      if (count > 1) {
        score += (count * (count - 1)) * 60;
      }
    }

    // Slight preference for balanced car usage over leaving a ready car empty when stops split
    if (stops.size === 1) {
      score += 40;
    }
  }
  return score;
}

function scorePlacementChoice(
  car: Car,
  carGuests: Guest[],
  candidate: Guest,
  allCarMap: Map<string, Guest[]>,
  previousCarId?: string
): number {
  let score = 0;

  const hasSameStop = carGuests.some((g) => g.dropStop === candidate.dropStop);
  const existingStops = new Set(carGuests.map((g) => g.dropStop));

  if (carGuests.length === 0) {
    // Empty car: check if another car already serves this stop and still has room
    let otherCarServesStop = false;
    for (const [otherId, list] of allCarMap.entries()) {
      if (otherId !== car.id && list.some((g) => g.dropStop === candidate.dropStop)) {
        otherCarServesStop = true;
        break;
      }
    }
    score += otherCarServesStop ? 150 : 450;
  } else if (hasSameStop) {
    score += 700;
  } else {
    score -= existingStops.size * 420;
  }

  const sameFamilyCount = carGuests.filter(
    (g) => g.familyGroup === candidate.familyGroup
  ).length;
  score += sameFamilyCount * 110;

  if (previousCarId === car.id) {
    score += 35;
  }

  // Prefer tighter luggage fit when luggageSize > 0 so high-trunk cars aren't wasted on 0-bag guests
  const freeLuggageAfter =
    car.trunkCapacity -
    (carGuests.reduce((s, g) => s + g.luggageSize, 0) + candidate.luggageSize);
  if (candidate.luggageSize === 0) {
    score += freeLuggageAfter * 8;
  } else {
    score -= freeLuggageAfter * 4;
  }

  return score;
}

function computeMovedAndAffected(
  cars: Car[],
  previousAssignments: AssignmentMap | undefined,
  nextAssignments: AssignmentMap
): { movedGuestIds: string[]; affectedCarIds: string[] } {
  if (!previousAssignments) {
    return { movedGuestIds: [], affectedCarIds: [] };
  }

  const prevGuestToCar = new Map<string, string>();
  for (const [carId, gIds] of Object.entries(previousAssignments)) {
    for (const gId of gIds) {
      prevGuestToCar.set(gId, carId);
    }
  }

  const movedGuestIds: string[] = [];
  const affectedCarSet = new Set<string>();

  for (const car of cars) {
    const prevIds = previousAssignments[car.id] || [];
    const nextIds = nextAssignments[car.id] || [];
    const prevSet = new Set(prevIds);
    const nextSet = new Set(nextIds);

    const changed =
      prevIds.length !== nextIds.length ||
      nextIds.some((id) => !prevSet.has(id)) ||
      prevIds.some((id) => !nextSet.has(id));

    if (changed) {
      affectedCarSet.add(car.id);
    }

    for (const gId of nextIds) {
      const prevCar = prevGuestToCar.get(gId);
      if (prevCar !== car.id) {
        movedGuestIds.push(gId);
      }
    }
  }

  return {
    movedGuestIds,
    affectedCarIds: Array.from(affectedCarSet),
  };
}

function countTotalConflicts(
  cars: Car[],
  assignments: AssignmentMap,
  guestById: Map<string, Guest>,
  unassignedCount: number
): number {
  let total = unassignedCount;
  for (const car of cars) {
    const assigned = (assignments[car.id] || [])
      .map((id) => guestById.get(id)!)
      .filter(Boolean);
    const validation = validateCar(car, assigned);
    total += validation.conflicts.length;
  }
  return total;
}

function sortGuestsForAssignment(guests: Guest[]): Guest[] {
  return [...guests].sort((a, b) => {
    if (a.needsFrontSeat !== b.needsFrontSeat) {
      return a.needsFrontSeat ? -1 : 1;
    }
    if (a.avoidGuestIds.length !== b.avoidGuestIds.length) {
      return b.avoidGuestIds.length - a.avoidGuestIds.length;
    }
    if (a.luggageSize !== b.luggageSize) {
      return b.luggageSize - a.luggageSize;
    }
    if (a.dropStop !== b.dropStop) {
      return a.dropStop.localeCompare(b.dropStop);
    }
    if (a.familyGroup !== b.familyGroup) {
      return a.familyGroup.localeCompare(b.familyGroup);
    }
    return a.id.localeCompare(b.id);
  });
}

function rescueUnassignedGuests(
  activeCars: Car[],
  carGuestsMap: Map<string, Guest[]>,
  unassigned: Guest[]
): Guest[] {
  let remaining = [...unassigned];
  let progress = true;

  while (progress && remaining.length > 0) {
    progress = false;
    const stillUnassigned: Guest[] = [];

    for (const target of remaining) {
      let placed = false;

      // Direct placement attempt first
      for (const car of activeCars) {
        const list = carGuestsMap.get(car.id)!;
        if (canPlaceGuestInCar(car, list, target)) {
          list.push(target);
          placed = true;
          progress = true;
          break;
        }
      }

      if (placed) continue;

      // 1-hop relocation: move an existing guest from carA -> carB so target fits in carA
      for (const carA of activeCars) {
        if (placed) break;
        const listA = carGuestsMap.get(carA.id)!;
        for (let idx = 0; idx < listA.length; idx++) {
          if (placed) break;
          const mover = listA[idx];
          const listAWithoutMover = listA.filter((_, i) => i !== idx);
          if (!canPlaceGuestInCar(carA, listAWithoutMover, target)) continue;

          for (const carB of activeCars) {
            if (carB.id === carA.id) continue;
            const listB = carGuestsMap.get(carB.id)!;
            if (canPlaceGuestInCar(carB, listB, mover)) {
              carGuestsMap.set(carA.id, [...listAWithoutMover, target]);
              listB.push(mover);
              placed = true;
              progress = true;
              break;
            }
          }
        }
      }

      if (!placed) {
        stillUnassigned.push(target);
      }
    }

    remaining = stillUnassigned;
  }

  return remaining;
}

function optimizeSoftObjectives(
  activeCars: Car[],
  assignments: AssignmentMap,
  guestById: Map<string, Guest>,
  lockedCarIds: Set<string>
): AssignmentMap {
  const mutable: AssignmentMap = {};
  for (const [k, v] of Object.entries(assignments)) {
    mutable[k] = [...v];
  }

  const unlockedCars = activeCars.filter((c) => !lockedCarIds.has(c.id));
  if (unlockedCars.length < 2) return mutable;

  let currentScore = scoreSoftAssignments(activeCars, mutable, guestById);

  for (let pass = 0; pass < 30; pass++) {
    let improved = false;

    // Try 1-guest move between unlocked cars
    for (const carA of unlockedCars) {
      const idsA = mutable[carA.id];
      for (let i = 0; i < idsA.length; i++) {
        const gId = idsA[i];
        const guest = guestById.get(gId)!;
        const nextAIds = idsA.filter((id) => id !== gId);
        const nextAGuests = nextAIds.map((id) => guestById.get(id)!);

        for (const carB of unlockedCars) {
          if (carA.id === carB.id) continue;
          const idsB = mutable[carB.id];
          const guestsB = idsB.map((id) => guestById.get(id)!);
          if (!canPlaceGuestInCar(carB, guestsB, guest)) continue;

          const candidateMap: AssignmentMap = {
            ...mutable,
            [carA.id]: nextAIds,
            [carB.id]: [...idsB, gId],
          };
          if (!canReplaceGroupInCar(carA, nextAGuests)) continue;

          const candidateScore = scoreSoftAssignments(
            activeCars,
            candidateMap,
            guestById
          );
          if (candidateScore > currentScore) {
            mutable[carA.id] = candidateMap[carA.id];
            mutable[carB.id] = candidateMap[carB.id];
            currentScore = candidateScore;
            improved = true;
            break;
          }
        }
        if (improved) break;
      }
      if (improved) break;
    }

    if (improved) continue;

    // Try 1-for-1 swap between unlocked cars
    for (let c1 = 0; c1 < unlockedCars.length; c1++) {
      const carA = unlockedCars[c1];
      const idsA = mutable[carA.id];
      for (let c2 = c1 + 1; c2 < unlockedCars.length; c2++) {
        const carB = unlockedCars[c2];
        const idsB = mutable[carB.id];

        for (let i = 0; i < idsA.length; i++) {
          for (let j = 0; j < idsB.length; j++) {
            const gA = idsA[i];
            const gB = idsB[j];
            const nextAIds = [...idsA.slice(0, i), gB, ...idsA.slice(i + 1)];
            const nextBIds = [...idsB.slice(0, j), gA, ...idsB.slice(j + 1)];

            const nextAGuests = nextAIds.map((id) => guestById.get(id)!);
            const nextBGuests = nextBIds.map((id) => guestById.get(id)!);

            if (
              !canReplaceGroupInCar(carA, nextAGuests) ||
              !canReplaceGroupInCar(carB, nextBGuests)
            ) {
              continue;
            }

            const candidateMap: AssignmentMap = {
              ...mutable,
              [carA.id]: nextAIds,
              [carB.id]: nextBIds,
            };
            const candidateScore = scoreSoftAssignments(
              activeCars,
              candidateMap,
              guestById
            );
            if (candidateScore > currentScore) {
              mutable[carA.id] = nextAIds;
              mutable[carB.id] = nextBIds;
              currentScore = candidateScore;
              improved = true;
              break;
            }
          }
          if (improved) break;
        }
        if (improved) break;
      }
      if (improved) break;
    }

    if (!improved) break;
  }

  return mutable;
}

export function solveConvoyFull(
  cars: Car[],
  guests: Guest[],
  previousAssignments?: AssignmentMap
): SolverResult {
  const guestById = new Map(guests.map((g) => [g.id, g]));
  const prevGuestToCar = new Map<string, string>();
  if (previousAssignments) {
    for (const [carId, gIds] of Object.entries(previousAssignments)) {
      for (const gId of gIds) {
        prevGuestToCar.set(gId, carId);
      }
    }
  }

  const activeCars = cars.filter(isCarAssignable);
  const carGuestsMap = new Map<string, Guest[]>();
  const departedGuestIds = new Set<string>();

  for (const car of cars) {
    if (
      (car.status === 'Departed' || car.status === 'Reached Safely') &&
      previousAssignments
    ) {
      const lockedGuests = (previousAssignments[car.id] || [])
        .map((id) => guestById.get(id))
        .filter((g): g is Guest => Boolean(g));
      carGuestsMap.set(car.id, lockedGuests);
      for (const g of lockedGuests) {
        departedGuestIds.add(g.id);
      }
    } else {
      carGuestsMap.set(car.id, []);
    }
  }

  const sortedGuests = sortGuestsForAssignment(
    guests.filter((g) => !departedGuestIds.has(g.id))
  );
  const unassigned: Guest[] = [];

  for (const guest of sortedGuests) {
    let bestCar: Car | null = null;
    let bestScore = -Infinity;

    for (const car of activeCars) {
      const current = carGuestsMap.get(car.id)!;
      if (!canPlaceGuestInCar(car, current, guest)) continue;

      const score = scorePlacementChoice(
        car,
        current,
        guest,
        carGuestsMap,
        prevGuestToCar.get(guest.id)
      );

      if (score > bestScore) {
        bestScore = score;
        bestCar = car;
      }
    }

    if (bestCar) {
      carGuestsMap.get(bestCar.id)!.push(guest);
    } else {
      unassigned.push(guest);
    }
  }

  const remainingUnassigned = rescueUnassignedGuests(
    activeCars,
    carGuestsMap,
    unassigned
  );

  const rawAssignments: AssignmentMap = {};
  for (const car of cars) {
    rawAssignments[car.id] = (carGuestsMap.get(car.id) || []).map((g) => g.id);
  }

  const optimized = optimizeSoftObjectives(
    activeCars,
    rawAssignments,
    guestById,
    new Set()
  );

  const { movedGuestIds, affectedCarIds } = computeMovedAndAffected(
    cars,
    previousAssignments,
    optimized
  );

  return {
    assignments: optimized,
    unassignedGuestIds: remainingUnassigned.map((g) => g.id),
    movedGuestIds,
    totalConflicts: countTotalConflicts(
      cars,
      optimized,
      guestById,
      remainingUnassigned.length
    ),
    affectedCarIds,
  };
}

/**
 * Reshuffles ONLY the affected/receiving cars while keeping unaffected cars locked.
 * Used by the Drama/Delay Simulator buttons.
 */
export function reshuffleAffectedCars(
  cars: Car[],
  guests: Guest[],
  previousAssignments: AssignmentMap,
  options: {
    displacedGuestIds?: string[];
    forceUnlockedCarIds?: string[];
  } = {}
): SolverResult {
  const guestById = new Map(guests.map((g) => [g.id, g]));
  const activeCars = cars.filter(isCarAssignable);
  const forceUnlockedSet = new Set(options.forceUnlockedCarIds || []);
  const displacedSet = new Set(options.displacedGuestIds || []);

  // Build baseline map keeping valid existing guests in Ready/Boarding/Departed cars
  const carGuestsMap = new Map<string, Guest[]>();
  const alreadyPlacedIds = new Set<string>();
  const lockedCarIds = new Set<string>();

  for (const car of cars) {
    if (car.status === 'Departed' || car.status === 'Reached Safely') {
      const departedGuests = (previousAssignments[car.id] || [])
        .map((id) => guestById.get(id))
        .filter((g): g is Guest => Boolean(g));
      carGuestsMap.set(car.id, departedGuests);
      for (const g of departedGuests) {
        alreadyPlacedIds.add(g.id);
      }
      lockedCarIds.add(car.id);
      continue;
    }

    if (!isCarAssignable(car)) {
      carGuestsMap.set(car.id, []);
      continue;
    }

    const prevIds = previousAssignments[car.id] || [];
    const kept: Guest[] = [];
    for (const id of prevIds) {
      if (displacedSet.has(id)) continue;
      const g = guestById.get(id);
      if (!g) continue;
      if (canPlaceGuestInCar(car, kept, g)) {
        kept.push(g);
        alreadyPlacedIds.add(id);
      } else {
        displacedSet.add(id);
      }
    }
    carGuestsMap.set(car.id, kept);

    // Lock cars that aren't explicitly unlocked; we will only unlock cars that receive guests
    if (!forceUnlockedSet.has(car.id)) {
      lockedCarIds.add(car.id);
    }
  }

  // Collect all unassigned/displaced guests
  const toPlace = sortGuestsForAssignment(
    guests.filter((g) => !alreadyPlacedIds.has(g.id))
  );

  const unassigned: Guest[] = [];

  for (const guest of toPlace) {
    let bestCar: Car | null = null;
    let bestScore = -Infinity;

    for (const car of activeCars) {
      const current = carGuestsMap.get(car.id)!;
      if (!canPlaceGuestInCar(car, current, guest)) continue;

      const score = scorePlacementChoice(car, current, guest, carGuestsMap);
      if (score > bestScore) {
        bestScore = score;
        bestCar = car;
      }
    }

    if (bestCar) {
      carGuestsMap.get(bestCar.id)!.push(guest);
      lockedCarIds.delete(bestCar.id); // Only this receiving car became affected
    } else {
      unassigned.push(guest);
    }
  }

  // If any guest still couldn't fit without a swap, allow 1-hop swaps and unlock only touched cars
  let remainingUnassigned = unassigned;
  if (remainingUnassigned.length > 0) {
    const beforeRescue = new Map<string, string[]>();
    for (const car of activeCars) {
      beforeRescue.set(
        car.id,
        carGuestsMap.get(car.id)!.map((g) => g.id)
      );
    }

    remainingUnassigned = rescueUnassignedGuests(
      activeCars,
      carGuestsMap,
      remainingUnassigned
    );

    for (const car of activeCars) {
      const prev = beforeRescue.get(car.id)!;
      const next = carGuestsMap.get(car.id)!.map((g) => g.id);
      if (prev.length !== next.length || prev.some((id, idx) => id !== next[idx])) {
        lockedCarIds.delete(car.id);
      }
    }
  }

  const rawAssignments: AssignmentMap = {};
  for (const car of cars) {
    rawAssignments[car.id] = (carGuestsMap.get(car.id) || []).map((g) => g.id);
  }

  // Optimize soft objectives ONLY among unlocked (affected) cars
  const optimized = optimizeSoftObjectives(
    activeCars,
    rawAssignments,
    guestById,
    lockedCarIds
  );

  const { movedGuestIds, affectedCarIds } = computeMovedAndAffected(
    cars,
    previousAssignments,
    optimized
  );

  return {
    assignments: optimized,
    unassignedGuestIds: remainingUnassigned.map((g) => g.id),
    movedGuestIds,
    totalConflicts: countTotalConflicts(
      cars,
      optimized,
      guestById,
      remainingUnassigned.length
    ),
    affectedCarIds,
  };
}

export function buildWhatsAppSendUrl(
  text: string,
  driverPhone?: string
): string {
  const digits = (driverPhone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(text);
  if (!digits) {
    return `https://wa.me/?text=${encoded}`;
  }
  const stripped = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  const normalizedPhone =
    stripped.length === 10 ? `91${stripped}` : stripped;
  return `https://wa.me/${normalizedPhone}?text=${encoded}`;
}

export function formatWhatsAppSlip(
  car: Car,
  assignedGuests: Guest[],
  validation: CarValidation,
  eventName: string = 'Winter Wedding',
  mapsUrl?: string | null
): string {
  const cleanEvent = eventName.trim() || 'Family Gathering';
  const stopsText =
    validation.distinctStops.length > 0
      ? validation.distinctStops.join(' -> ')
      : 'No Stops';
  const gateText = car.gateLandmark?.trim()
    ? `${car.gate} (${car.gateLandmark.trim()})`
    : car.gate;
  const driverText = car.driverPhone?.trim()
    ? `${car.driver} (${car.driverPhone.trim()})`
    : car.driver;

  const header = [
    `*CHALOGHAR — ${cleanEvent.toUpperCase()} CONVOY SLIP*`,
    `*${car.label}: ${car.name}* | *PIN: ${car.boardingPin}*`,
    `Driver: ${driverText}`,
    `Pickup: ${gateText} | Status: ${car.status}`,
    `Route Stops: ${stopsText}`,
    `Seats: ${validation.seatsUsed}/${car.seatCapacity} | Luggage: ${validation.luggageUsed}/${car.trunkCapacity}`,
  ];

  if (car.status === 'Disabled') {
    return [...header, '', 'Status: DISABLED (Needs alternate vehicle)'].join('\n');
  }

  const passengerLines =
    assignedGuests.length > 0
      ? assignedGuests.map((g) => {
          const tags: string[] = [];
          if (g.needsFrontSeat) tags.push('Front Seat');
          tags.push(`${g.luggageSize} ${g.luggageSize === 1 ? 'bag' : 'bags'}`);
          return `- ${g.name} (${g.familyGroup}) -> ${g.dropStop} [${tags.join(', ')}]`;
        })
      : ['- No passengers assigned'];

  const statusLine = validation.isValid
    ? `Status: ${car.status} · Valid (0 Conflicts)`
    : `Status: ${car.status} · Attention Needed (${validation.conflicts.map((c) => c.message).join('; ')})`;

  const footer = mapsUrl ? [statusLine, `Route Map: ${mapsUrl}`] : [statusLine];

  return [...header, '', '*Passengers:*', ...passengerLines, '', ...footer].join(
    '\n'
  );
}

export function formatAllWhatsAppSlips(
  cars: Car[],
  assignments: AssignmentMap,
  guestById: Map<string, Guest>,
  eventName: string = 'Winter Wedding'
): string {
  const cleanEvent = eventName.trim() || 'Family Gathering';
  const activeSlips = cars
    .filter((car) => car.status !== 'Disabled')
    .map((car) => {
      const guests = (assignments[car.id] || [])
        .map((id) => guestById.get(id)!)
        .filter(Boolean);
      const validation = validateCar(car, guests);
      return formatWhatsAppSlip(car, guests, validation, cleanEvent);
    });

  return [
    `*CHALOGHAR — ${cleanEvent.toUpperCase()} CONVOY SLIP*`,
    '================================',
    ...activeSlips,
  ].join('\n\n');
}
