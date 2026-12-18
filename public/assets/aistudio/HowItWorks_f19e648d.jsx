import { CarFront, RefreshCw, Send } from "lucide-react";
import Reveal from "./Reveal";

const STEPS = [
  {
    number: "01",
    icon: CarFront,
    title: "Load Fleet & Guests",
    text: "Add cars, luggage, elders & off-limits pairs.",
  },
  {
    number: "02",
    icon: RefreshCw,
    title: "Auto-Assign & Handle Drama",
    text: "Hit solve or reshuffle on any delay.",
  },
  {
    number: "03",
    icon: Send,
    title: "Share WhatsApp Slips",
    text: "One-click copy for every driver. No app download.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="relative overflow-hidden border-t border-white/10 bg-[#0A0A0A] pt-16 pb-16 sm:pt-20 sm:pb-20"
    >
      <div
        className="bg-blueprint pointer-events-none absolute inset-0 opacity-40"
        aria-hidden="true"
      />
      <div
        className="halftone halftone-edge pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1120px] px-5 sm:px-8 xl:px-10">
        <Reveal className="flex flex-col items-start sm:items-center sm:text-center">
          <span className="eyebrow-pill">
            <span className="eyebrow-dot" />
            HOW IT WORKS
          </span>
          <h2
            id="how-title"
            className="mt-5 max-w-[700px] text-balance text-[clamp(1.85rem,3.3vw,2.8rem)] leading-[1.07] font-semibold tracking-[-0.048em] text-white"
          >
            From parking lot chaos to <em className="serif-accent">calm.</em>
          </h2>
        </Reveal>

        <div className="relative mt-10 sm:mt-12">
          {/* Thin connector (desktop) */}
          <div
            className="pointer-events-none absolute top-[27px] right-[16%] left-[16%] hidden h-px bg-white/15 md:block"
            aria-hidden="true"
          />
          {/* Thin connector (mobile) */}
          <div
            className="pointer-events-none absolute top-12 bottom-12 left-[27px] w-px bg-white/15 md:hidden"
            aria-hidden="true"
          />

          <ol className="relative grid gap-7 md:grid-cols-3 md:gap-6">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.number} delay={index * 0.1}>
                  <li className="flex items-start gap-4 md:flex-col md:items-center md:gap-0 md:text-center">
                    <div className="relative shrink-0">
                      <span className="relative z-10 grid h-14 w-14 place-items-center rounded-[2px] border border-white/25 bg-[#0A0A0A] font-mono text-[12px] font-medium tracking-[0.08em] text-white tabular-nums">
                        {step.number}
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-1 -left-1 h-2 w-2 border-t border-l border-white/50"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-1 -bottom-1 h-2 w-2 border-r border-b border-white/50"
                      />
                    </div>

                    <div className="md:mt-5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.16em] text-[#A1A1AA] uppercase">
                        <Icon size={13} strokeWidth={2} aria-hidden="true" />
                        [ STEP {step.number} ]
                      </span>
                      <h3 className="mt-2 text-[1.1rem] leading-[1.2] font-semibold tracking-[-0.03em] text-white sm:text-[1.18rem]">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-[1.55] text-[#A1A1AA] sm:text-[13px] md:mx-auto">
                        {step.text}
                      </p>
                    </div>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
