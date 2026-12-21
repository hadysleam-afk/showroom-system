export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-full border border-accent/40">
        <svg viewBox="0 0 64 64" className="h-6 w-6">
          <path d="M13 40l4.4-13a6 6 0 015.7-4h18a6 6 0 015.7 4L51 40" stroke="rgb(201 162 39)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <rect x="10" y="38" width="44" height="10" rx="5" fill="rgb(245 247 250)" />
          <circle cx="20" cy="51" r="4" fill="rgb(201 162 39)" />
          <circle cx="44" cy="51" r="4" fill="rgb(201 162 39)" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[17px] font-bold tracking-tight text-ink">معرض هادي سليم</span>
          <span className="block text-[9px] font-semibold uppercase tracking-[0.28em] text-muted">Hady Sleam Motors</span>
        </span>
      )}
    </div>
  );
}
