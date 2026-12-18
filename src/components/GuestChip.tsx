import { useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Briefcase,
  Check,
  GripVertical,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { Guest } from '../types/convoy';

interface GuestChipProps {
  guest: Guest;
  carId: string;
  isMoved: boolean;
  isBoarded: boolean;
  isCarLocked: boolean;
  guestById: Map<string, Guest>;
  highlightedStop: string | null;
  onEdit: (guest: Guest) => void;
  onToggleBoarded: (guestId: string) => void;
  onDragStartGuest: (guestId: string, sourceCarId: string) => void;
  onDragEndGuest: () => void;
}

export function GuestChip({
  guest,
  carId,
  isMoved,
  isBoarded,
  isCarLocked,
  guestById,
  highlightedStop,
  onEdit,
  onToggleBoarded,
  onDragStartGuest,
  onDragEndGuest,
}: GuestChipProps) {
  const [isDragging, setIsDragging] = useState(false);

  const isStopDimmed =
    highlightedStop !== null && guest.dropStop !== highlightedStop;

  const feudNames = guest.avoidGuestIds
    .map((id) => guestById.get(id)?.name)
    .filter(Boolean) as string[];

  return (
    <div
      draggable={!isCarLocked}
      onDragStart={(e) => {
        if (isCarLocked) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', guest.id);
        setIsDragging(true);
        onDragStartGuest(guest.id, carId);
      }}
      onDragEnd={() => {
        setIsDragging(false);
        onDragEndGuest();
      }}
      title={
        isCarLocked
          ? `${guest.name} (car departed)`
          : `Drag ${guest.name} to another car to reassign`
      }
      className={`guest-settle group flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all duration-200 ${
        isDragging
          ? 'opacity-45 scale-[0.98] border-[#C86420] bg-[#FCEEE3]/60'
          : isMoved
          ? 'border-[#C86420] bg-[#FCEEE3]/40 shadow-xs'
          : isBoarded
          ? 'border-[#EADFD5] bg-[#FAF4EE]/80'
          : 'border-[#EADFD5] bg-[#FFFFFF] hover:border-[#C86420]/40'
      } ${!isCarLocked ? 'cursor-grab active:cursor-grabbing' : ''} ${
        isStopDimmed ? 'opacity-35' : ''
      }`}
    >
      <div className="min-w-0 flex-1 flex items-center gap-2">
        {!isCarLocked && (
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center text-[#786A5F]/50 group-hover:text-[#C86420] transition-colors"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBoarded(guest.id);
          }}
          aria-pressed={isBoarded}
          aria-label={
            isBoarded
              ? `Uncheck ${guest.name} from boarding list`
              : `Mark ${guest.name} as boarded`
          }
          title={isBoarded ? 'Boarded (click to uncheck)' : 'Mark boarded'}
          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
            isBoarded
              ? 'border-[#C86420] bg-[#C86420] text-[#FFFFFF]'
              : 'border-[#EADFD5] bg-[#FFFFFF] text-transparent hover:border-[#C86420]'
          }`}
        >
          <Check className="h-3 w-3" />
        </button>

        <span
          className={`truncate text-sm font-semibold ${
            isBoarded ? 'text-[#786A5F] line-through decoration-[#C86420]/50' : 'text-[#2A1F1A]'
          }`}
        >
          {guest.name}
        </span>

        <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[#786A5F]">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              highlightedStop === guest.dropStop
                ? 'bg-[#C86420]'
                : 'bg-[#EADFD5]'
            }`}
          />
          <span
            className={
              highlightedStop === guest.dropStop
                ? 'font-semibold text-[#2A1F1A]'
                : undefined
            }
          >
            {guest.dropStop}
          </span>
        </span>

        {isMoved && (
          <span
            title="Recently moved"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]"
          >
            <Sparkles className="h-3 w-3" />
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {guest.needsFrontSeat && (
          <span
            title="Needs Front Seat"
            aria-label="Needs Front Seat"
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#FCEEE3] text-[#C86420]"
          >
            <Armchair className="h-3.5 w-3.5" />
          </span>
        )}

        {feudNames.length > 0 && (
          <span
            title={`Avoids sharing a car with: ${feudNames.join(', ')}`}
            aria-label={`Avoids ${feudNames.join(', ')}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#FBEAE8] text-[#B84A39]"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
          </span>
        )}

        <span
          className="inline-flex h-7 items-center gap-1 rounded-xl border border-[#EADFD5] bg-[#FAF4EE] px-2 font-mono text-xs font-bold tabular-nums text-[#2A1F1A]"
          title={`${guest.luggageSize} ${
            guest.luggageSize === 1 ? 'bag' : 'bags'
          }`}
        >
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
            <Briefcase className="h-2.5 w-2.5" />
          </span>
          <span>{guest.luggageSize}</span>
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(guest);
          }}
          aria-label={`Edit ${guest.name}`}
          title={`Edit ${guest.name}`}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#C86420] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420]"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
