import { motion } from "framer-motion";
import { EASE } from "./motion";

export default function Reveal({
  children,
  className = "",
  delay = 0,
  y = 28,
  amount = 0.18,
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
