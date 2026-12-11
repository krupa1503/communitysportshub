import React, { useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SportCategory } from '../types';

interface SportActionStageProps {
  sportCategory: SportCategory;
  facilityName?: string;
  compact?: boolean;
}

const SPORT_ANIMATION_META: Record<
  SportCategory,
  { title: string; subtitle: string; badge: string }
> = {
  Football: {
    title: 'Penalty Strike & Goal Finish',
    subtitle: 'Striker drives the football across the floodlit turf into the top corner',
    badge: 'Football Action',
  },
  Cricket: {
    title: 'Lofted Cover Drive to the Boundary',
    subtitle: 'Batsman strikes cleanly off the front foot sending the leather ball toward the rope',
    badge: 'Cricket Action',
  },
  Basketball: {
    title: 'Rim-Rattling Slam Dunk',
    subtitle: 'Player explodes off the paint and finishes above the breakaway rim',
    badge: 'Basketball Action',
  },
  Badminton: {
    title: 'Jump Smash & Shuttle Flight',
    subtitle: 'Overhead jump smash streaking across the BWF net at high velocity',
    badge: 'Badminton Action',
  },
  Tennis: {
    title: 'First-Serve Ace Down the T',
    subtitle: 'Ball toss, explosive overhead serve, and crisp baseline bounce',
    badge: 'Tennis Action',
  },
  Volleyball: {
    title: 'High-Altitude Cross-Court Spike',
    subtitle: 'Attacker rises above the net tape and drives the ball into the sand court',
    badge: 'Volleyball Action',
  },
  Hockey: {
    title: 'Drag-Flick Strike on Goal',
    subtitle: 'Curved stick sweeps the hockey ball cleanly past the D-circle into the cage',
    badge: 'Field Hockey Action',
  },
  Swimming: {
    title: 'Freestyle Sprint & Water Ripples',
    subtitle: 'Rhythmic freestyle strokes gliding down the 25m racing lane with splash rings',
    badge: 'Aquatics Action',
  },
  'Table Tennis': {
    title: 'High-Speed Counter-Loop Rally',
    subtitle: 'Dual paddles exchanging crisp topspin drives across the ITTF table net',
    badge: 'Table Tennis Action',
  },
  Kabaddi: {
    title: 'Midline Raid & Bonus-Line Tag',
    subtitle: 'Raider darts across the midline into opponent territory and escapes back home',
    badge: 'Kabaddi Action',
  },
  'Kho-Kho': {
    title: 'Pole-Dive Chase & Lane Switch',
    subtitle: 'Chaser sprints past seated teammates around the teakwood posts in pursuit',
    badge: 'Kho-Kho Action',
  },
  Athletics: {
    title: '100m Track Sprint Drive',
    subtitle: 'Sprinter accelerating down the polyurethane lanes toward the finish tape',
    badge: 'Track & Field Action',
  },
  Squash: {
    title: 'Front-Wall Rail Drive to the T',
    subtitle: 'Crisp forehand drive rebounding tightly off the front wall above the tin',
    badge: 'Squash Action',
  },
  'Gym & Fitness': {
    title: 'Olympic Overhead Barbell Press',
    subtitle: 'Controlled strength drive with full athletic extension and stability rings',
    badge: 'Strength & Conditioning',
  },
  Baseball: {
    title: 'Deep Center-Field Home Run',
    subtitle: 'Clean swing through the strike zone launching the ball over the outfield wall',
    badge: 'Baseball Action',
  },
  Rugby: {
    title: 'Conversion Kick Through the Uprights',
    subtitle: 'High spiral kick soaring cleanly between the H-shaped rugby goalposts',
    badge: 'Rugby Action',
  },
  Handball: {
    title: 'Jump-Shot Strike Over the D-Zone',
    subtitle: 'Leaping launch from the 9m arc firing the handball into the top netting',
    badge: 'Handball Action',
  },
  Skating: {
    title: 'Banked-Curve Inline Speed Lap',
    subtitle: 'Skater carving smoothly around the 200m oval with velocity trails',
    badge: 'Skating Action',
  },
};

