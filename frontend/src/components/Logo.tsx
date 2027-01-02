/** The Vaultivo mark: a V holding a keyhole. Keep public/favicon.svg the same. */
export function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="40" height="40" rx="10" className="fill-primary" />
      <path d="M9.5 11 20 30 30.5 11" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="13" r="3" fill="#fff" />
    </svg>
  );
}
