import { Disc, Users, Zap } from 'lucide-react';

interface DramaBarProps {
  lateUncleTriggered: boolean;
  car2Disabled: boolean;
  canAddFeud: boolean;
  onTriggerLateUncle: () => void;
  onTriggerFlatTire: () => void;
  onTriggerNewFeud: () => void;
}

export function DramaBar({
  lateUncleTriggered,
  car2Disabled,
  canAddFeud,
  onTriggerLateUncle,
  onTriggerFlatTire,
  onTriggerNewFeud,
}: DramaBarProps) {
  return (
    <section
      aria-label="Last-Minute Chaos Simulator"
      className="flex flex-wrap items-center justify-center gap-3"
    >
      <button
        type="button"
        disabled={lateUncleTriggered}
        onClick={onTriggerLateUncle}
        title="Add 3 late-arriving relatives & 4 bags"
        className={`group inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
          lateUncleTriggered
            ? 'cursor-not-allowed border-[#EADFD5] bg-[#F4EBE1] text-[#786A5F]'
            : 'cursor-pointer border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:-translate-y-0.5 hover:border-[#C86420]/50 hover:bg-[#FCEEE3] hover:shadow-md'
        }`}
      >
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${
            lateUncleTriggered
              ? 'bg-[#EADFD5] text-[#786A5F]'
              : 'bg-[#FCEEE3] text-[#C86420] group-hover:scale-105'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
        </span>
        {lateUncleTriggered ? 'Late Uncle Added' : '+ Late Uncle'}
      </button>

      <button
        type="button"
        disabled={car2Disabled}
        onClick={onTriggerFlatTire}
        title="Disable Car 2 and reassign passengers"
        className={`group inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
          car2Disabled
            ? 'cursor-not-allowed border-[#EADFD5] bg-[#F4EBE1] text-[#786A5F]'
            : 'cursor-pointer border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:-translate-y-0.5 hover:border-[#B84A39]/40 hover:bg-[#FBEAE8]/60 hover:shadow-md'
        }`}
      >
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${
            car2Disabled
              ? 'bg-[#FBEAE8] text-[#B84A39]'
              : 'bg-[#FBEAE8] text-[#B84A39] group-hover:scale-105'
          }`}
        >
          <Disc className="h-3.5 w-3.5" />
        </span>
        {car2Disabled ? 'Car 2 Disabled' : 'Flat Tire'}
      </button>

      <button
        type="button"
        disabled={!canAddFeud}
        onClick={onTriggerNewFeud}
        title="Inject a new feud pair and separate affected passengers"
        className={`group inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86420] ${
          !canAddFeud
            ? 'cursor-not-allowed border-[#EADFD5] bg-[#F4EBE1] text-[#786A5F]'
            : 'cursor-pointer border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] hover:-translate-y-0.5 hover:border-[#B84A39]/40 hover:bg-[#FBEAE8]/60 hover:shadow-md'
        }`}
      >
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${
            !canAddFeud
              ? 'bg-[#EADFD5] text-[#786A5F]'
              : 'bg-[#FBEAE8] text-[#B84A39] group-hover:scale-105'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
        </span>
        New Feud
      </button>
    </section>
  );
}
