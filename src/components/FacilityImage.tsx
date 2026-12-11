import React, { useState } from 'react';

interface FacilityImageProps {
  src?: string;
  alt: string;
  className?: string;
}

const SPORT_ART_PALETTES: Record<
  string,
  { bg: string; accent: string; line: string; title: string }
> = {
  tennis: { bg: '#0c4a6e', accent: '#38bdf8', line: '#e0f2fe', title: 'TENNIS COURT' },
  swimming: { bg: '#0e7490', accent: '#22d3ee', line: '#cffafe', title: 'AQUATIC POOL' },
  squash: { bg: '#1e293b', accent: '#a3e635', line: '#f8fafc', title: 'SQUASH COURT' },
  kabaddi: { bg: '#7c2d12', accent: '#fb923c', line: '#ffedd5', title: 'KABADDI ARENA' },
  'kho-kho': { bg: '#14532d', accent: '#a3e635', line: '#dcfce7', title: 'KHO-KHO GROUND' },
  baseball: { bg: '#14532d', accent: '#f59e0b', line: '#fef3c7', title: 'BASEBALL DIAMOND' },
  rugby: { bg: '#064e3b', accent: '#a3e635', line: '#ecfdf5', title: 'RUGBY FIELD' },
  handball: { bg: '#1e3a8a', accent: '#60a5fa', line: '#dbeafe', title: 'HANDBALL COURT' },
  skating: { bg: '#312e81', accent: '#818cf8', line: '#e0e7ff', title: 'SKATING RINK' },
};

function SportCourtGraphic({ slug, alt }: { slug: string; alt: string }) {
  const theme = SPORT_ART_PALETTES[slug] || {
    bg: '#0d3b26',
    accent: '#a3e635',
    line: '#ecfdf3',
    title: alt.toUpperCase(),
  };

  return (
    <div
      role="img"
      aria-label={alt}
      style={{ backgroundColor: theme.bg }}
      className="w-full h-full relative flex items-center justify-center overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 400 240"
        className="w-full h-full object-cover opacity-85"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`g-${slug}`} cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor={theme.accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        <rect width="400" height="240" fill={`url(#g-${slug})`} />
        <rect
          x="36"
          y="28"
          width="328"
          height="184"
          rx="8"
          fill="none"
          stroke={theme.line}
          strokeOpacity="0.45"
          strokeWidth="2.5"
        />
        <line
          x1="200"
          y1="28"
          x2="200"
          y2="212"
          stroke={theme.line}
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <circle
          cx="200"
          cy="120"
          r="34"
          fill="none"
          stroke={theme.accent}
          strokeOpacity="0.7"
          strokeWidth="2.5"
        />
        <circle cx="200" cy="120" r="5" fill={theme.accent} />
      </svg>
      <span className="absolute bottom-3 left-3 text-[11px] font-display font-bold tracking-widest text-white/90 bg-black/45 px-2.5 py-1 rounded">
        {theme.title}
      </span>
    </div>
  );
}

export function FacilityImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
}: FacilityImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <SportCourtGraphic slug="default" alt={alt} />;
  }

  if (src.startsWith('sport-art:')) {
    const slug = src.replace('sport-art:', '');
    return <SportCourtGraphic slug={slug} alt={alt} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
