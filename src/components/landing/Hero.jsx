import { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import HeroScene3D from "./HeroScene3D";
import PillButton from "./PillButton";
import Crosshair from "./Crosshair";
import { EASE, fadeUp, stagger } from "./motion";

export default function Hero({ onLaunch, heroCtaRef, isPastHero = false }) {
  const openRef = useRef(0);
  const open = useMotionValue(0);

  /* Door opening is tied to page scroll: 0% -> 45% of the first screen. */
  useEffect(() => {
    const update = () => {
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.45)));
      openRef.current = p;
      open.set(p);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [open]);

  const calloutOpacity = useTransform(open, [0.35, 0.9], [0, 1]);
  const hintOpacity = useTransform(open, [0, 0.18], [1, 0.2]);

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-[#0A0A0A]"
    >
      {/* Architectural wireframe grid framing the hero */}
      <div
        className="bg-blueprint pointer-events-none absolute inset-0 opacity-70"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[linear-gradient(to_bottom,#0A0A0A_0%,transparent_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[linear-gradient(to_top,#0A0A0A_10%,transparent_100%)]"
        aria-hidden="true"
      />
      {/* Halftone dot transition into the next section */}
      <div
        className="halftone halftone-edge pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-35"
        aria-hidden="true"
      />

      {/* Corner crosshairs */}
      <div className="relative mx-auto w-full max-w-[1300px] px-5 sm:px-8 xl:px-10">
        <Crosshair className="top-[92px] left-5 hidden sm:block sm:left-8 xl:left-10" />
        <Crosshair className="top-[92px] right-5 hidden sm:block sm:right-8 xl:right-10" />
        <Crosshair className="bottom-[64px] left-5 hidden sm:block sm:left-8 xl:left-10" />
        <Crosshair className="bottom-[64px] right-5 hidden sm:block sm:right-8 xl:right-10" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[1300px] flex-col px-5 pb-12 sm:px-8 sm:pb-14 xl:px-10">
        <motion.div
          className="flex flex-col items-center pt-[92px] pb-2 text-center sm:pt-20"
          variants={stagger}
          initial="hidden"
          animate="show"
        >
          <motion.h1
            id="hero-title"
            variants={fadeUp}
            className="mt-4 max-w-[960px] text-balance text-[clamp(2.15rem,4.6vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.045em] text-white md:max-w-none md:whitespace-nowrap"
          >
            <span className="text-white">Shaadi done.</span>{" "}
            <span className="text-zinc-400">Convoy sorted.</span>
          </motion.h1>

          <motion.div
            ref={heroCtaRef}
            initial={{ opacity: 0, y: 12 }}
            animate={{
              opacity: isPastHero ? 0 : 1,
              y: isPastHero ? -10 : 0,
            }}
            transition={{ duration: 0.25, ease: EASE }}
            aria-hidden={isPastHero ? true : undefined}
            className={`mt-6 ${isPastHero ? "pointer-events-none" : ""}`}
          >
            <PillButton
              href="#ride"
              variant="glass"
              size="lg"
              tabIndex={isPastHero ? -1 : undefined}
              onClick={(e) => {
                if (onLaunch) {
                  e.preventDefault();
                  onLaunch();
                }
              }}
            >
              Ride It
              <ArrowRight
                size={16}
                strokeWidth={2.2}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </PillButton>
          </motion.div>
        </motion.div>

        {/* Interactive 3D centerpiece with scroll-linked gullwing doors */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
          className="relative flex w-full flex-1 flex-col items-center justify-center"
        >
          <div className="relative h-[clamp(250px,36vh,440px)] w-full sm:h-[clamp(300px,40vh,450px)]">
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 h-[78%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.08),transparent_100%)] blur-2xl"
              aria-hidden="true"
            />
            <HeroScene3D
              openRef={openRef}
              className="absolute inset-0 h-full w-full"
            />

            {/* Technical callouts revealed as the doors open */}
            <motion.div
              style={{ opacity: calloutOpacity }}
              className="pointer-events-none absolute top-[20%] left-0 hidden md:block"
              aria-hidden="true"
            >
              <span className="font-mono text-[10px] tracking-[0.18em] text-white/85 uppercase">
                Front Seat: Elder
              </span>
              <div className="mt-2 flex items-center">
                <span className="h-px w-24 bg-white/35 lg:w-40" />
                <span className="h-1 w-1 bg-white" />
              </div>
            </motion.div>
            <motion.div
              style={{ opacity: calloutOpacity }}
              className="pointer-events-none absolute top-[44%] right-0 hidden text-right md:block"
              aria-hidden="true"
            >
              <div className="mb-2 flex items-center justify-end">
                <span className="h-1 w-1 bg-white" />
                <span className="h-px w-24 bg-white/35 lg:w-40" />
              </div>
              <span className="font-mono text-[10px] tracking-[0.18em] text-white/85 uppercase">
                Rear: Family
              </span>
            </motion.div>
          </div>

          <div className="relative mt-1 flex h-7 w-full items-center justify-center">
            <motion.span
              style={{ opacity: hintOpacity }}
              className="absolute font-mono text-[9.5px] tracking-[0.2em] text-white/55 uppercase sm:text-[10px]"
            >
              [ Scroll to open doors ↓ ]
            </motion.span>
            <motion.span
              style={{ opacity: calloutOpacity }}
              className="absolute flex items-center gap-3 font-mono text-[9px] tracking-[0.14em] text-white/80 uppercase md:hidden"
            >
              <span>Front: Elder</span>
              <span className="h-3 w-px bg-white/25" aria-hidden="true" />
              <span>Rear: Family</span>
            </motion.span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
