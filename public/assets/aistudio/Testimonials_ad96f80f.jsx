import { Quote } from "lucide-react";
import Reveal from "./Reveal";
import Crosshair from "./Crosshair";

export default function Testimonials() {
  return (
    <section
      id="stories"
      aria-label="Wedding coordinator testimonial"
      className="relative overflow-hidden border-t border-white/10 bg-[#0A0A0A] pt-16 pb-16 sm:pt-20 sm:pb-20"
    >
      <div
        className="halftone halftone-edge pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1000px] px-5 sm:px-8">
        <Reveal>
          <figure className="relative mx-auto max-w-[880px] overflow-hidden border border-white/12 bg-[#141414] px-6 py-10 text-center sm:px-12 sm:py-12">
            {/* Halftone texture in the corners */}
            <div
              className="halftone pointer-events-none absolute -top-6 -right-6 h-40 w-40 opacity-25 [mask-image:radial-gradient(closest-side,#000,transparent)]"
              aria-hidden="true"
            />
            <div
              className="halftone pointer-events-none absolute -bottom-6 -left-6 h-40 w-40 opacity-20 [mask-image:radial-gradient(closest-side,#000,transparent)]"
              aria-hidden="true"
            />

            {/* Thin wireframe rings */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 hidden h-72 w-72 rounded-full border border-white/10 sm:block"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-8 -right-8 hidden h-44 w-44 rounded-full border border-white/10 sm:block"
              aria-hidden="true"
            />
            <div
              className="bg-blueprint-sm pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,#000,transparent_70%)]"
              aria-hidden="true"
            />

            <Crosshair className="top-3 left-3" />
            <Crosshair className="top-3 right-3" />
            <Crosshair className="bottom-3 left-3" />
            <Crosshair className="bottom-3 right-3" />

            <span className="relative font-mono text-[9.5px] tracking-[0.2em] text-[#A1A1AA] uppercase">
              [ FIELD REPORT // 01 ]
            </span>

            <div className="relative mt-5 flex justify-center">
              <span className="grid h-10 w-10 place-items-center rounded-[2px] bg-white text-[#0A0A0A]">
                <Quote size={16} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </div>

            <blockquote className="relative mx-auto mt-5 max-w-[680px] text-balance text-[clamp(1.2rem,2.4vw,1.85rem)] leading-[1.34] font-medium tracking-[-0.03em] text-white">
              “Handled a flat tire on Car 2 and sent every driver’s WhatsApp
              slip in 30 seconds at 1 AM.”
            </blockquote>

            <figcaption className="relative mt-7 flex items-center justify-center gap-2.5">
              <span
                className="h-1.5 w-1.5 shrink-0 bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]"
                aria-hidden="true"
              />
              <span className="font-mono text-[9.5px] tracking-[0.2em] text-[#A1A1AA] uppercase sm:text-[10.5px]">
                EVENT COORDINATOR • MUMBAI
              </span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
