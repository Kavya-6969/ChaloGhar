import { motion } from "framer-motion";

const SIZES = {
  sm: "px-4 py-2 text-[10.5px] sm:px-5 sm:py-2.5 sm:text-[11px]",
  md: "px-6 py-3 text-[11px] sm:text-[12px]",
  lg: "px-6 py-3.5 text-[11px] sm:px-8 sm:py-4 sm:text-[12.5px]",
};

/* Pure white pill with black text. Hover inverts to a hollow white outline. */
const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-white bg-white font-mono font-medium uppercase tracking-[0.14em] text-[#0A0A0A] transition-colors duration-200 hover:bg-transparent hover:text-white cursor-pointer";

export default function PillButton({
  href = "#ride",
  size = "md",
  variant = "dark",
  children,
  className = "",
  ...rest
}) {
  void variant;
  return (
    <motion.a
      href={href}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
      className={`${BASE} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </motion.a>
  );
}
