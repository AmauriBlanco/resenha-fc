// Bola de futebol em SVG (preto e branco). O emoji ⚽ muda de cor conforme o sistema
// (no Windows aparece azulada), então desenhamos a nossa.
export function SoccerBall({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#ffffff" stroke="#000000" strokeWidth="3" />
      {/* Pentágono central */}
      <path d="M32 21l10.5 7.6-4 12.4h-13l-4-12.4z" fill="#000000" />
      {/* Costuras */}
      <path
        d="M32 21V8M42.5 28.6l12-4M38.5 41l7.5 10.5M25.5 41L18 51.5M21.5 28.6l-12-4"
        stroke="#000000"
        strokeWidth="2.5"
        fill="none"
      />
      {/* Gomos pretos da borda */}
      <path d="M24 4.5l8 3.5 8-3.5A30 30 0 0 0 24 4.5z" fill="#000000" />
      <path d="M59.5 22l-5 2.6 1.8 9.4 5.6-1.5A30 30 0 0 0 59.5 22z" fill="#000000" />
      <path d="M50 55.5l-4-4.5-8.5 3.5 1 6.6A30 30 0 0 0 50 55.5z" fill="#000000" />
      <path d="M14 55.5l4-4.5 8.5 3.5-1 6.6A30 30 0 0 1 14 55.5z" fill="#000000" />
      <path d="M4.5 22l5 2.6-1.8 9.4-5.6-1.5A30 30 0 0 1 4.5 22z" fill="#000000" />
    </svg>
  )
}
