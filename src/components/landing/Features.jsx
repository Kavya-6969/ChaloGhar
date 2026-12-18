import { motion } from "framer-motion";
import {
  CarFront,
  Check,
  CheckCheck,
  Copy,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Reveal from "./Reveal";
import { EASE } from "./motion";

function CardShell({ className = "", children }) {
  return (
    <article
      className={`group relative flex h-full flex-col border border-white/10 bg-[#141414] p-4 transition-colors duration-300 hover:border-white/25 sm:p-5 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 h-2 w-2 border-t border-r border-white/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-white/25"
      />
      {children}
    </article>
  );
}

function CardLabel({ children }) {
  return (
    <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#A1A1AA] uppercase sm:text-[10px]">
      {children}
    </span>
  );
}

function CardText({ title, text }) {
  return (
    <div className="relative mt-3">
      <h3 className="text-[1.1rem] leading-[1.18] font-semibold tracking-[-0.035em] text-white sm:text-[1.22rem]">
        {title}
      </h3>
      <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[#A1A1AA] sm:text-[13px]">
        {text}
      </p>
    </div>
  );
}

/* ---------- Mini visual 1: Smart Constraint Solver ---------- */
function MeterBar({ label, value, max, pct, delay }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-[0.14em] text-[#A1A1AA] uppercase">
          {label}
        </span>
        <span className="font-mono text-[10.5px] text-white tabular-nums">
          {value}
          <span className="text-white/35">/{max}</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1, delay, ease: EASE }}
          className="h-full bg-white"
        />
      </div>
    </div>
  );
}

function SolverVisual() {
  return (
    <div className="relative flex flex-1 flex-col border border-white/10 bg-[#0B0B0B] p-3 sm:p-3.5">
      <div className="border border-white/10 bg-[#141414] p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[2px] bg-white text-[#0A0A0A]">
              <CarFront size={16} strokeWidth={2.1} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[12.5px] leading-none font-semibold tracking-[-0.02em] text-white">
                Innova Crysta
              </p>
              <p className="mt-1.5 font-mono text-[8.5px] leading-none tracking-[0.12em] text-[#A1A1AA] uppercase">
                Car 1<span className="hidden sm:inline"> // Auto-assigned</span>
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-white/25 px-2 py-1 font-mono text-[8.5px] font-medium tracking-[0.06em] whitespace-nowrap text-white uppercase">
            <ShieldCheck size={12} strokeWidth={2.4} aria-hidden="true" />
            100% Peace
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <MeterBar label="SEAT" value={5} max={6} pct={83} delay={0.1} />
          <MeterBar label="TRUNK" value={3} max={4} pct={75} delay={0.22} />
        </div>
      </div>

      {/* Passenger chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {["Dadi · Front", "Priya", "Rohan", "Aarav", "Meera"].map((name) => (
          <span
            key={name}
            className="inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[9px] tracking-[0.02em] text-[#C9C9D1] whitespace-nowrap"
          >
            <span className="h-1 w-1 bg-white" aria-hidden="true" />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Mini visual 2: Drama-Free Rules ---------- */
function DramaVisual() {
  return (
    <div className="relative flex flex-1 items-center justify-between gap-2 border border-white/10 bg-[#0B0B0B] p-3 sm:p-3.5">
      {/* Car 1 */}
      <div className="min-w-0 flex-1 border border-white/10 bg-[#141414] p-2.5 sm:p-3">
        <p className="font-mono text-[8.5px] tracking-[0.14em] text-[#A1A1AA] uppercase">
          CAR 1
        </p>
        <span className="mt-2 inline-flex items-center gap-1.5 border border-white/12 bg-white/[0.04] py-1 pr-2.5 pl-1 text-[11px] font-medium text-white">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[9px] font-bold text-[#0A0A0A]">
            R
          </span>
          Rohan
        </span>
      </div>

      {/* Divider with lock */}
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        <div className="relative grid h-9 w-9 place-items-center rounded-full bg-white text-[#0A0A0A]">
          <LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />
          <span
            className="absolute inset-0 animate-ping rounded-full border border-white/40 [animation-duration:2.6s]"
            aria-hidden="true"
          />
        </div>
        <span className="border border-white/20 bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-[8px] tracking-[0.06em] whitespace-nowrap text-white uppercase">
          Feud Blocked
        </span>
      </div>

      {/* Car 2 */}
      <div className="min-w-0 flex-1 border border-white/10 bg-[#141414] p-2.5 text-right sm:p-3">
        <p className="font-mono text-[8.5px] tracking-[0.14em] text-[#A1A1AA] uppercase">
          CAR 2
        </p>
        <span className="mt-2 inline-flex items-center gap-1.5 border border-white/12 bg-white/[0.04] py-1 pr-1 pl-2.5 text-[11px] font-medium text-white">
          Priya
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#A1A1AA] text-[9px] font-bold text-[#0A0A0A]">
            P
          </span>
        </span>
      </div>
    </div>
  );
}

/* ---------- Mini visual 3: Crisis Reshuffle ---------- */
function ReshuffleVisual() {
  return (
    <div className="relative flex-1 border border-white/10 bg-[#0B0B0B] p-3 sm:p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 border border-white/30 bg-white/[0.07] px-2.5 py-1.5 font-mono text-[9.5px] tracking-[0.06em] text-white uppercase">
          <span className="text-[12px] leading-none">+</span> Late Uncle
        </span>
        <span className="inline-flex items-center gap-1.5 border border-white/12 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[9.5px] tracking-[0.06em] text-[#C9C9D1] uppercase">
          <span className="h-1 w-1 rounded-full bg-white" aria-hidden="true" />
          Flat Tire
        </span>
      </div>

      <div className="relative mt-4 flex items-center gap-3 border border-white/10 bg-white/[0.04] p-2.5">
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-[#141414] text-white"
          aria-hidden="true"
        >
          <RefreshCw size={15} strokeWidth={2.3} />
        </motion.span>
        <div className="min-w-0">
          <p className="text-[11.5px] leading-none font-semibold tracking-[-0.01em] text-white">
            Re-routing Car 2 only
          </p>
          <p className="mt-1.5 font-mono text-[8.5px] leading-[1.4] tracking-[0.02em] text-[#A1A1AA]">
            Cars 1 &amp; 3 locked // zero conflicts
          </p>
        </div>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1 bg-white px-2 py-1 font-mono text-[8.5px] font-semibold tracking-[0.06em] text-[#0A0A0A] uppercase">
          <Check size={11} strokeWidth={2.8} aria-hidden="true" />
          Solved
        </span>
      </div>
    </div>
  );
}

/* ---------- Mini visual 4: WhatsApp Slip ---------- */
function WhatsAppVisual() {
  return (
    <div className="relative flex-1 overflow-hidden border border-white/10 bg-[#0D0D0F] p-3 sm:p-3.5">
      {/* Faint halftone chat wallpaper */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
        aria-hidden="true"
      />

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-[2px] bg-white text-[#0A0A0A]">
            <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="font-mono text-[9px] tracking-[0.1em] text-white uppercase sm:text-[10px]">
            GharChalo // Convoy Slip
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 border border-white/20 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] tracking-[0.08em] text-white uppercase">
          <Copy size={11} strokeWidth={2.2} aria-hidden="true" />
          Copy
        </span>
      </div>

      <div className="relative mt-3.5 ml-auto max-w-[94%] border border-white/15 bg-[#1B1B1F] px-3.5 py-3 sm:max-w-[88%]">
        <p className="text-[12px] leading-[1.6] font-medium tracking-[-0.005em] text-white/95 sm:text-[12.5px]">
          🚗 GharChalo Slip • Innova Crysta • Driver: Rajesh • Gate 1 →
          Hotel Taj • Dadi (Front), Priya, Rohan • 3/4 bags
        </p>
        <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[8.5px] text-white/55">
          <span>1:07 AM</span>
          <CheckCheck
            size={12}
            strokeWidth={2.2}
            className="text-white/80"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}

const CARDS = [
  {
    key: "solver",
    label: "[ 01 // SOLVER ]",
    span: "md:col-span-2 lg:col-span-2",
    title: "Smart Packing",
    text: "Fills every seat, counts every bag, and keeps elders up front.",
    Visual: SolverVisual,
  },
  {
    key: "drama",
    label: "[ 02 // RULES ]",
    span: "md:col-span-1 lg:col-span-1",
    title: "Drama-Free Rules",
    text: "Feuding pairs never share a car.",
    Visual: DramaVisual,
    textFirst: true,
  },
  {
    key: "reshuffle",
    label: "[ 03 // RESHUFFLE ]",
    span: "md:col-span-1 lg:col-span-1",
    title: "Instant Reshuffle",
    text: "Late uncle or flat tire? Only affected cars move.",
    Visual: ReshuffleVisual,
    textFirst: true,
  },
  {
    key: "whatsapp",
    label: "[ 04 // WHATSAPP ]",
    span: "md:col-span-2 lg:col-span-2",
    title: "WhatsApp Departure Slips",
    text: "Every driver gets a clean slip. Tap copy, tap send.",
    Visual: WhatsAppVisual,
  },
];

export default function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="relative overflow-hidden border-t border-white/10 bg-[#0A0A0A] py-16 sm:py-20"
    >
      <div
        className="bg-blueprint pointer-events-none absolute inset-0 opacity-50"
        aria-hidden="true"
      />
      <div
        className="halftone halftone-edge pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1240px] px-5 sm:px-8 xl:px-10">
        <Reveal className="flex flex-col items-start sm:items-center sm:text-center">
          <span className="eyebrow-pill">
            <span className="eyebrow-dot" />
            THE GHARCHALO ENGINE
          </span>
          <h2
            id="features-title"
            className="mt-5 max-w-[760px] text-balance text-[clamp(1.95rem,3.6vw,3.1rem)] leading-[1.05] font-semibold tracking-[-0.048em] text-white"
          >
            One engine. Zero <em className="serif-accent">drama.</em>
          </h2>
        </Reveal>

        <div className="mt-9 grid grid-cols-1 gap-3 md:grid-cols-2 lg:mt-11 lg:grid-cols-3">
          {CARDS.map((card, index) => {
            const Visual = card.Visual;
            return (
              <Reveal key={card.key} delay={index * 0.07} className={card.span}>
                <CardShell>
                  <CardLabel>{card.label}</CardLabel>
                  {card.textFirst ? (
                    <>
                      <CardText title={card.title} text={card.text} />
                      <div className="mt-4 flex flex-1 flex-col">
                        <Visual />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-1 flex-col">
                        <Visual />
                      </div>
                      <CardText title={card.title} text={card.text} />
                    </>
                  )}
                </CardShell>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
