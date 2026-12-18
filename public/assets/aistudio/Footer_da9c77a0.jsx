import Logo from "./Logo";
import Reveal from "./Reveal";

const PRODUCT_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how" },
  { label: "FAQ", href: "#faq" },
  { label: "Launch App", href: "#ride" },
];

export default function Footer() {
  return (
    <footer
      id="footer"
      className="relative isolate overflow-hidden border-t border-white/10 bg-[#050505] text-white"
    >
      <div
        className="bg-blueprint pointer-events-none absolute inset-0 opacity-30"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1300px] px-5 pt-14 pb-24 sm:px-8 sm:pt-16 sm:pb-24 xl:px-10">
        <Reveal y={20}>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
            {/* Brand column */}
            <div>
              <a
                href="#top"
                className="inline-flex items-center gap-3 text-white"
                aria-label="GharChalo — back to top"
              >
                <Logo tone="light" className="origin-left" />
              </a>
              <p className="mt-4 max-w-[260px] text-[13.5px] leading-[1.6] text-[#A1A1AA]">
                Smart family convoy solver.
              </p>
            </div>

            {/* Product column */}
            <nav aria-label="Product">
              <h3 className="font-mono text-[10px] tracking-[0.2em] text-white/40 uppercase">
                Product
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-[13.5px] font-medium tracking-[-0.01em] text-[#A1A1AA] transition-colors duration-200 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <span className="font-mono text-[10px] tracking-[0.12em] text-white/50 uppercase">
            © 2026 GharChalo
          </span>
        </div>
      </div>
    </footer>
  );
}