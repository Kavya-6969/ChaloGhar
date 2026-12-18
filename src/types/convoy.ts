export type FamilyGroup = string;

export type DropStop = string;

export type CarStatus =
  | 'Ready'
  | 'Boarding'
  | 'Departed'
  | 'Reached Safely'
  | 'Disabled';

export interface Car {
  id: string;
  label: string;
  name: string;
  driver: string;
  driverPhone?: string;
  gate: string;
  gateLandmark?: string;
  boardingPin: string;
  seatCapacity: number;
  trunkCapacity: number;
  status: CarStatus;
  photoUrl?: string;
}

export interface Guest {
  id: string;
  name: string;
  familyGroup: FamilyGroup;
  dropStop: DropStop;
  luggageSize: number;
  needsFrontSeat: boolean;
  avoidGuestIds: string[];
  isLateAddition?: boolean;
}

export interface CarConflict {
  type: 'seats' | 'luggage' | 'frontSeat' | 'feud' | 'disabled';
  message: string;
}

export interface CarValidation {
  isValid: boolean;
  conflicts: CarConflict[];
  seatsUsed: number;
  luggageUsed: number;
  frontSeatCount: number;
  distinctStops: DropStop[];
}

export type AssignmentMap = Record<string, string[]>; // carId -> guestIds[]

export interface SolverResult {
  assignments: AssignmentMap;
  unassignedGuestIds: string[];
  movedGuestIds: string[];
  totalConflicts: number;
  affectedCarIds: string[];
}

export interface DramaBanner {
  id: number;
  tone: 'info' | 'warning' | 'success';
  title: string;
  summary: string;
}
