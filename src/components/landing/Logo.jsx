import { CarFront } from "lucide-react";

export function LogoMark({ className = "" }) {
  return (
    <span
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[2px] bg-white text-[#0A0A0A] ${className}`}
      aria-hidden="true"
    >
      <CarFront size={19} strokeWidth={2.1} />
    </span>
  );
}

export default function Logo({ tone = "dark", className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-[1.25rem] leading-none font-semibold tracking-[-0.04em] text-white">
        Ghar
        <span className={tone === "light" ? "text-[#A1A1AA]" : "text-[#A1A1AA]"}>
          Chalo
        </span>
      </span>
    </span>
  );
}
