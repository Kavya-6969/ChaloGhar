import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Logo from "./Logo";
import PillButton from "./PillButton";

const LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#0A0A0A]/75 backdrop-blur-xl"
    >
      <div className="mx-auto flex w-full max-w-[1300px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 sm:flex-nowrap sm:px-8 sm:py-3.5 xl:px-10">
        <a href="#top" aria-label="GharChalo — back to top" className="shrink-0">
          <Logo />
        </a>

        <nav
          aria-label="Primary"
          className="order-3 flex w-full items-center justify-center gap-5 sm:order-none sm:w-auto sm:gap-8"
        >
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-mono text-[9.5px] tracking-[0.12em] text-[#A1A1AA] uppercase transition-colors duration-200 hover:text-white sm:text-[10.5px] sm:tracking-[0.16em]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <PillButton href="#ride" size="sm" variant="white" className="gap-1.5">
          Ride It
          <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </PillButton>
      </div>
    </motion.header>
  );
}
