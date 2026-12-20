import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Navbar from "./Navbar";
import Hero from "./Hero";
import Features from "./Features";
import HowItWorks from "./HowItWorks";
import Testimonials from "./Testimonials";
import Faq from "./Faq";
import CtaBanner from "./CtaBanner";
import Footer from "./Footer";
import TimelineBar from "./TimelineBar";
import PillButton from "./PillButton";
import { EASE } from "./motion";

export default function LandingPage({ onLaunch }) {
  const heroCtaRef = useRef(null);
  const [isPastHero, setIsPastHero] = useState(false);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const el = heroCtaRef.current;
      if (!el) {
        setIsPastHero(window.scrollY > window.innerHeight * 0.35);
        return;
      }
      const rect = el.getBoundingClientRect();
      setIsPastHero(rect.bottom < 96);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="landing-root relative min-h-screen overflow-x-clip bg-[#0A0A0A] text-white antialiased">
      <Navbar />
      <main>
        <Hero
          onLaunch={onLaunch}
          heroCtaRef={heroCtaRef}
          isPastHero={isPastHero}
        />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Faq />
        <CtaBanner />
      </main>
      <Footer />
      <TimelineBar />

      <AnimatePresence>
        {isPastHero && (
          <motion.div
            key="floating-ride-it"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="fixed right-4 bottom-16 z-50 sm:right-6"
          >
            <PillButton
              href="#ride"
              variant="glass"
              size="sm"
              className="shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
              onClick={(e) => {
                if (onLaunch) {
                  e.preventDefault();
                  onLaunch();
                }
              }}
            >
              Ride It
              <ArrowRight
                size={14}
                strokeWidth={2.2}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </PillButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
