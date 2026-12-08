import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, RotateCcw } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';

const STORY_TEXT =
  'Earlier, travel was slow without modern vehicles — today, fast vehicles take us across land, water, air, and even space!';

type TerrainType = 'path' | 'grass' | 'road' | 'highway' | 'rail' | 'water' | 'sky' | 'space';

interface TravelSpeedItem {
  letter: string;
  distance: string;
  sampleKm: number;
  mode: string;
  landmark: string;
  multiplierText: string;
  insight: string;
  accentText: string;
  accentHex: string;
  badgeClass: string;
  barBgClass: string;
  terrain: TerrainType;
  barPct: number;
  animDuration: number;
}

const SPEED_ITEMS: TravelSpeedItem[] = [
  {
    letter: 'a',
    distance: '3–5 km',
    sampleKm: 4,
    mode: 'on foot',
    landmark: 'Walk to nearby school',
    multiplierText: '1× Base Speed',
    insight: 'About a steady 1-hour walk around your neighbourhood.',
    accentText: 'text-amber-600',
    accentHex: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barBgClass: 'bg-amber-500',
    terrain: 'path',
    barPct: 12,
    animDuration: 5.0,
  },
  {
    letter: 'b',
    distance: '10–15 km',
    sampleKm: 12,
    mode: 'on horseback',
    landmark: 'Across a small town',
    multiplierText: '~3× faster than walking',
    insight: 'Galloping on horseback covers 3 times the distance of walking!',
    accentText: 'text-orange-600',
    accentHex: '#EA580C',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    barBgClass: 'bg-orange-500',
    terrain: 'grass',
    barPct: 24,
    animDuration: 3.8,
  },
  {
    letter: 'c',
    distance: '12–20 km',
    sampleKm: 16,
    mode: 'by cycle',
    landmark: 'To a nearby town',
    multiplierText: '~4× faster than walking',
    insight: 'Two wheels multiply human effort — fast and eco-friendly!',
    accentText: 'text-emerald-600',
    accentHex: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barBgClass: 'bg-emerald-500',
    terrain: 'road',
    barPct: 30,
    animDuration: 3.2,
  },
  {
    letter: 'd',
    distance: '40–60 km',
    sampleKm: 50,
    mode: 'by motorbike',
    landmark: 'Across a big city',
    multiplierText: '~12× faster than walking',
    insight: 'Fast enough to ride across an entire city in just 1 hour!',
    accentText: 'text-blue-600',
    accentHex: '#2563EB',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    barBgClass: 'bg-blue-600',
    terrain: 'highway',
    barPct: 48,
    animDuration: 2.3,
  },
  {
    letter: 'e',
    distance: '40–160 km',
    sampleKm: 120,
    mode: 'by train',
    landmark: 'From city to city',
    multiplierText: '~30× faster than walking',
    insight: 'Express trains zoom non-stop on steel tracks between cities.',
    accentText: 'text-indigo-600',
    accentHex: '#4F46E5',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    barBgClass: 'bg-indigo-600',
    terrain: 'rail',
    barPct: 64,
    animDuration: 1.75,
  },
  {
    letter: 'f',
    distance: '25–45 km',
    sampleKm: 35,
    mode: 'by ship',
    landmark: 'Across wide water',
    multiplierText: '~9× faster than walking',
    insight: 'Ships carry heavy cargo and travellers steadily across oceans.',
    accentText: 'text-cyan-600',
    accentHex: '#0891B2',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    barBgClass: 'bg-cyan-600',
    terrain: 'water',
    barPct: 42,
    animDuration: 2.7,
  },
  {
    letter: 'g',
    distance: '750–920 km',
    sampleKm: 850,
    mode: 'by aircraft',
    landmark: 'Across whole states',
    multiplierText: '~200× faster than walking',
    insight: 'What takes 200 hours on foot takes a jet plane just 1 hour!',
    accentText: 'text-sky-600',
    accentHex: '#0284C7',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    barBgClass: 'bg-sky-500',
    terrain: 'sky',
    barPct: 84,
    animDuration: 1.2,
  },
  {
    letter: 'h',
    distance: 'minimum 28,000 km',
    sampleKm: 28000,
    mode: 'by spacecraft',
    landmark: 'Around the Earth!',
    multiplierText: '~7,000× faster than walking',
    insight: 'So blazing fast it orbits the entire Earth in about 90 minutes!',
    accentText: 'text-violet-300',
    accentHex: '#A78BFA',
    badgeClass: 'bg-violet-950/80 text-violet-200 border-violet-400/50',
    barBgClass: 'bg-violet-500',
    terrain: 'space',
    barPct: 100,
    animDuration: 0.9,
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

// Detailed vector vehicle illustrations inside 120x64 box — ALL clearly facing RIGHT (+x)
const VehicleGraphic: React.FC<{ letter: string }> = ({ letter }) => {
  switch (letter) {
    case 'a': // Detailed side-profile walking person facing RIGHT
      return (
        <g>
          {/* Back leg */}
          <path d="M54 37 L44 55 L49 57" stroke="#1E293B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Front leg */}
          <path d="M62 37 L72 56 L78 56" stroke="#0F172A" strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Back arm */}
          <path d="M55 24 L45 34" stroke="#B45309" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          {/* Backpack */}
          <rect x="46" y="21" width="9" height="14" rx="4" fill="#92400E" />
          {/* Torso */}
          <path d="M53 20 L65 20 L64 38 L52 38 Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Front arm */}
          <path d="M62 23 L72 32" stroke="#FCD34D" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Head + Cap facing RIGHT */}
          <circle cx="60" cy="12" r="6" fill="#FDBA74" />
          <path d="M54 11 C54 6 65 6 66 10 L71 11 L54 11 Z" fill="#D97706" />
        </g>
      );

    case 'b': // Galloping horse & rider facing RIGHT
      return (
        <g>
          {/* Flowing dark tail on left */}
          <path d="M26 27 C17 24 12 29 10 35 C16 33 21 34 26 32 Z" fill="#451A03" />
          {/* Hind legs */}
          <path d="M33 38 L22 52 L17 55" stroke="#78350F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M39 38 L34 55 L38 57" stroke="#92400E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Front galloping legs */}
          <path d="M72 37 L86 48 L92 46" stroke="#78350F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M67 38 L78 55 L83 56" stroke="#92400E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Horse torso */}
          <path d="M27 28 C34 22 65 22 76 27 C80 31 78 39 70 40 L34 40 C26 40 24 34 27 28 Z" fill="#B45309" />
          {/* Mane */}
          <path d="M70 25 L82 11 L77 10 L65 23 Z" fill="#451A03" />
          {/* Curved neck + horse head & muzzle pointing RIGHT */}
          <path d="M68 29 L81 12 C84 9 88 9 91 11 L101 18 C103 20 101 24 97 24 L89 23 L80 35 Z" fill="#B45309" />
          {/* Pointed ears */}
          <path d="M81 11 L83 4 L87 10 Z" fill="#92400E" />
          {/* Eye & bridle */}
          <circle cx="90" cy="15" r="1.4" fill="#0F172A" />
          <line x1="95" y1="18" x2="98" y2="23" stroke="#FEF3C7" strokeWidth="1.5" />
          {/* Saddle + Rider */}
          <path d="M46 24 L61 24 L59 31 L48 31 Z" fill="#DC2626" />
          <circle cx="54" cy="11" r="4.5" fill="#FDBA74" />
          <path d="M49 16 L59 16 L58 26 L50 26 Z" fill="#EA580C" />
          <path d="M57 18 L72 22" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'c': // Detailed bicycle + cyclist facing RIGHT
      return (
        <g>
          {/* Wheels */}
          <circle cx="30" cy="44" r="11" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="30" cy="44" r="2.2" fill="#059669" />
          <circle cx="84" cy="44" r="11" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="84" cy="44" r="2.2" fill="#059669" />
          {/* Frame */}
          <path d="M30 44 L51 44 L70 28 L46 28 Z" fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" />
          <path d="M51 44 L44 23 M67 21 L84 44" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
          {/* Seat & Handlebar */}
          <line x1="40" y1="23" x2="49" y2="23" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M65 21 L73 21 L76 24" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          {/* Cyclist */}
          <path d="M48 26 L56 36 L52 44" stroke="#0F172A" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M45 24 L57 17 L64 25" stroke="#10B981" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M57 18 L71 22" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="62" cy="11" r="4.8" fill="#FDBA74" />
          <path d="M57 10 C58 5 66 5 68 10 Z" fill="#047857" />
        </g>
      );

    case 'd': // Sleek Motorbike facing RIGHT
      return (
        <g>
          {/* Exhaust */}
          <path d="M18 42 L42 44 L42 40 L18 39 Z" fill="#64748B" />
          {/* Tyres */}
          <circle cx="28" cy="44" r="11.5" fill="#0F172A" />
          <circle cx="28" cy="44" r="6" fill="#CBD5E1" />
          <circle cx="88" cy="44" r="11.5" fill="#0F172A" />
          <circle cx="88" cy="44" r="6" fill="#CBD5E1" />
          {/* Fork & Body */}
          <path d="M74 22 L88 44" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 33 L46 31 L62 24 L78 24 L84 31 L68 41 L38 41 Z" fill="#2563EB" />
          {/* Seat */}
          <path d="M31 28 L52 28 L49 32 L30 32 Z" fill="#1E293B" />
          {/* Windshield & Headlight pointing RIGHT */}
          <path d="M72 23 L80 15 L83 23 Z" fill="#93C5FD" />
          <circle cx="86" cy="27" r="3.5" fill="#FEF08A" />
          <path d="M89 24 L112 20 L112 34 L89 30 Z" fill="#FEF08A" fillOpacity="0.32" />
        </g>
      );

    case 'e': // High-speed Aerodynamic Bullet Train facing RIGHT
      return (
        <g>
          {/* Pantograph */}
          <path d="M26 17 L34 9 L42 17" fill="none" stroke="#475569" strokeWidth="2" />
          {/* Main sleek body with pointed nose on RIGHT */}
          <path
            d="M6 20 L84 20 C98 20 112 29 116 39 C116 42 113 44 108 44 L6 44 Z"
            fill="#FFFFFF"
            stroke="#4F46E5"
            strokeWidth="2.5"
          />
          {/* Speed accent stripe */}
          <path d="M6 34 L112 34 L115 39 L6 39 Z" fill="#4F46E5" />
          {/* Cockpit windshield on RIGHT */}
          <path d="M88 22 C96 22 103 27 107 32 L88 32 Z" fill="#312E81" />
          {/* Passenger windows */}
          {[16, 30, 44, 58, 72].map((wx) => (
            <rect key={wx} x={wx} y="24" width="10" height="7" rx="2" fill="#C7D2FE" />
          ))}
          {/* Bogies / wheels */}
          <circle cx="22" cy="47" r="4" fill="#1E293B" />
          <circle cx="36" cy="47" r="4" fill="#1E293B" />
          <circle cx="76" cy="47" r="4" fill="#1E293B" />
          <circle cx="90" cy="47" r="4" fill="#1E293B" />
        </g>
      );

    case 'f': // Ocean Ship facing RIGHT
      return (
        <g>
          {/* Funnel / Smokestack */}
          <path d="M36 8 L46 8 L48 18 L34 18 Z" fill="#0891B2" />
          <rect x="36" y="8" width="10" height="3.5" fill="#0F172A" />
          {/* Upper Cabin Decks */}
          <path d="M28 18 L72 18 L78 27 L24 27 Z" fill="#FFFFFF" stroke="#0891B2" strokeWidth="2" />
          <rect x="34" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          <rect x="46" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          <rect x="58" y="20" width="8" height="4" rx="1" fill="#BAE6FD" />
          {/* Hull with sharp bow pointing RIGHT */}
          <path d="M12 27 L106 27 L92 48 L20 48 Z" fill="#0E7490" />
          <path d="M16 39 L98 39 L94 45 L18 45 Z" fill="#F97316" />
          {[32, 46, 60, 74].map((px) => (
            <circle key={px} cx={px} cy="33" r="2.3" fill="#E0F2FE" />
          ))}
        </g>
      );

    case 'g': // Sleek Jet Aircraft clearly facing & flying RIGHT
      return (
        <g>
          {/* Far upper wing */}
          <path d="M58 25 L43 11 L54 11 L72 25 Z" fill="#0369A1" />
          {/* Tail fin on LEFT */}
          <path d="M16 27 L6 9 L19 9 L31 26 Z" fill="#0284C7" />
          {/* Fuselage with nose cone on RIGHT */}
          <path
            d="M14 32 C14 26 22 24 38 24 L86 24 C99 24 110 28 113 33 C110 38 99 40 86 40 L22 40 C16 40 14 37 14 32 Z"
            fill="#FFFFFF"
            stroke="#0284C7"
            strokeWidth="2.4"
          />
          {/* Blue airline stripe */}
          <path d="M16 33 L109 33 L105 36 L16 36 Z" fill="#0EA5E9" />
          {/* Cockpit windshield on RIGHT */}
          <path d="M92 26 C99 26 104 28 107 31 L92 31 Z" fill="#0F172A" />
          {/* Cabin windows */}
          {[34, 42, 50, 58, 66, 74, 82].map((wx) => (
            <circle key={wx} cx={wx} cy="29" r="1.8" fill="#38BDF8" />
          ))}
          {/* Main foreground swept wing */}
          <path d="M52 34 L34 54 L47 54 L72 34 Z" fill="#0284C7" />
          {/* Jet engine under wing */}
          <rect x="47" y="38" width="16" height="7" rx="3.5" fill="#475569" />
        </g>
      );

    case 'h': // Rocket Spacecraft pointing & blazing RIGHT
    default:
      return (
        <g>
          {/* Exhaust flames on LEFT */}
          <path d="M28 28 L2 22 L12 32 L0 33 L12 36 L2 42 L28 36 Z" fill="#F97316" />
          <path d="M28 30 L10 32 L28 35 Z" fill="#FDE047" />
          {/* Fins on LEFT */}
          <path d="M36 22 L22 10 L35 10 L48 22 Z" fill="#7C3AED" />
          <path d="M36 42 L22 54 L35 54 L48 42 Z" fill="#7C3AED" />
          {/* Sleek shuttle body + nose on RIGHT */}
          <path
            d="M28 22 L76 22 C94 22 108 28 114 32 C108 36 94 42 76 42 L28 42 Z"
            fill="#F8FAFC"
            stroke="#A78BFA"
            strokeWidth="2.2"
          />
          {/* Nose tip */}
          <path d="M98 25 C106 27 111 30 114 32 C111 34 106 37 98 39 Z" fill="#4C1D95" />
          {/* Cockpit window */}
          <path d="M78 26 L89 29 L89 35 L78 38 Z" fill="#38BDF8" />
          {/* Crew cabin portholes */}
          <circle cx="52" cy="32" r="3.4" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="1.5" />
          <circle cx="65" cy="32" r="3.4" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="1.5" />
        </g>
      );
  }
};

// Fullscreen ambient background environment for each speed slide
const FullscreenEnvironment: React.FC<{ item: TravelSpeedItem }> = ({ item }) => {
  const isSpace = item.terrain === 'space';

  const bgGradient =
    item.terrain === 'space'
      ? 'from-slate-950 via-indigo-950 to-violet-950'
      : item.terrain === 'sky'
      ? 'from-sky-200 via-sky-100 to-blue-50'
      : item.terrain === 'water'
      ? 'from-sky-100 via-cyan-50 to-cyan-100'
      : item.terrain === 'path'
      ? 'from-amber-100/80 via-amber-50 to-orange-50'
      : item.terrain === 'grass'
      ? 'from-sky-100 via-emerald-50 to-green-100'
      : 'from-sky-100 via-slate-50 to-slate-100';

  return (
    <div className={`absolute inset-0 bg-gradient-to-b ${bgGradient} overflow-hidden pointer-events-none z-0`}>
      <svg
        viewBox="0 0 1200 660"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full"
      >
        {/* SPACE ENVIRONMENT */}
        {item.terrain === 'space' && (
          <>
            {[
              [80, 70, 2],
              [190, 120, 1.5],
              [310, 55, 2.2],
              [450, 110, 1.4],
              [590, 65, 2.5],
              [720, 140, 1.6],
              [860, 75, 2],
              [990, 130, 1.8],
              [1120, 85, 2.2],
              [140, 260, 1.5],
              [380, 290, 1.8],
              [810, 270, 1.6],
              [1060, 250, 2],
              [240, 410, 1.5],
              [940, 400, 1.8],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#F8FAFC" fillOpacity="0.8" />
            ))}
            {/* Glowing curved Earth horizon at bottom */}
            <path d="M -80 660 Q 600 450 1280 660 Z" fill="#1E40AF" fillOpacity="0.55" />
            <path d="M -80 660 Q 600 475 1280 660 Z" fill="#2563EB" fillOpacity="0.45" />
            <path
              d="M -80 660 Q 600 450 1280 660"
              fill="none"
              stroke="#60A5FA"
              strokeWidth="4"
              strokeOpacity="0.65"
            />
          </>
        )}

        {/* SKY / AIRCRAFT ENVIRONMENT */}
        {item.terrain === 'sky' && (
          <>
            <circle cx="1030" cy="95" r="48" fill="#FEF08A" fillOpacity="0.7" />
            {/* Soft high clouds */}
            <g fill="#FFFFFF" fillOpacity="0.85">
              <ellipse cx="200" cy="130" rx="85" ry="26" />
              <ellipse cx="240" cy="112" rx="52" ry="28" />
              <ellipse cx="860" cy="160" rx="95" ry="28" />
              <ellipse cx="810" cy="142" rx="56" ry="28" />
            </g>
            {/* Fluffy cloud floor along bottom */}
            <path
              d="M0 570 Q 120 510 240 555 T 480 545 T 720 560 T 960 540 T 1200 565 L 1200 660 L 0 660 Z"
              fill="#FFFFFF"
              fillOpacity="0.92"
            />
          </>
        )}

        {/* WATER / SHIP ENVIRONMENT */}
        {item.terrain === 'water' && (
          <>
            <circle cx="190" cy="100" r="44" fill="#FDE68A" fillOpacity="0.75" />
            <path
              d="M0 500 Q 75 480 150 500 T 300 500 T 450 500 T 600 500 T 750 500 T 900 500 T 1050 500 T 1200 500 L 1200 660 L 0 660 Z"
              fill="#67E8F9"
              fillOpacity="0.55"
            />
            <path
              d="M0 545 Q 90 525 180 545 T 360 545 T 540 545 T 720 545 T 900 545 T 1080 545 T 1200 545 L 1200 660 L 0 660 Z"
              fill="#06B6D4"
              fillOpacity="0.45"
            />
          </>
        )}

        {/* LAND ENVIRONMENTS (PATH, GRASS, ROAD, HIGHWAY, RAIL) */}
        {(item.terrain === 'path' ||
          item.terrain === 'grass' ||
          item.terrain === 'road' ||
          item.terrain === 'highway' ||
          item.terrain === 'rail') && (
          <>
            {/* Distant rolling hills */}
            <path
              d="M0 505 Q 260 430 560 490 T 1200 475 L 1200 660 L 0 660 Z"
              fill={item.terrain === 'path' ? '#FDE68A' : '#BBF7D0'}
              fillOpacity="0.55"
            />

            {/* City skyline silhouette for motorbike / train */}
            {(item.terrain === 'highway' || item.terrain === 'rail') && (
              <g fill="#CBD5E1" fillOpacity="0.55">
                <rect x="850" y="385" width="42" height="115" rx="3" />
                <rect x="902" y="345" width="52" height="155" rx="3" />
                <rect x="964" y="395" width="44" height="105" rx="3" />
                <rect x="1018" y="365" width="48" height="135" rx="3" />
                <rect x="1078" y="405" width="38" height="95" rx="3" />
              </g>
            )}

            {/* Ground & Track Strip */}
            <rect
              x="0"
              y="520"
              width="1200"
              height="140"
              fill={
                item.terrain === 'road' || item.terrain === 'highway'
                  ? '#334155'
                  : item.terrain === 'rail'
                  ? '#E2E8F0'
                  : item.terrain === 'grass'
                  ? '#86EFAC'
                  : '#F59E0B'
              }
              fillOpacity={
                item.terrain === 'road' || item.terrain === 'highway'
                  ? 0.9
                  : item.terrain === 'path'
                  ? 0.25
                  : 0.55
              }
            />

            {(item.terrain === 'road' || item.terrain === 'highway') && (
              <line
                x1="0"
                y1="576"
                x2="1200"
                y2="576"
                stroke="#F8FAFC"
                strokeWidth="4"
                strokeDasharray="24 22"
                strokeOpacity="0.7"
              />
            )}

            {item.terrain === 'rail' && (
              <>
                <line x1="0" y1="538" x2="1200" y2="538" stroke="#475569" strokeWidth="4" />
                {Array.from({ length: 34 }, (_, i) => (
                  <rect key={i} x={i * 36 + 8} y="542" width="18" height="7" rx="1.5" fill="#64748B" />
                ))}
              </>
            )}
          </>
        )}

        {/* ANIMATED FULL-WIDTH VEHICLE GLIDING ACROSS THE ENVIRONMENT */}
        <motion.g
          key={`env-veh-${item.letter}`}
          initial={{ x: -140 }}
          animate={{ x: 1240 }}
          transition={{
            duration: item.animDuration,
            ease: 'linear',
            repeat: Infinity,
            repeatDelay: 0.35,
          }}
        >
          {/* Speed motion lines for faster modes */}
          {item.barPct >= 40 && (
            <g
              stroke={isSpace ? '#A78BFA' : item.accentHex}
              strokeOpacity="0.45"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <line
                x1="-52"
                y1={item.terrain === 'sky' || item.terrain === 'space' ? 468 : 504}
                x2="-8"
                y2={item.terrain === 'sky' || item.terrain === 'space' ? 468 : 504}
              />
              <line
                x1="-78"
                y1={item.terrain === 'sky' || item.terrain === 'space' ? 482 : 518}
                x2="-14"
                y2={item.terrain === 'sky' || item.terrain === 'space' ? 482 : 518}
              />
            </g>
          )}

          <g
            transform={`translate(0, ${
              item.terrain === 'sky'
                ? 440
                : item.terrain === 'space'
                ? 428
                : item.terrain === 'water'
                ? 472
                : 474
            }) scale(1.35)`}
          >
            <VehicleGraphic letter={item.letter} />
          </g>
        </motion.g>
      </svg>
    </div>
  );
};

