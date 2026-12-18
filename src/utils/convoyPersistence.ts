import { AssignmentMap, Car, CarStatus, Guest } from '../types/convoy';

export interface PersistedVenueLocation {
  lat: number;
  lng: number;
  source: 'default' | 'gps';
  accuracy?: number;
  areaName?: string;
}

export interface PersistedConvoyState {
  version: 1;
  eventType: string;
  customEventName: string;
  cars: Car[];
  guests: Guest[];
  assignments: AssignmentMap;
  unassignedGuestIds: string[];
  boardedGuestIds: string[];
  lateUncleTriggered: boolean;
  heavyFog?: boolean;
  venueLocation?: PersistedVenueLocation;
}

export const CONVOY_STORAGE_KEY = 'chaloghar_convoy_state_v1';
const SHARE_HASH_PREFIX = '#convoy=';

const VALID_CAR_STATUSES: ReadonlySet<CarStatus> = new Set([
  'Ready',
  'Boarding',
  'Departed',
  'Reached Safely',
  'Disabled',
]);

function deriveStablePin(carId: string): string {
  let hash = 0;
  for (let i = 0; i < carId.length; i++) {
    hash = (hash * 31 + carId.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

function isValidCar(item: unknown): item is Car {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.label === 'string' &&
    typeof c.name === 'string' &&
    typeof c.driver === 'string' &&
    typeof c.gate === 'string' &&
    typeof c.seatCapacity === 'number' &&
    Number.isFinite(c.seatCapacity) &&
    typeof c.trunkCapacity === 'number' &&
    Number.isFinite(c.trunkCapacity) &&
    typeof c.status === 'string' &&
    VALID_CAR_STATUSES.has(c.status as CarStatus)
  );
}

function isValidGuest(item: unknown): item is Guest {
  if (!item || typeof item !== 'object') return false;
  const g = item as Record<string, unknown>;
  return (
    typeof g.id === 'string' &&
    typeof g.name === 'string' &&
    typeof g.familyGroup === 'string' &&
    typeof g.dropStop === 'string' &&
    typeof g.luggageSize === 'number' &&
    Number.isFinite(g.luggageSize) &&
    typeof g.needsFrontSeat === 'boolean' &&
    Array.isArray(g.avoidGuestIds)
  );
}

function sanitizePersistedState(raw: unknown): PersistedConvoyState | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  if (!Array.isArray(data.cars) || !Array.isArray(data.guests)) {
    return null;
  }

  const cars = data.cars.filter(isValidCar).map((car) => ({
    ...car,
    boardingPin:
      typeof car.boardingPin === 'string' && /^\d{4}$/.test(car.boardingPin)
        ? car.boardingPin
        : deriveStablePin(car.id),
    ...(typeof car.driverPhone === 'string' && car.driverPhone.trim()
      ? { driverPhone: car.driverPhone.trim() }
      : {}),
    ...(typeof car.gateLandmark === 'string' && car.gateLandmark.trim()
      ? { gateLandmark: car.gateLandmark.trim() }
      : {}),
  }));
  const guests = data.guests.filter(isValidGuest).map((g) => ({
    ...g,
    avoidGuestIds: g.avoidGuestIds.filter(
      (id): id is string => typeof id === 'string'
    ),
  }));

  if (cars.length === 0) return null;

  const carIdSet = new Set(cars.map((c) => c.id));
  const guestIdSet = new Set(guests.map((g) => g.id));

  const assignments: AssignmentMap = {};
  for (const c of cars) {
    assignments[c.id] = [];
  }

  if (data.assignments && typeof data.assignments === 'object') {
    for (const [carId, list] of Object.entries(
      data.assignments as Record<string, unknown>
    )) {
      if (!carIdSet.has(carId) || !Array.isArray(list)) continue;
      assignments[carId] = list.filter(
        (id): id is string => typeof id === 'string' && guestIdSet.has(id)
      );
    }
  }

  const assignedSet = new Set(Object.values(assignments).flat());

  const unassignedGuestIds = Array.isArray(data.unassignedGuestIds)
    ? data.unassignedGuestIds.filter(
        (id): id is string =>
          typeof id === 'string' && guestIdSet.has(id) && !assignedSet.has(id)
      )
    : guests.filter((g) => !assignedSet.has(g.id)).map((g) => g.id);

  const boardedGuestIds = Array.isArray(data.boardedGuestIds)
    ? data.boardedGuestIds.filter(
        (id): id is string => typeof id === 'string' && guestIdSet.has(id)
      )
    : [];

  let venueLocation: PersistedVenueLocation | undefined;
  if (data.venueLocation && typeof data.venueLocation === 'object') {
    const v = data.venueLocation as Record<string, unknown>;
    if (
      typeof v.lat === 'number' &&
      Number.isFinite(v.lat) &&
      typeof v.lng === 'number' &&
      Number.isFinite(v.lng)
    ) {
      venueLocation = {
        lat: v.lat,
        lng: v.lng,
        source: v.source === 'gps' ? 'gps' : 'default',
        ...(typeof v.accuracy === 'number' ? { accuracy: v.accuracy } : {}),
        ...(typeof v.areaName === 'string' ? { areaName: v.areaName } : {}),
      };
    }
  }

  return {
    version: 1,
    eventType:
      typeof data.eventType === 'string' ? data.eventType : 'Winter Wedding',
    customEventName:
      typeof data.customEventName === 'string'
        ? data.customEventName
        : 'Family Gathering',
    cars,
    guests,
    assignments,
    unassignedGuestIds,
    boardedGuestIds,
    lateUncleTriggered: Boolean(data.lateUncleTriggered),
    ...(typeof data.heavyFog === 'boolean' ? { heavyFog: data.heavyFog } : {}),
    ...(venueLocation ? { venueLocation } : {}),
  };
}

export function loadLocalConvoyState(): PersistedConvoyState | null {
  try {
    const raw = window.localStorage.getItem(CONVOY_STORAGE_KEY);
    if (!raw) return null;
    return sanitizePersistedState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalConvoyState(state: PersistedConvoyState): void {
  try {
    window.localStorage.setItem(CONVOY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeConvoyShareUrl(state: PersistedConvoyState): string {
  const payload = JSON.stringify(state);
  const encoded = toBase64Url(payload);
  return `${window.location.origin}${window.location.pathname}${SHARE_HASH_PREFIX}${encoded}`;
}

export function decodeConvoyFromHash(
  hash: string = window.location.hash
): PersistedConvoyState | null {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) return null;
  try {
    const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim();
    if (!encoded) return null;
    const json = fromBase64Url(encoded);
    return sanitizePersistedState(JSON.parse(json));
  } catch {
    return null;
  }
}
