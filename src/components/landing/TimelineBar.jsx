import { useEffect, useState } from "react";

const MARKERS = [
  { n: "01", label: "Intro", id: "top", href: "#top" },
  { n: "02", label: "Solver", id: "features", href: "#features" },
  { n: "03", label: "Rules", id: "how", href: "#how" },
  { n: "04", label: "FAQ", id: "faq", href: "#faq" },
  { n: "05", label: "Launch", id: "ride", href: "#ride" },
];

export default function TimelineBar() {
  const [active, setActive] = useState("top");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / max)));

      const probe = 120;
      let current = MARKERS[0].id;
      for (const marker of MARKERS) {
        const el = document.getElementById(marker.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= probe) current = marker.id;
      }
      setActive(current);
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
    <nav
      aria-label="Page sections"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-[#0A0A0A]/90 backdrop-blur-md"
    >
      {/* Scroll progress track with sliding white marker */}
      <div className="absolute inset-x-0 top-0 h-px bg-white/10">
        <div
          className="h-full bg-white/70 transition-[width] duration-150 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 z-10 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)] transition-[left] duration-150 ease-out"
        style={{ left: `${progress * 100}%` }}
      />

      <div className="mx-auto flex h-12 w-full max-w-[1300px] items-stretch px-2 sm:px-8 xl:px-10">
        {MARKERS.map((marker) => {
          const isActive = active === marker.id;
          return (
            <a
              key={marker.id}
              href={marker.href}
              aria-current={isActive ? "true" : undefined}
              className={`group relative flex flex-1 items-center justify-center gap-1 font-mono text-[8.5px] tracking-[0.08em] uppercase transition-colors duration-200 sm:gap-1.5 sm:text-[10.5px] sm:tracking-[0.14em] ${
                isActive
                  ? "text-white"
                  : "text-white/40 hover:text-white/80"
              }`}
            >
              <span className="tabular-nums">{marker.n}</span>
              <span>{marker.label}</span>
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-1/2 h-[2px] -translate-x-1/2 bg-white transition-all duration-300 ${
                  isActive ? "w-7 opacity-100 sm:w-12" : "w-0 opacity-0"
                }`}
              />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