// Compact 1-Hour Clock + Live km Counter Widget
const HourDistanceBadge: React.FC<{ item: TravelSpeedItem }> = ({ item }) => {
  const [counterKm, setCounterKm] = useState<number>(0);
  const isSpace = item.terrain === 'space';

  useEffect(() => {
    setCounterKm(0);
    const start = performance.now();
    const durationMs = Math.min(1600, Math.max(850, item.animDuration * 420));
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setCounterKm(Math.round(item.sampleKm * eased));
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [item]);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex flex-wrap items-center justify-center gap-4 px-5 py-3 rounded-2xl border backdrop-blur-md shadow-xs cursor-default ${
        isSpace
          ? 'bg-slate-900/75 border-violet-400/35 text-white'
          : 'bg-white/90 border-slate-200 text-slate-900'
      }`}
    >
      {/* 1-Hour Clock */}
      <div className="flex items-center gap-2.5">
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke={isSpace ? '#334155' : '#E2E8F0'}
            strokeWidth="2.5"
          />
          <motion.circle
            key={`clk-r-${item.letter}`}
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke={item.accentHex}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="88"
            initial={{ strokeDashoffset: 88 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            transform="rotate(-90 18 18)"
          />
          <motion.line
            key={`clk-h-${item.letter}`}
            x1="18"
            y1="18"
            x2="18"
            y2="8"
            stroke={isSpace ? '#F8FAFC' : '#0F172A'}
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            style={{ originX: '18px', originY: '18px' }}
          />
        </svg>
        <div className="text-left">
          <div className={`text-[10px] font-bold uppercase tracking-wider ${isSpace ? 'text-slate-400' : 'text-slate-400'}`}>
            In 1 Hour
          </div>
          <div className={`text-lg font-extrabold tabular-nums leading-tight ${item.accentText}`}>
            ~{fmt(counterKm)} km
          </div>
        </div>
      </div>

      <div className={`w-px h-7 ${isSpace ? 'bg-slate-700' : 'bg-slate-200'}`} />

      <span className={`px-3 py-1 rounded-xl border text-xs font-bold ${item.badgeClass}`}>
        {item.multiplierText}
      </span>

      <span className={`text-xs font-semibold ${isSpace ? 'text-slate-300' : 'text-slate-600'}`}>
        {item.landmark}
      </span>
    </div>
  );
};

// stepIndex: -1 = intro image slide, 0..7 = items (a)..(h), 8 = final recap
export const Page15: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [displayedText, setDisplayedText] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (stepIndex !== -1) return;
    if (timerRef.current) window.clearInterval(timerRef.current);
    setDisplayedText('');
    let index = 0;

    timerRef.current = window.setInterval(() => {
      if (index < STORY_TEXT.length) {
        setDisplayedText(STORY_TEXT.slice(0, index + 1));
        index++;
      } else {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }, 35);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [stepIndex]);

  useEffect(() => {
    if (stepIndex >= SPEED_ITEMS.length) {
      markCompleted('page-15');
    }
  }, [stepIndex, markCompleted]);

  const handleScreenTap = () => {
    if (stepIndex === -1) {
      if (displayedText.length < STORY_TEXT.length) {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDisplayedText(STORY_TEXT);
      } else {
        setStepIndex(0);
      }
      return;
    }

    if (stepIndex < SPEED_ITEMS.length) {
      setStepIndex((i) => i + 1);
    } else {
      nextTopic();
    }
  };

  const handleScreenBack = () => {
    if (stepIndex > -1) {
      setStepIndex((i) => Math.max(-1, i - 1));
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleScreenTap, handleScreenBack);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStepIndex((i) => Math.max(-1, i - 1));
  };

  const currentItem =
    stepIndex >= 0 && stepIndex < SPEED_ITEMS.length ? SPEED_ITEMS[stepIndex] : null;
  const isSpace = currentItem?.terrain === 'space';

  return (
    <div
      onClick={handleRootTap}
      className={`absolute inset-0 overflow-hidden flex flex-col select-none ${
        stepIndex === -1
          ? 'bg-black p-0 cursor-pointer'
          : stepIndex < SPEED_ITEMS.length
          ? 'p-5 sm:p-8 cursor-pointer items-center justify-start pt-8 sm:pt-12'
          : 'bg-transparent p-5 sm:p-8 cursor-default items-center justify-center overflow-y-auto'
      }`}
    >
      <AnimatePresence mode="wait">
        {/* SLIDE 0: FULLSCREEN STORY IMAGE + TYPING TEXT */}
        {stepIndex === -1 && (
          <motion.div
            key="p15-image-slide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 w-full h-full z-0 overflow-hidden"
          >
            <img
              src={`${import.meta.env.BASE_URL}images/image 4.png`}
              alt="Evolution from slow travel on foot and animals to fast modern vehicles"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />

            <div className="absolute bottom-10 left-6 right-6 sm:left-12 sm:right-12 z-10 text-center max-w-4xl mx-auto">
              <p className="text-white text-lg sm:text-2xl md:text-3xl font-semibold leading-relaxed tracking-wide drop-shadow-lg font-sans">
                {displayedText}
                <span className="inline-block w-2.5 h-6 bg-blue-500 ml-1 animate-pulse align-middle" />
              </p>
            </div>
          </motion.div>
        )}

        {/* SLIDES (a) to (h): FULLSCREEN ENVIRONMENT + BIG HERO TEXT */}
        {currentItem && (
          <motion.div
            key={`p15-item-${currentItem.letter}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 flex flex-col items-center justify-start pt-7 sm:pt-10 px-5"
          >
            <FullscreenEnvironment item={currentItem} />

            <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center text-center">
              {/* Top Step Dots & Back */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-3 mb-5 cursor-default"
              >
                <button
                  type="button"
                  onClick={handlePrev}
                  title="Previous"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isSpace
                      ? 'text-slate-400 hover:text-white hover:bg-white/10'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/80'
                  }`}
                >
                  <ChevronLeft size={16} />
                </button>

                <div className="flex items-center gap-1.5">
                  {SPEED_ITEMS.map((item, idx) => (
                    <button
                      key={item.letter}
                      type="button"
                      onClick={() => setStepIndex(idx)}
                      title={`(${item.letter}) ${item.distance} ${item.mode}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === stepIndex
                          ? `w-6 ${item.barBgClass}`
                          : idx < stepIndex
                          ? isSpace
                            ? 'w-2 bg-slate-500'
                            : 'w-2 bg-slate-400'
                          : isSpace
                          ? 'w-2 bg-slate-700'
                          : 'w-2 bg-slate-300/80 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>

                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isSpace ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {stepIndex + 1} / {SPEED_ITEMS.length}
                </span>
              </div>

              <p
                className={`text-sm sm:text-lg font-medium mb-3 ${
                  isSpace ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                In an hour, a person can generally travel —
              </p>

              {/* Letter Badge */}
              <span
                className={`px-3.5 py-0.5 rounded-full text-xs font-bold border mb-3 ${currentItem.badgeClass}`}
              >
                ({currentItem.letter})
              </span>

              {/* BIG BOLD HERO TEXT */}
              <h1
                className={`text-5xl sm:text-7xl font-extrabold tracking-tight tabular-nums leading-none mb-2 ${
                  isSpace ? 'text-white' : 'text-slate-900'
                }`}
              >
                <span className={currentItem.accentText}>{currentItem.distance}</span>
              </h1>

              <p
                className={`text-2xl sm:text-4xl font-bold mb-6 ${
                  isSpace ? 'text-slate-100' : 'text-slate-800'
                }`}
              >
                {currentItem.mode}
              </p>

              {/* Clock + Distance + Speed Multiplier */}
              <div className="mb-4">
                <HourDistanceBadge item={currentItem} />
              </div>

              {/* Clean 1-line insight */}
              <p
                className={`text-sm sm:text-lg font-medium max-w-lg mb-3 ${
                  isSpace ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {currentItem.insight}
              </p>

              <span
                className={`text-xs font-medium ${
                  isSpace ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Tap anywhere for next →
              </span>
            </div>
          </motion.div>
        )}

        {/* FINAL RECAP: ALL 8 COMPARED AT A GLANCE */}
        {stepIndex >= SPEED_ITEMS.length && (
          <motion.div
            key="p15-summary"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
              In 1 Hour — Speed Ladder
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-5">
              From Walking to Space Travel!
            </h1>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6 text-left">
              {SPEED_ITEMS.map((item, idx) => (
                <button
                  key={item.letter}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  className="rounded-2xl border border-slate-200 bg-white hover:border-blue-300 px-4 py-3 flex items-center gap-3.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <div className="w-14 h-9 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 120 64" className="w-14 h-9">
                      <VehicleGraphic letter={item.letter} />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-slate-400">({item.letter})</span>
                      <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {item.distance}{' '}
                        <span className="font-semibold text-slate-600">{item.mode}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${item.barPct}%` }}
                          className={`h-full rounded-full ${item.barBgClass}`}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        {item.multiplierText.replace(' faster than walking', '')}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStepIndex(-1)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 font-semibold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw size={15} />
              <span>Watch Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
