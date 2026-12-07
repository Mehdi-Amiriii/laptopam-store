// Stylised laptop illustration used until real product photos are uploaded.
// Each unit gets its own body colour and a brand-tinted screen.

const SCREEN_GRADIENTS: Record<string, [string, string]> = {
  Lenovo: ["#e11d48", "#7c3aed"],
  Dell: ["#0284c7", "#6366f1"],
  HP: ["#0ea5e9", "#22d3ee"],
  Apple: ["#a855f7", "#f472b6"],
  Microsoft: ["#22c55e", "#3b82f6"],
};

interface LaptopArtProps {
  brand: string;
  model?: string;
  color: string;
  className?: string;
  id: string;
}

export function LaptopArt({ brand, model, color, className, id }: LaptopArtProps) {
  const [from, to] = SCREEN_GRADIENTS[brand] ?? ["#6c63ff", "#3ea1ff"];
  const gradientId = `screen-${id}`;
  const shineId = `shine-${id}`;

  return (
    <svg viewBox="0 0 320 210" className={className} role="img" aria-label={`${brand} ${model ?? ""}`}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* shadow */}
      <ellipse cx="160" cy="198" rx="140" ry="8" fill="#0f172a" opacity="0.12" />
      {/* lid */}
      <rect x="44" y="10" width="232" height="156" rx="10" fill={color} />
      <rect x="52" y="18" width="216" height="138" rx="4" fill="#0b1020" />
      <rect x="56" y="22" width="208" height="130" rx="2" fill={`url(#${gradientId})`} />
      {/* wallpaper waves */}
      <path d="M56 120 C 110 80, 170 150, 264 96 L264 152 L56 152 Z" fill="#fff" opacity="0.12" />
      <path d="M56 138 C 120 110, 190 160, 264 124 L264 152 L56 152 Z" fill="#fff" opacity="0.12" />
      <text x="160" y="80" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="700" fontFamily="sans-serif" opacity="0.95">
        {brand}
      </text>
      {model && (
        <text x="160" y="102" textAnchor="middle" fill="#fff" fontSize="11" fontFamily="sans-serif" opacity="0.8">
          {model}
        </text>
      )}
      <polygon points="56,22 160,22 100,152 56,152" fill={`url(#${shineId})`} />
      <circle cx="160" cy="14" r="1.6" fill="#475569" />
      {/* base */}
      <path d="M18 168 H302 L292 186 Q290 190 284 190 H36 Q30 190 28 186 Z" fill={color} />
      <path d="M18 168 H302 L300 172 H20 Z" fill="#000" opacity="0.15" />
      <rect x="136" y="168" width="48" height="5" rx="2.5" fill="#000" opacity="0.18" />
    </svg>
  );
}
