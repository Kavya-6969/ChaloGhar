import { ArrowRight } from "lucide-react";
import PillButton from "./PillButton";
import Reveal from "./Reveal";
import Crosshair from "./Crosshair";

export default function CtaBanner() {
  return (
    <section
      id="ride"
      aria-labelledby="cta-title"
      className="relative border-t border-white/10 bg-[#0A0A0A] pt-16 pb-16 sm:pt-20 sm:pb-20"
    >
      <div className="mx-auto w-full max-w-[1300px] px-5 sm:px-8 xl:px-10">
        <div className="relative isolate overflow-hidden border border-white/15 bg-[#101012]">
          {/* Architectural grid + halftone texture */}
          <div
            className="bg-blueprint pointer-events-none absolute inset-0 opacity-50"
            aria-hidden="true"
          />
          <div
            className="halftone pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-30 [mask-image:linear-gradient(to_top,#000,transparent)]"
            aria-hidden="true"
          />

          {/* Delicate wireframe orbit rings */}
          <div
            className="pointer-events-none absolute top-1/2 right-[-150px] hidden h-[460px] w-[460px] -translate-y-1/2 rounded-full border border-white/10 md:block"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-1/2 right-[-40px] hidden h-[300px] w-[300px] -translate-y-1/2 rounded-full border border-white/10 lg:block"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-1/2 left-[-180px] hidden h-[380px] w-[380px] -translate-y-1/2 rounded-full border border-white/10 lg:block"
            aria-hidden="true"
          />

          <Crosshair className="top-4 left-4" />
          <Crosshair className="top-4 right-4" />
          <Crosshair className="bottom-4 left-4" />
          <Crosshair className="bottom-4 right-4" />

          <div className="relative px-6 py-14 text-center sm:px-10 sm:py-16 md:py-20">
            <Reveal className="flex flex-col items-center">
              <span className="inline-flex items-center gap-2.5 border border-white/15 bg-white/[0.03] px-3.5 py-2 font-mono text-[9.5px] tracking-[0.18em] text-[#A1A1AA] uppercase sm:text-[10px]">
                <span
                  className="h-1.5 w-1.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]"
                  aria-hidden="true"
                />
                One click. One calm departure.
              </span>

              <h2
                id="cta-title"
                className="mt-5 max-w-[760px] text-balance text-[clamp(1.95rem,4.2vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.05em] text-white"
              >
                Calm 1 AM <em className="serif-accent">departures</em> start
                here.
              </h2>

              <div className="mt-7 sm:mt-8">
                <PillButton href="#top" variant="white" size="lg">
                  Ride It — Launch GharChalo
                  <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
                </PillButton>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
