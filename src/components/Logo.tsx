export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path
        d="M16 2.5c5.8 0 10.5 8.2 10.5 15.2 0 6.4-4.7 11.8-10.5 11.8S5.5 24.1 5.5 17.7C5.5 10.7 10.2 2.5 16 2.5Z"
        fill="#d9a441"
      />
      <path d="M8.6 17.2c2.4-2.6 4.9-2.6 7.4 0s5 2.6 7.4 0" stroke="#14251e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M8.6 22.2c2.4-2.6 4.9-2.6 7.4 0s5 2.6 7.4 0" stroke="#14251e" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <LogoMark />
      {/* Inherits the ambient text colour (light on dark nav, dark on light
          panels) rather than a fixed accent colour, so it's always legible. */}
      <span className="text-lg">broodshift</span>
    </span>
  );
}