export function SportActionStage({
  sportCategory,
  facilityName,
  compact = false,
}: SportActionStageProps) {
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const meta = SPORT_ANIMATION_META[sportCategory] || SPORT_ANIMATION_META.Football;

  return (
    <div className="bg-charcoal-950 rounded-xl overflow-hidden border border-white/10">
      <div
        key={replayKey}
        className={`relative w-full overflow-hidden ${
          compact ? 'aspect-[16/9]' : 'aspect-[16/9] sm:aspect-[16/8]'
        } ${paused ? 'sport-stage-paused' : ''}`}
      >
        {/* Render unique sport-specific SVG animation */}
        <SportAnimationScene sport={sportCategory} />

        {/* Subtle interactive control overlay (top right) */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play sport animation' : 'Pause sport animation'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-charcoal-950/75 hover:bg-charcoal-900 text-white text-[11px] font-semibold border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3 text-lime-accent" /> : <Pause className="w-3 h-3 text-lime-accent" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(false);
              setReplayKey((k) => k + 1);
            }}
            aria-label="Replay sport animation"
            className="p-1.5 rounded-lg bg-charcoal-950/75 hover:bg-charcoal-900 text-white border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-lime-accent" />
          </button>
        </div>
      </div>

      {/* Caption strip */}
      <div className="px-4 py-3 bg-charcoal-900 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-lime-accent">
            {meta.badge}
            {facilityName ? ` · ${facilityName}` : ''}
          </p>
          <p className="text-sm font-bold text-white truncate">{meta.title}</p>
        </div>
        <p className="text-xs text-neutral-400 sm:text-right max-w-sm">{meta.subtitle}</p>
      </div>
    </div>
  );
}

