export default function Crosshair({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute block h-2.5 w-2.5 ${className}`}
    >
      <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-white/30" />
      <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-white/30" />
    </span>
  );
}
