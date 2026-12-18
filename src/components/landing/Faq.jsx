import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import Reveal from "./Reveal";
import { EASE } from "./motion";

const FAQS = [
  {
    question: "Do guests need to download an app?",
    answer:
      "No. GharChalo sends ready-to-paste WhatsApp departure slips to every driver.",
  },
  {
    question: "How is GharChalo different from Uber or Ola?",
    answer:
      "Cab apps book strangers one by one. GharChalo packs your own family fleet around luggage, elder, and feud rules.",
  },
  {
    question: "What happens if a car gets delayed?",
    answer:
      "Trigger Flat Tire or Late Uncle. The solver reshuffles only the affected cars, with zero conflicts.",
  },
];

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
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

      <div className="relative mx-auto w-full max-w-[1240px] px-5 sm:px-8 xl:px-10">
        <Reveal className="flex flex-col items-start sm:items-center sm:text-center">
          <span className="eyebrow-pill">
            <span className="eyebrow-dot" />
            FAQ
          </span>
          <h2
            id="faq-title"
            className="mt-5 text-[clamp(1.95rem,3.8vw,3.1rem)] leading-[1.03] font-semibold tracking-[-0.05em] text-white"
          >
            Questions, <em className="serif-accent">answered.</em>
          </h2>
        </Reveal>

        <div className="mx-auto mt-9 flex max-w-[820px] flex-col gap-2.5 sm:mt-10">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            const panelId = `faq-panel-${index}`;
            const buttonId = `faq-button-${index}`;
            const num = String(index + 1).padStart(2, "0");

            return (
              <Reveal key={item.question} delay={index * 0.05} y={18} amount={0.1}>
                <div
                  className={`overflow-hidden border transition-colors duration-300 ${
                    isOpen
                      ? "border-white/30 bg-[#171717]"
                      : "border-white/10 bg-[#141414] hover:border-white/20"
                  }`}
                >
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="group flex w-full items-center justify-between gap-4 px-4 py-4 text-left sm:px-6 sm:py-5 cursor-pointer"
                  >
                    <span className="flex items-baseline gap-3 sm:gap-5">
                      <span className="font-mono text-[9.5px] tracking-[0.1em] text-[#A1A1AA] tabular-nums">
                        [{num}]
                      </span>
                      <span className="text-[14.5px] leading-[1.35] font-medium tracking-[-0.02em] text-white sm:text-[16px]">
                        {item.question}
                      </span>
                    </span>
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-[2px] border transition-colors duration-300 sm:h-9 sm:w-9 ${
                        isOpen
                          ? "border-white bg-white text-[#0A0A0A]"
                          : "border-white/20 bg-transparent text-white group-hover:border-white/50"
                      }`}
                      aria-hidden="true"
                    >
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: 0.3, ease: EASE }}
                        className="grid place-items-center"
                      >
                        <Plus size={16} strokeWidth={2} />
                      </motion.span>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.36, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[640px] px-4 pb-6 text-[13px] leading-[1.68] text-[#A1A1AA] sm:px-6 sm:pb-7 sm:text-[14px]">
                          {item.answer}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
