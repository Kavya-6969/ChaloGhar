import {
  AlertTriangle,
  Armchair,
  Briefcase,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { Guest } from '../types/convoy';

interface GuestChipProps {
  guest: Guest;
  isMoved: boolean;
  guestById: Map<string, Guest>;
  highlightedStop: string | null;
  onEdit: (guest: Guest) => void;
}

export function GuestChip({
  guest,
  isMoved,
  guestById,
  highlightedStop,
  onEdit,
}: GuestChipProps) {
  const isStopDimmed =
    highlightedStop !== null && guest.dropStop !== highlightedStop;

  const feudNames = guest.avoidGuestIds
    .map((id) => guestById.get(id)?.name)
    .filter(Boolean) as string[];

  return (
    <div
      className={`guest-settle group flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 transition-all duration-200 ${
        isMoved
          ? 'border-[#C86420] bg-[#FCEEE3]/40 shadow-xs'
          : 'border-[#EADFD5] bg-[#FFFFFF] hover:border-[#C86420]/40'
      } ${isStopDimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div className="min-w-0 flex-1 flex items-center gap-2.5">
        <span className="truncate text-sm font-semibold text-[#2A1F1A]">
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
          onClick={() => onEdit(guest)}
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