function SportAnimationScene({ sport }: { sport: SportCategory }) {
  switch (sport) {
    case 'Football':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Football goal scoring animation">
          <defs>
            <linearGradient id="sa-fb-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#091510" />
              <stop offset="65%" stopColor="#0E2B1E" />
              <stop offset="100%" stopColor="#14532D" />
            </linearGradient>
          </defs>
          <rect width="640" height="320" fill="url(#sa-fb-bg)" />
          {/* Floodlights */}
          <circle cx="95" cy="48" r="70" fill="#A3E635" opacity="0.16" />
          <circle cx="545" cy="48" r="70" fill="#34D399" opacity="0.14" />
          {/* Pitch grass & white touchline */}
          <rect x="0" y="220" width="640" height="100" fill="#155D36" />
          <line x1="0" y1="220" x2="640" y2="220" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.65" />
          <ellipse cx="470" cy="252" rx="95" ry="22" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
          {/* Goalpost & Net on right */}
          <g transform="translate(505, 130)">
            <rect x="6" y="6" width="84" height="102" fill="#FFFFFF" fillOpacity="0.08" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="5 5" />
            <polyline points="0,108 0,0 92,0 92,108" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          </g>
          {/* GOAL Flash text */}
          <text
            x="550"
            y="108"
            textAnchor="middle"
            fill="#A3E635"
            fontSize="24"
            fontWeight="800"
            style={{ animation: 'animGoalFlash 3.2s ease-out infinite' }}
          >
            GOAL!
          </text>
          {/* Football player silhouette kicking */}
          <g transform="translate(65, 136)">
            <circle cx="42" cy="22" r="11" fill="#F8FAFC" />
            <path d="M40,34 L34,70 L20,106" stroke="#F8FAFC" strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d="M40,44 L66,54" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />
            <path d="M40,44 L16,58" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />
            <g style={{ transformOrigin: '36px 68px', animation: 'animFootballLeg 3.2s ease-in-out infinite' }}>
              <path d="M36,68 L62,98" stroke="#A3E635" strokeWidth="9" strokeLinecap="round" />
            </g>
          </g>
          {/* Football flying into net */}
          <g style={{ animation: 'animFootballBall 3.2s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}>
            <circle cx="140" cy="232" r="12" fill="#FFFFFF" stroke="#0D3B26" strokeWidth="2.5" />
            <polygon points="140,226 145,230 143,236 137,236 135,230" fill="#0D3B26" />
          </g>
        </svg>
      );

    case 'Cricket':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Cricket batsman hitting ball to boundary animation">
          <rect width="640" height="320" fill="#0C1C15" />
          <circle cx="520" cy="60" r="65" fill="#FDE68A" opacity="0.16" />
          {/* Outfield & rolled clay pitch strip */}
          <rect x="0" y="218" width="640" height="102" fill="#165B33" />
          <polygon points="55,222 250,222 280,275 30,275" fill="#C9A26B" opacity="0.92" />
          {/* Boundary rope on right */}
          <line x1="560" y1="218" x2="610" y2="320" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="10 6" />
          <text
            x="555"
            y="112"
            textAnchor="middle"
            fill="#A3E635"
            fontSize="24"
            fontWeight="800"
            style={{ animation: 'animGoalFlash 3.4s ease-out infinite' }}
          >
            SIX!
          </text>
          {/* Stumps */}
          <g stroke="#FDE68A" strokeWidth="4">
            <line x1="78" y1="186" x2="78" y2="245" />
            <line x1="88" y1="186" x2="88" y2="245" />
            <line x1="98" y1="186" x2="98" y2="245" />
            <line x1="76" y1="186" x2="100" y2="186" strokeWidth="3" />
          </g>
          {/* Batsman silhouette */}
          <g transform="translate(115, 134)">
            <circle cx="38" cy="20" r="11" fill="#F8FAFC" />
            <path d="M38,32 L36,72 L24,110 M36,72 L52,110" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" fill="none" />
            {/* Swinging cricket bat */}
            <g style={{ transformOrigin: '42px 46px', animation: 'animCricketBat 3.4s ease-in-out infinite' }}>
              <line x1="42" y1="46" x2="62" y2="66" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
              <rect x="58" y="60" width="12" height="52" rx="3" transform="rotate(-15 62 66)" fill="#E5C07B" stroke="#78350F" strokeWidth="1.5" />
            </g>
          </g>
          {/* Red leather cricket ball */}
          <g style={{ animation: 'animCricketBall 3.4s ease-out infinite' }}>
            <circle cx="194" cy="212" r="8" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'Basketball':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Basketball player dunking animation">
          <rect width="640" height="320" fill="#121614" />
          {/* Hardwood court floor */}
          <rect x="0" y="232" width="640" height="88" fill="#B46E36" />
          <line x1="0" y1="232" x2="640" y2="232" stroke="#FFFFFF" strokeWidth="3" />
          <rect x="380" y="232" width="200" height="88" fill="#0D3B26" fillOpacity="0.6" />
          {/* Hoop stanchion, glass backboard & rim */}
          <line x1="560" y1="90" x2="560" y2="255" stroke="#475569" strokeWidth="10" />
          <rect x="520" y="65" width="10" height="72" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
          <line x1="472" y1="118" x2="520" y2="118" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
          {/* Hoop net */}
          <polygon points="476,121 516,121 507,156 485,156" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 4" />
          {/* Jumping dunker */}
          <g style={{ animation: 'animBasketballJump 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}>
            <g transform="translate(310, 142)">
              <circle cx="30" cy="18" r="10" fill="#F8FAFC" />
              <path d="M30,30 L28,68 L18,104 M28,68 L44,96" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
              <path d="M30,38 L58,12" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            </g>
          </g>
          {/* Basketball going through rim */}
          <g style={{ animation: 'animBasketballBall 2.8s ease-in-out infinite' }}>
            <circle cx="342" cy="195" r="13" fill="#EA580C" stroke="#1E1B18" strokeWidth="2" />
            <line x1="329" y1="195" x2="355" y2="195" stroke="#1E1B18" strokeWidth="1.4" />
            <line x1="342" y1="182" x2="342" y2="208" stroke="#1E1B18" strokeWidth="1.4" />
          </g>
        </svg>
      );

    case 'Badminton':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Badminton jump smash animation">
          <rect width="640" height="320" fill="#0B1F16" />
          {/* Indoor BWF green court */}
          <rect x="0" y="232" width="640" height="88" fill="#15803D" />
          <line x1="40" y1="252" x2="600" y2="252" stroke="#FFFFFF" strokeWidth="3" />
          {/* Center badminton net */}
          <line x1="320" y1="158" x2="320" y2="256" stroke="#E2E8F0" strokeWidth="4" />
          <rect x="315" y="160" width="10" height="48" fill="#FFFFFF" fillOpacity="0.25" stroke="#FFFFFF" strokeWidth="1.5" />
          {/* Player jumping & smashing */}
          <g transform="translate(100, 128)">
            <circle cx="34" cy="20" r="10" fill="#F8FAFC" />
            <path d="M34,32 L30,72 L18,112 M30,72 L46,112" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '36px 38px', animation: 'animBadmintonArm 2.6s ease-in-out infinite' }}>
              <line x1="36" y1="38" x2="62" y2="10" stroke="#A3E635" strokeWidth="6" strokeLinecap="round" />
              <line x1="62" y1="10" x2="78" y2="-10" stroke="#FFFFFF" strokeWidth="3" />
              <ellipse cx="86" cy="-18" rx="12" ry="16" transform="rotate(35 86 -18)" fill="none" stroke="#A3E635" strokeWidth="3" />
            </g>
          </g>
          {/* Shuttlecock flying over net */}
          <g style={{ animation: 'animShuttleFly 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}>
            <polygon points="184,128 168,118 172,136" fill="#FFFFFF" />
            <circle cx="186" cy="129" r="5" fill="#A3E635" />
          </g>
        </svg>
      );

    case 'Tennis':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Tennis serve animation">
          <rect width="640" height="320" fill="#0D2118" />
          {/* ITF acrylic court */}
          <rect x="0" y="228" width="640" height="92" fill="#14532D" />
          <line x1="40" y1="258" x2="600" y2="258" stroke="#FFFFFF" strokeWidth="3.5" />
          {/* Tennis net */}
          <rect x="316" y="196" width="8" height="62" fill="#FFFFFF" fillOpacity="0.3" stroke="#FFFFFF" strokeWidth="2" />
          {/* Server silhouette */}
          <g transform="translate(88, 134)">
            <circle cx="32" cy="18" r="10" fill="#F8FAFC" />
            <path d="M32,30 L30,72 L18,118 M30,72 L46,118" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '34px 36px', animation: 'animTennisServe 3s ease-in-out infinite' }}>
              <line x1="34" y1="36" x2="54" y2="8" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
              <line x1="54" y1="8" x2="66" y2="-8" stroke="#FFFFFF" strokeWidth="3.5" />
              <ellipse cx="75" cy="-18" rx="13" ry="18" transform="rotate(35 75 -18)" fill="none" stroke="#A3E635" strokeWidth="3.5" />
            </g>
          </g>
          {/* Yellow tennis ball */}
          <g style={{ animation: 'animTennisBall 3s ease-in-out infinite' }}>
            <circle cx="156" cy="168" r="8" fill="#D9F99D" stroke="#65A30D" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'Volleyball':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Volleyball jump spike animation">
          <rect width="640" height="320" fill="#13221C" />
          {/* Sand court */}
          <rect x="0" y="232" width="640" height="88" fill="#D4A366" />
          <line x1="50" y1="262" x2="590" y2="262" stroke="#FFFFFF" strokeWidth="3" />
          {/* High Volleyball Net */}
          <line x1="320" y1="115" x2="320" y2="265" stroke="#FFFFFF" strokeWidth="5" />
          <rect x="314" y="118" width="12" height="72" fill="#FFFFFF" fillOpacity="0.25" stroke="#FFFFFF" strokeWidth="1.5" />
          {/* Spiker jumping */}
          <g style={{ animation: 'animVolleyJump 2.8s ease-in-out infinite' }}>
            <g transform="translate(210, 148)">
              <circle cx="30" cy="16" r="10" fill="#F8FAFC" />
              <path d="M30,28 L28,64 L16,96 M28,64 L40,94" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
              <path d="M30,34 L56,8" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            </g>
          </g>
          {/* Volleyball spiking downward */}
          <g style={{ animation: 'animVolleyBall 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}>
            <circle cx="278" cy="165" r="13" fill="#F8FAFC" stroke="#0E7490" strokeWidth="2.5" />
            <path d="M267,160 Q278,170 289,160" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'Hockey':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Field hockey goal strike animation">
          <rect width="640" height="320" fill="#0B1D20" />
          {/* Blue-green watered astro-turf */}
          <rect x="0" y="216" width="640" height="104" fill="#0F766E" />
          <line x1="0" y1="216" x2="640" y2="216" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M380,216 C380,295 595,295 595,216" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.6" />
          {/* Hockey Goal Cage */}
          <g transform="translate(505, 148)">
            <rect x="4" y="4" width="84" height="84" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 4" />
            <polyline points="0,88 0,0 88,0 88,88" fill="none" stroke="#FFFFFF" strokeWidth="6" />
            <rect x="0" y="72" width="88" height="16" fill="#0F172A" />
          </g>
          {/* Hockey player + curved stick */}
          <g transform="translate(95, 134)">
            <circle cx="34" cy="18" r="10" fill="#F8FAFC" />
            <path d="M34,30 L28,72 L16,112 M28,72 L46,112" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '36px 52px', animation: 'animHockeyStick 2.8s ease-in-out infinite' }}>
              <path d="M36,52 L66,104 Q72,114 82,106" fill="none" stroke="#A3E635" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>
          {/* Hockey ball */}
          <g style={{ animation: 'animHockeyBall 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}>
            <circle cx="176" cy="242" r="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'Swimming':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Swimmer freestyle stroke and water ripples animation">
          <defs>
            <linearGradient id="sa-sw-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0891B2" />
              <stop offset="100%" stopColor="#0E4A66" />
            </linearGradient>
          </defs>
          <rect width="640" height="120" fill="#0E1C1A" />
          <rect x="0" y="120" width="640" height="200" fill="url(#sa-sw-water)" />
          {/* Floating lane ropes */}
          <line x1="0" y1="158" x2="640" y2="158" stroke="#F8FAFC" strokeWidth="6" strokeDasharray="14 10" opacity="0.85" />
          <line x1="0" y1="258" x2="640" y2="258" stroke="#F43F5E" strokeWidth="6" strokeDasharray="14 10" opacity="0.85" />
          {/* Swimmer gliding across lane */}
          <g style={{ animation: 'animSwimGlide 5s linear infinite' }}>
            {/* Water ripple rings */}
            <ellipse
              cx="110"
              cy="208"
              rx="32"
              ry="10"
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="2.5"
              style={{ transformOrigin: '110px 208px', animation: 'animWaterRipple 1.6s ease-out infinite' }}
            />
            <ellipse
              cx="155"
              cy="206"
              rx="26"
              ry="8"
              fill="none"
              stroke="#A3E635"
              strokeWidth="2"
              style={{ transformOrigin: '155px 206px', animation: 'animWaterRipple 1.6s ease-out 0.6s infinite' }}
            />
            {/* Swimmer body */}
            <line x1="86" y1="206" x2="152" y2="206" stroke="#F8FAFC" strokeWidth="10" strokeLinecap="round" />
            <circle cx="166" cy="202" r="9" fill="#A3E635" />
            {/* Freestyle stroke arm */}
            <g style={{ transformOrigin: '144px 204px', animation: 'animSwimArm 1.4s linear infinite' }}>
              <path d="M144,204 L168,180" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );

    case 'Table Tennis':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Table tennis rally animation">
          <rect width="640" height="320" fill="#11161A" />
          {/* ITTF Blue Table */}
          <polygon points="110,185 530,185 570,248 70,248" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="110" y1="216" x2="530" y2="216" stroke="#FFFFFF" strokeWidth="2" opacity="0.65" />
          {/* Table legs */}
          <line x1="150" y1="248" x2="150" y2="300" stroke="#475569" strokeWidth="8" />
          <line x1="490" y1="248" x2="490" y2="300" stroke="#475569" strokeWidth="8" />
          {/* Net */}
          <rect x="316" y="158" width="8" height="58" fill="#FFFFFF" fillOpacity="0.35" stroke="#FFFFFF" strokeWidth="2" />
          {/* Left Paddle */}
          <g transform="translate(130, 148)" style={{ animation: 'animTTPaddleLeft 1.6s ease-in-out infinite' }}>
            <rect x="-4" y="20" width="8" height="22" rx="3" fill="#D97706" />
            <ellipse cx="0" cy="4" rx="16" ry="20" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
          </g>
          {/* Right Paddle */}
          <g transform="translate(505, 148)" style={{ animation: 'animTTPaddleRight 1.6s ease-in-out infinite' }}>
            <rect x="-4" y="20" width="8" height="22" rx="3" fill="#D97706" />
            <ellipse cx="0" cy="4" rx="16" ry="20" fill="#111827" stroke="#A3E635" strokeWidth="2.5" />
          </g>
          {/* Ping-pong ball rallying */}
          <g style={{ animation: 'animTTBall 1.6s ease-in-out infinite' }}>
            <circle cx="155" cy="175" r="7" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'Kabaddi':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Kabaddi raider crossing midline animation">
          <rect width="640" height="320" fill="#121E18" />
          {/* Cushioned Kabaddi court */}
          <rect x="45" y="110" width="550" height="175" rx="8" fill="#C85D2A" stroke="#FFFFFF" strokeWidth="4" />
          {/* Midline & Baulk lines */}
          <line x1="320" y1="110" x2="320" y2="285" stroke="#FFFFFF" strokeWidth="5" />
          <line x1="210" y1="110" x2="210" y2="285" stroke="#FDE68A" strokeWidth="3" />
          <line x1="430" y1="110" x2="430" y2="285" stroke="#FDE68A" strokeWidth="3" />
          <line x1="495" y1="110" x2="495" y2="285" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="8 6" />
          {/* Defenders chain on right */}
          <g style={{ animation: 'animKabaddiDefend 3s ease-in-out infinite' }}>
            {[465, 510, 545].map((x, idx) => (
              <g key={x} transform={`translate(${x}, ${165 + idx * 14})`}>
                <circle cx="0" cy="0" r="9" fill="#E2E8F0" />
                <line x1="0" y1="10" x2="0" y2="42" stroke="#E2E8F0" strokeWidth="7" strokeLinecap="round" />
              </g>
            ))}
          </g>
          {/* Raider crossing midline */}
          <g style={{ animation: 'animKabaddiRaider 3s ease-in-out infinite' }}>
            <g transform="translate(165, 178)">
              <circle cx="14" cy="0" r="10" fill="#A3E635" />
              <path d="M14,12 L10,44 L-4,66 M10,44 L26,64" stroke="#A3E635" strokeWidth="7.5" strokeLinecap="round" fill="none" />
              <path d="M14,20 L40,14" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );

    case 'Kho-Kho':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Kho-Kho players chasing around poles animation">
          <rect width="640" height="320" fill="#13261C" />
          <rect x="45" y="95" width="550" height="190" rx="8" fill="#9E4728" stroke="#FFFFFF" strokeWidth="3.5" />
          {/* Central lane */}
          <rect x="120" y="176" width="400" height="28" fill="#FFFFFF" fillOpacity="0.16" stroke="#FFFFFF" strokeWidth="2" />
          {/* Wooden posts */}
          <rect x="112" y="136" width="12" height="72" rx="4" fill="#F3E5AB" stroke="#451A03" strokeWidth="2" />
          <rect x="516" y="136" width="12" height="72" rx="4" fill="#F3E5AB" stroke="#451A03" strokeWidth="2" />
          {/* Seated players alternating */}
          {[180, 240, 300, 360, 420, 475].map((x, idx) => (
            <circle key={x} cx={x} cy="190" r="8" fill={idx % 2 === 0 ? '#F8FAFC' : '#CBD5E1'} />
          ))}
          {/* Chaser */}
          <g style={{ animation: 'animKhoChaser 3.8s linear infinite' }}>
            <circle cx="150" cy="148" r="11" fill="#A3E635" stroke="#0D3B26" strokeWidth="2.5" />
          </g>
          {/* Runner */}
          <g style={{ animation: 'animKhoRunner 3.8s linear infinite' }}>
            <circle cx="150" cy="148" r="11" fill="#FDE047" stroke="#0D3B26" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'Athletics':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Athletics sprinter running along track animation">
          <rect width="640" height="150" fill="#0D161A" />
          <rect x="0" y="150" width="640" height="170" fill="#991B1B" />
          {/* White track lanes */}
          {[178, 212, 246, 280].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#FFFFFF" strokeWidth="2.5" opacity="0.8" />
          ))}
          {/* Finish line tape */}
          <line x1="535" y1="150" x2="535" y2="320" stroke="#FFFFFF" strokeWidth="6" strokeDasharray="10 10" />
          <line x1="535" y1="152" x2="535" y2="232" stroke="#A3E635" strokeWidth="4" />
          {/* Sprinter */}
          <g style={{ animation: 'animSprintRunner 3.2s linear infinite' }}>
            {/* Speed lines */}
            <line x1="15" y1="192" x2="56" y2="192" stroke="#A3E635" strokeWidth="2.5" opacity="0.7" />
            <line x1="8" y1="208" x2="48" y2="208" stroke="#FFFFFF" strokeWidth="2" opacity="0.6" />
            <g transform="translate(65, 146)">
              <circle cx="28" cy="16" r="10" fill="#F8FAFC" />
              <line x1="26" y1="28" x2="18" y2="62" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" />
              <g style={{ transformOrigin: '20px 60px', animation: 'animSprintStride 0.55s ease-in-out infinite' }}>
                <line x1="20" y1="60" x2="42" y2="94" stroke="#A3E635" strokeWidth="7.5" strokeLinecap="round" />
              </g>
              <g style={{ transformOrigin: '20px 60px', animation: 'animSprintStride 0.55s ease-in-out 0.27s infinite' }}>
                <line x1="20" y1="60" x2="-4" y2="94" stroke="#F8FAFC" strokeWidth="7.5" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </svg>
      );

    case 'Squash':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Squash court front wall rally animation">
          <rect width="640" height="320" fill="#18181B" />
          {/* Front white plaster wall on right */}
          <rect x="440" y="38" width="150" height="218" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <line x1="440" y1="66" x2="590" y2="66" stroke="#DC2626" strokeWidth="3.5" />
          <line x1="440" y1="156" x2="590" y2="156" stroke="#DC2626" strokeWidth="3" />
          <rect x="440" y="220" width="150" height="36" fill="#E2E8F0" stroke="#DC2626" strokeWidth="3" />
          {/* Maple floor */}
          <polygon points="40,256 590,256 620,310 20,310" fill="#E5C08B" />
          <line x1="260" y1="256" x2="260" y2="310" stroke="#DC2626" strokeWidth="3" />
          {/* Player */}
          <g transform="translate(110, 156)">
            <circle cx="28" cy="18" r="10" fill="#F8FAFC" />
            <path d="M28,30 L26,68 L14,102 M26,68 L42,102" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '30px 44px', animation: 'animBadmintonArm 2.2s ease-in-out infinite' }}>
              <line x1="30" y1="44" x2="62" y2="34" stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="72" cy="30" rx="11" ry="14" fill="none" stroke="#A3E635" strokeWidth="3" />
            </g>
          </g>
          {/* Squash ball driving off front wall */}
          <g style={{ animation: 'animSquashBall 2.2s ease-in-out infinite' }}>
            <circle cx="182" cy="196" r="7" fill="#A3E635" stroke="#09090B" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'Gym & Fitness':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Gym overhead barbell press animation">
          <rect width="640" height="320" fill="#111614" />
          <rect x="0" y="246" width="640" height="74" fill="#1F2937" />
          {/* Squat Rack Uprights */}
          <line x1="210" y1="68" x2="210" y2="255" stroke="#475569" strokeWidth="8" />
          <line x1="430" y1="68" x2="430" y2="255" stroke="#475569" strokeWidth="8" />
          <line x1="210" y1="74" x2="430" y2="74" stroke="#334155" strokeWidth="6" />
          {/* Athlete */}
          <g transform="translate(290, 128)">
            <circle cx="30" cy="22" r="11" fill="#F8FAFC" />
            <path d="M30,36 L30,78 L16,122 M30,78 L44,122" stroke="#F8FAFC" strokeWidth="9" strokeLinecap="round" fill="none" />
          </g>
          {/* Moving Olympic Barbell */}
          <g style={{ animation: 'animBarbellPress 2.4s ease-in-out infinite' }}>
            <line x1="215" y1="156" x2="425" y2="156" stroke="#E2E8F0" strokeWidth="6" strokeLinecap="round" />
            {/* Bumper plates */}
            <rect x="220" y="132" width="14" height="48" rx="3" fill="#A3E635" />
            <rect x="238" y="138" width="10" height="36" rx="2" fill="#16A34A" />
            <rect x="406" y="132" width="14" height="48" rx="3" fill="#A3E635" />
            <rect x="392" y="138" width="10" height="36" rx="2" fill="#16A34A" />
          </g>
        </svg>
      );

    case 'Baseball':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Baseball home run swing animation">
          <rect width="640" height="320" fill="#0C1920" />
          <rect x="0" y="220" width="640" height="100" fill="#155E35" />
          <ellipse cx="145" cy="252" rx="85" ry="22" fill="#C27849" />
          {/* Outfield Wall */}
          <line x1="560" y1="170" x2="560" y2="232" stroke="#A3E635" strokeWidth="6" />
          <text
            x="545"
            y="112"
            textAnchor="middle"
            fill="#A3E635"
            fontSize="20"
            fontWeight="800"
            style={{ animation: 'animGoalFlash 3.4s ease-out infinite' }}
          >
            HOME RUN!
          </text>
          {/* Batter */}
          <g transform="translate(105, 134)">
            <circle cx="32" cy="18" r="10" fill="#F8FAFC" />
            <path d="M32,30 L30,72 L18,112 M30,72 L46,112" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '34px 44px', animation: 'animBaseballSwing 3.4s ease-in-out infinite' }}>
              <line x1="34" y1="44" x2="88" y2="22" stroke="#E5C07B" strokeWidth="7" strokeLinecap="round" />
            </g>
          </g>
          {/* Baseball */}
          <g style={{ animation: 'animBaseballBall 3.4s ease-out infinite' }}>
            <circle cx="176" cy="196" r="7.5" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'Rugby':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Rugby kick between H-goalposts animation">
          <rect width="640" height="320" fill="#0B1813" />
          <rect x="0" y="222" width="640" height="98" fill="#155D36" />
          <line x1="0" y1="222" x2="640" y2="222" stroke="#FFFFFF" strokeWidth="3" opacity="0.7" />
          {/* H-Shaped Rugby Goalposts */}
          <g transform="translate(485, 76)">
            <line x1="0" y1="0" x2="0" y2="156" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            <line x1="74" y1="0" x2="74" y2="156" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            <line x1="0" y1="100" x2="74" y2="100" stroke="#FFFFFF" strokeWidth="6" />
            <rect x="-5" y="128" width="10" height="28" fill="#A3E635" />
            <rect x="69" y="128" width="10" height="28" fill="#A3E635" />
          </g>
          {/* Kicker */}
          <g transform="translate(86, 134)">
            <circle cx="34" cy="18" r="10" fill="#F8FAFC" />
            <path d="M34,30 L28,72 L16,112" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" fill="none" />
            <g style={{ transformOrigin: '28px 70px', animation: 'animFootballLeg 3.2s ease-in-out infinite' }}>
              <path d="M28,70 L56,100" stroke="#A3E635" strokeWidth="8.5" strokeLinecap="round" />
            </g>
          </g>
          {/* Oval Rugby Ball */}
          <g style={{ animation: 'animRugbyBall 3.2s ease-out infinite' }}>
            <ellipse cx="152" cy="226" rx="14" ry="9" fill="#92400E" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="144" y1="226" x2="160" y2="226" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'Handball':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Handball jump shot throw animation">
          <rect width="640" height="320" fill="#101B20" />
          <rect x="0" y="226" width="640" height="94" fill="#1D6F8A" />
          <path d="M395,226 C395,292 605,292 605,226" fill="#14B8A6" fillOpacity="0.4" stroke="#FFFFFF" strokeWidth="3" />
          {/* Striped Red & White Handball Goal */}
          <g transform="translate(505, 134)">
            <rect x="4" y="4" width="84" height="94" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="5 5" />
            <polyline points="0,98 0,0 88,0 88,98" fill="none" stroke="#FFFFFF" strokeWidth="7" />
            <polyline points="0,98 0,0 88,0 88,98" fill="none" stroke="#DC2626" strokeWidth="7" strokeDasharray="14 14" />
          </g>
          {/* Jump-shot player */}
          <g style={{ animation: 'animHandballJump 2.8s ease-in-out infinite' }}>
            <g transform="translate(125, 142)">
              <circle cx="30" cy="16" r="10" fill="#F8FAFC" />
              <path d="M30,28 L26,66 L14,102 M26,66 L44,96" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
              <path d="M30,36 L58,20" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            </g>
          </g>
          {/* Handball */}
          <g style={{ animation: 'animHandballBall 2.8s ease-out infinite' }}>
            <circle cx="195" cy="180" r="9.5" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'Skating':
      return (
        <svg viewBox="0 0 640 320" className="w-full h-full block" role="img" aria-label="Speed skater gliding along oval rink animation">
          <rect width="640" height="165" fill="#0F1820" />
          {/* Curved Banked Rink Track */}
          <path d="M0,165 Q320,132 640,165 L640,320 L0,320 Z" fill="#334155" />
          <path d="M0,165 Q320,132 640,165" fill="none" stroke="#A3E635" strokeWidth="4.5" />
          <path d="M0,235 Q320,202 640,235" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="16 14" opacity="0.8" />
          {/* Gliding Speed Skater */}
          <g style={{ animation: 'animSkaterGlide 3.4s linear infinite' }}>
            {/* Carving trail lines */}
            <line x1="10" y1="242" x2="72" y2="242" stroke="#38BDF8" strokeWidth="3" opacity="0.8" />
            <line x1="24" y1="252" x2="80" y2="252" stroke="#A3E635" strokeWidth="2.5" opacity="0.7" />
            <g transform="translate(80, 152)">
              {/* Helmet + aerodynamic tuck */}
              <ellipse cx="38" cy="18" rx="12" ry="9" fill="#A3E635" />
              <path d="M30,28 L16,58 L38,88 M16,58 L2,88" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
              {/* Inline skate wheels */}
              <circle cx="34" cy="94" r="4" fill="#38BDF8" />
              <circle cx="44" cy="94" r="4" fill="#38BDF8" />
              <circle cx="-2" cy="94" r="4" fill="#38BDF8" />
              <circle cx="8" cy="94" r="4" fill="#38BDF8" />
            </g>
          </g>
        </svg>
      );
  }
}
