import { motion } from "framer-motion";

const SIZES = {
  sm: "px-4 py-2 text-[10.5px] sm:px-5 sm:py-2.5 sm:text-[11px]",
  md: "px-6 py-3 text-[11px] sm:text-[12px]",
  lg: "px-6 py-3.5 text-[11px] sm:px-8 sm:py-4 sm:text-[12.5px]",
};

const VARIANTS = {
  white:
    "border border-white bg-white text-[#0A0A0A] transition-colors duration-200 hover:bg-transparent hover:text-white",
  dark:
    "border border-white bg-white text-[#0A0A0A] transition-colors duration-200 hover:bg-transparent hover:text-white",
  glass:
    "group border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#0A0A0A] hover:shadow-[0_0_24px_rgba(255,255,255,0.25)]",
};

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-mono font-medium uppercase tracking-[0.14em] whitespace-nowrap cursor-pointer";

export default function PillButton({
  href = "#ride",
  size = "md",
  variant = "dark",
  children,
  className = "",
  ...rest
}) {
  const variantClass = VARIANTS[variant] || VARIANTS.dark;
  return (
    <motion.a
      href={href}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
      className={`${BASE} ${variantClass} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </motion.a>
  );
}
