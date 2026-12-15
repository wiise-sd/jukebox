const DELAYS = [0, -600, -300, -750, -150];

/** Barras de equalizador: animam só enquanto há música. Decorativo. */
export function Equalizer({ active = true, className = 'h-5' }) {
  return (
    <span aria-hidden="true" className={`inline-flex items-end gap-0.5 ${className}`}>
      {DELAYS.map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: `${delay}ms` }}
          className={`h-full w-1 origin-bottom rounded-full bg-linear-to-t from-neon to-beat ${
            active ? 'animate-equalize' : 'scale-y-20'
          }`}
        />
      ))}
    </span>
  );
}
