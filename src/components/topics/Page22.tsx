import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Bike,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Eye,
  GripHorizontal,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page22Stage = 'q1' | 'q2' | 'q3' | 'sort' | 'complete';

const STAGE_ORDER: Page22Stage[] = ['q1', 'q2', 'q3', 'sort'];

const Q1_ANSWERS = ['23,600', '23,750', '23,900', '24,050', '24,200'] as const;
const Q2_ANSWERS = ['38,200', '38,300', '38,400', '38,500', '38,550'] as const;
const Q3_ANSWER = "Sheetal's car";

type SortDirection = 'asc' | 'desc';
type SortMotif = 'bike' | 'town' | 'tag' | 'mountain' | 'book' | 'trophy';

interface SortableItem {
  id: string;
  value: number;
  title?: string;
  label: string;
  colorClass: string;
  accentHex: string;
}

interface SortChallenge {
  id: string;
  order: SortDirection;
  motif: SortMotif;
  badgeLabel: string;
  headingPrefix: string;
  entityPlural: string;
  leftEndpoint: string;
  rightEndpoint: string;
  clue: string;
  items: SortableItem[];
  expected: SortableItem[];
}

const PALETTE: Array<{ colorClass: string; accentHex: string }> = [
  { colorClass: 'text-blue-600', accentHex: '#2563EB' },
  { colorClass: 'text-amber-600', accentHex: '#D97706' },
  { colorClass: 'text-violet-600', accentHex: '#7C3AED' },
  { colorClass: 'text-emerald-600', accentHex: '#059669' },
  { colorClass: 'text-rose-600', accentHex: '#E11D48' },
  { colorClass: 'text-cyan-600', accentHex: '#0891B2' },
];

const fmtNum = (n: number) => n.toLocaleString('en-IN');

const makeChallenge = (cfg: {
  id: string;
  order: SortDirection;
  motif: SortMotif;
  badgeLabel: string;
  headingPrefix: string;
  entityPlural: string;
  leftEndpoint: string;
  rightEndpoint: string;
  clue: string;
  entries: Array<{ value: number; label?: string; title?: string }>;
}): SortChallenge => {
  const items: SortableItem[] = cfg.entries.map((entry, idx) => {
    const pal = PALETTE[idx % PALETTE.length];
    return {
      id: `${cfg.id}-${idx}`,
      value: entry.value,
      title: entry.title,
      label: entry.label ?? fmtNum(entry.value),
      colorClass: pal.colorClass,
      accentHex: pal.accentHex,
    };
  });
  const expected = [...items].sort((a, b) =>
    cfg.order === 'asc' ? a.value - b.value : b.value - a.value
  );
  return {
    id: cfg.id,
    order: cfg.order,
    motif: cfg.motif,
    badgeLabel: cfg.badgeLabel,
    headingPrefix: cfg.headingPrefix,
    entityPlural: cfg.entityPlural,
    leftEndpoint: cfg.leftEndpoint,
    rightEndpoint: cfg.rightEndpoint,
    clue: cfg.clue,
    items,
    expected,
  };
};

const SORT_CHALLENGES: SortChallenge[] = [
  // 1 (Original Q4): Electric Bikes Ascending (5-digit)
  makeChallenge({
    id: 'sort-1',
    order: 'asc',
    motif: 'bike',
    badgeLabel: 'Ascending · Electric Bikes',
    headingPrefix: 'Arrange the electric bike prices in',
    entityPlural: 'Electric Bikes',
    leftEndpoint: 'Lowest Price (#1)',
    rightEndpoint: 'Highest Price (#6)',
    clue: 'Start with the smallest Ten-Thousands digit: ₹39,999 → ₹49,900 → ₹89,999 → then compare ₹90,000, ₹93,743, and ₹94,983!',
    entries: [
      { value: 90000, label: '₹90,000' },
      { value: 89999, label: '₹89,999' },
      { value: 94983, label: '₹94,983' },
      { value: 49900, label: '₹49,900' },
      { value: 93743, label: '₹93,743' },
      { value: 39999, label: '₹39,999' },
    ],
  }),
  // 2 (Original Q5): Town Populations Descending (5-digit)
  makeChallenge({
    id: 'sort-2',
    order: 'desc',
    motif: 'town',
    badgeLabel: 'Descending · Town Populations',
    headingPrefix: 'Arrange the town populations in',
    entityPlural: 'Towns',
    leftEndpoint: 'Highest Population (#1)',
    rightEndpoint: 'Lowest Population (#6)',
    clue: 'Start with the largest population first: compare 66,540 vs 65,232 (66k > 65k), then 56,380 → 53,231 → 51,336 → 45,858!',
    entries: [
      { value: 65232, title: 'Town 1' },
      { value: 53231, title: 'Town 2' },
      { value: 56380, title: 'Town 3' },
      { value: 51336, title: 'Town 4' },
      { value: 45858, title: 'Town 5' },
      { value: 66540, title: 'Town 6' },
    ],
  }),
  // 3: Ascending 2-digit (10s)
  makeChallenge({
    id: 'sort-3',
    order: 'asc',
    motif: 'tag',
    badgeLabel: 'Ascending · Toy Prices (10s)',
    headingPrefix: 'Arrange the sticker prices in',
    entityPlural: 'Stickers',
    leftEndpoint: 'Lowest Price (#1)',
    rightEndpoint: 'Highest Price (#6)',
    clue: 'Compare the Tens digit first: 18 < 29 < 45 < 63 < 74 < 91.',
    entries: [
      { value: 74, label: '₹74' },
      { value: 18, label: '₹18' },
      { value: 91, label: '₹91' },
      { value: 45, label: '₹45' },
      { value: 29, label: '₹29' },
      { value: 63, label: '₹63' },
    ],
  }),
  // 4: Descending 2-digit (10s)
  makeChallenge({
    id: 'sort-4',
    order: 'desc',
    motif: 'trophy',
    badgeLabel: 'Descending · Quiz Scores (10s)',
    headingPrefix: 'Arrange the quiz scores in',
    entityPlural: 'Scores',
    leftEndpoint: 'Highest Score (#1)',
    rightEndpoint: 'Lowest Score (#6)',
    clue: 'Pick the largest 2-digit score first: 96 > 84 > 78 > 59 > 42 > 37.',
    entries: [
      { value: 59, title: 'Team A' },
      { value: 96, title: 'Team B' },
      { value: 37, title: 'Team C' },
      { value: 84, title: 'Team D' },
      { value: 42, title: 'Team E' },
      { value: 78, title: 'Team F' },
    ],
  }),
  // 5: Ascending 3-digit (100s)
  makeChallenge({
    id: 'sort-5',
    order: 'asc',
    motif: 'book',
    badgeLabel: 'Ascending · Book Pages (100s)',
    headingPrefix: 'Arrange the book page counts in',
    entityPlural: 'Books',
    leftEndpoint: 'Fewest Pages (#1)',
    rightEndpoint: 'Most Pages (#6)',
    clue: 'Look at the Hundreds digit first: 145 < 308 < 490 < 612 < 784 < 925.',
    entries: [
      { value: 612, title: 'Book A' },
      { value: 145, title: 'Book B' },
      { value: 925, title: 'Book C' },
      { value: 308, title: 'Book D' },
      { value: 784, title: 'Book E' },
      { value: 490, title: 'Book F' },
    ],
  }),
  // 6: Descending 3-digit (100s)
  makeChallenge({
    id: 'sort-6',
    order: 'desc',
    motif: 'tag',
    badgeLabel: 'Descending · Toy Prices (100s)',
    headingPrefix: 'Arrange the toy prices in',
    entityPlural: 'Toys',
    leftEndpoint: 'Highest Price (#1)',
    rightEndpoint: 'Lowest Price (#6)',
    clue: 'Start from the costliest toy: ₹875 > ₹857 > ₹640 > ₹499 > ₹325 > ₹210.',
    entries: [
      { value: 499, label: '₹499' },
      { value: 857, label: '₹857' },
      { value: 210, label: '₹210' },
      { value: 875, label: '₹875' },
      { value: 325, label: '₹325' },
      { value: 640, label: '₹640' },
    ],
  }),
  // 7: Ascending Mixed 3-digit & 4-digit
  makeChallenge({
    id: 'sort-7',
    order: 'asc',
    motif: 'mountain',
    badgeLabel: 'Ascending · Hill Heights (100s–1,000s)',
    headingPrefix: 'Arrange the hill heights in',
    entityPlural: 'Hills',
    leftEndpoint: 'Lowest Height (#1)',
    rightEndpoint: 'Highest Height (#6)',
    clue: '3-digit numbers come before 4-digit numbers! Start with 780 m and 945 m.',
    entries: [
      { value: 2410, label: '2,410 m', title: 'Hill 1' },
      { value: 780, label: '780 m', title: 'Hill 2' },
      { value: 1850, label: '1,850 m', title: 'Hill 3' },
      { value: 945, label: '945 m', title: 'Hill 4' },
      { value: 3120, label: '3,120 m', title: 'Hill 5' },
      { value: 1095, label: '1,095 m', title: 'Hill 6' },
    ],
  }),
  // 8: Descending 4-digit (1,000s)
  makeChallenge({
    id: 'sort-8',
    order: 'desc',
    motif: 'town',
    badgeLabel: 'Descending · Village Visitors (1,000s)',
    headingPrefix: 'Arrange the visitor counts in',
    entityPlural: 'Villages',
    leftEndpoint: 'Most Visitors (#1)',
    rightEndpoint: 'Fewest Visitors (#6)',
    clue: 'Compare Thousands first: 9,420 > 8,105 > 6,540 > 5,090 > 4,830 > 2,999.',
    entries: [
      { value: 5090, title: 'Fair 1' },
      { value: 9420, title: 'Fair 2' },
      { value: 2999, title: 'Fair 3' },
      { value: 6540, title: 'Fair 4' },
      { value: 8105, title: 'Fair 5' },
      { value: 4830, title: 'Fair 6' },
    ],
  }),
  // 9: Ascending 4-digit tricky zeros
  makeChallenge({
    id: 'sort-9',
    order: 'asc',
    motif: 'tag',
    badgeLabel: 'Ascending · Watch Prices (1,000s)',
    headingPrefix: 'Arrange the watch prices in',
    entityPlural: 'Watches',
    leftEndpoint: 'Lowest Price (#1)',
    rightEndpoint: 'Highest Price (#6)',
    clue: 'Be careful with 4,009, 4,090, and 4,900! Look closely at the Hundreds and Tens digits.',
    entries: [
      { value: 4900, label: '₹4,900' },
      { value: 4009, label: '₹4,009' },
      { value: 3899, label: '₹3,899' },
      { value: 4090, label: '₹4,090' },
      { value: 5010, label: '₹5,010' },
      { value: 4100, label: '₹4,100' },
    ],
  }),
  // 10: Descending 4-digit (1,000s)
  makeChallenge({
    id: 'sort-10',
    order: 'desc',
    motif: 'mountain',
    badgeLabel: 'Descending · Peak Heights (1,000s)',
    headingPrefix: 'Arrange the peak heights in',
    entityPlural: 'Peaks',
    leftEndpoint: 'Tallest Peak (#1)',
    rightEndpoint: 'Shortest Peak (#6)',
    clue: 'All start with 7 or 8 Thousands: check Hundreds next (8,848 > 8,611 > 8,167 > 7,902 > 7,450 > 7,120).',
    entries: [
      { value: 7902, label: '7,902 m' },
      { value: 8611, label: '8,611 m' },
      { value: 7120, label: '7,120 m' },
      { value: 8848, label: '8,848 m' },
      { value: 7450, label: '7,450 m' },
      { value: 8167, label: '8,167 m' },
    ],
  }),
  // 11: Ascending Mixed 4-digit & 5-digit
  makeChallenge({
    id: 'sort-11',
    order: 'asc',
    motif: 'bike',
    badgeLabel: 'Ascending · Cycle Prices (1,000s–10,000s)',
    headingPrefix: 'Arrange the cycle prices in',
    entityPlural: 'Cycles',
    leftEndpoint: 'Lowest Price (#1)',
    rightEndpoint: 'Highest Price (#6)',
    clue: '4-digit prices (₹8,750, ₹9,990) come before 5-digit prices (₹10,005 onwards)!',
    entries: [
      { value: 12450, label: '₹12,450' },
      { value: 9990, label: '₹9,990' },
      { value: 15800, label: '₹15,800' },
      { value: 8750, label: '₹8,750' },
      { value: 10005, label: '₹10,005' },
      { value: 11200, label: '₹11,200' },
    ],
  }),
  // 12: Descending Mixed 4-digit & 5-digit
  makeChallenge({
    id: 'sort-12',
    order: 'desc',
    motif: 'book',
    badgeLabel: 'Descending · Library Books (1,000s–10,000s)',
    headingPrefix: 'Arrange the library book counts in',
    entityPlural: 'Libraries',
    leftEndpoint: 'Most Books (#1)',
    rightEndpoint: 'Fewest Books (#6)',
    clue: '5-digit totals come first! Start with 21,400 → 18,950 → 10,500, then the 4-digit totals.',
    entries: [
      { value: 9850, title: 'Lib 1' },
      { value: 18950, title: 'Lib 2' },
      { value: 7420, title: 'Lib 3' },
      { value: 21400, title: 'Lib 4' },
      { value: 10500, title: 'Lib 5' },
      { value: 8999, title: 'Lib 6' },
    ],
  }),
  // 13: Ascending 5-digit (10,000s)
  makeChallenge({
    id: 'sort-13',
    order: 'asc',
    motif: 'town',
    badgeLabel: 'Ascending · City Trees (10,000s)',
    headingPrefix: 'Arrange the tree counts in',
    entityPlural: 'Parks',
    leftEndpoint: 'Fewest Trees (#1)',
    rightEndpoint: 'Most Trees (#6)',
    clue: 'Compare Ten Thousands first: 14,900 < 23,410 < 31,080 < 45,620 < 52,100 < 60,050.',
    entries: [
      { value: 45620, title: 'Park A' },
      { value: 14900, title: 'Park B' },
      { value: 60050, title: 'Park C' },
      { value: 23410, title: 'Park D' },
      { value: 52100, title: 'Park E' },
      { value: 31080, title: 'Park F' },
    ],
  }),
  // 14: Descending 5-digit (10,000s)
  makeChallenge({
    id: 'sort-14',
    order: 'desc',
    motif: 'tag',
    badgeLabel: 'Descending · Laptop Prices (10,000s)',
    headingPrefix: 'Arrange the laptop prices in',
    entityPlural: 'Laptops',
    leftEndpoint: 'Highest Price (#1)',
    rightEndpoint: 'Lowest Price (#6)',
    clue: 'Highest Ten Thousands first: ₹78,900 > ₹64,500 > ₹59,990 > ₹48,250 > ₹36,400 > ₹29,999.',
    entries: [
      { value: 48250, label: '₹48,250' },
      { value: 78900, label: '₹78,900' },
      { value: 29999, label: '₹29,999' },
      { value: 64500, label: '₹64,500' },
      { value: 36400, label: '₹36,400' },
      { value: 59990, label: '₹59,990' },
    ],
  }),
  // 15: Ascending 5-digit close digits (32k family)
  makeChallenge({
    id: 'sort-15',
    order: 'asc',
    motif: 'trophy',
    badgeLabel: 'Ascending · Step Counts (10,000s)',
    headingPrefix: 'Arrange the weekly steps in',
    entityPlural: 'Walkers',
    leftEndpoint: 'Fewest Steps (#1)',
    rightEndpoint: 'Most Steps (#6)',
    clue: 'All start with 32,xxx! Compare Hundreds, Tens, and Ones: 32,045 < 32,054 < 32,405 < 32,450 < 32,504 < 32,540.',
    entries: [
      { value: 32450, title: 'Day 1' },
      { value: 32054, title: 'Day 2' },
      { value: 32540, title: 'Day 3' },
      { value: 32045, title: 'Day 4' },
      { value: 32504, title: 'Day 5' },
      { value: 32405, title: 'Day 6' },
    ],
  }),
  // 16: Descending 5-digit close digits (54k family)
  makeChallenge({
    id: 'sort-16',
    order: 'desc',
    motif: 'town',
    badgeLabel: 'Descending · Town Populations (10,000s)',
    headingPrefix: 'Arrange the populations in',
    entityPlural: 'Towns',
    leftEndpoint: 'Highest (#1)',
    rightEndpoint: 'Lowest (#6)',
    clue: 'All are near 54,000! Compare Thousands & Hundreds carefully: 54,890 > 54,809 > 54,320 > 54,230 > 54,098 > 54,089.',
    entries: [
      { value: 54230, title: 'Zone 1' },
      { value: 54890, title: 'Zone 2' },
      { value: 54089, title: 'Zone 3' },
      { value: 54809, title: 'Zone 4' },
      { value: 54098, title: 'Zone 5' },
      { value: 54320, title: 'Zone 6' },
    ],
  }),
  // 17: Ascending 5-digit (10,000s up to 99k)
  makeChallenge({
    id: 'sort-17',
    order: 'asc',
    motif: 'bike',
    badgeLabel: 'Ascending · Scooter Prices (10,000s)',
    headingPrefix: 'Arrange the scooter prices in',
    entityPlural: 'Scooters',
    leftEndpoint: 'Lowest Price (#1)',
    rightEndpoint: 'Highest Price (#6)',
    clue: 'Compare Ten Thousands cleanly: ₹58,400 < ₹67,250 < ₹74,900 < ₹81,300 < ₹88,650 < ₹96,400.',
    entries: [
      { value: 81300, label: '₹81,300' },
      { value: 58400, label: '₹58,400' },
      { value: 96400, label: '₹96,400' },
      { value: 74900, label: '₹74,900' },
      { value: 67250, label: '₹67,250' },
      { value: 88650, label: '₹88,650' },
    ],
  }),
  // 18: Descending 5-digit tricky zeros (70k-90k)
  makeChallenge({
    id: 'sort-18',
    order: 'desc',
    motif: 'mountain',
    badgeLabel: 'Descending · Flight Distances (10,000s)',
    headingPrefix: 'Arrange the distances in',
    entityPlural: 'Routes',
    leftEndpoint: 'Longest Route (#1)',
    rightEndpoint: 'Shortest Route (#6)',
    clue: 'Start with 90,000s down to 70,000s: 90,200 > 90,020 > 80,500 > 80,050 > 70,900 > 70,090.',
    entries: [
      { value: 80050, label: '80,050 km' },
      { value: 90200, label: '90,200 km' },
      { value: 70090, label: '70,090 km' },
      { value: 90020, label: '90,020 km' },
      { value: 70900, label: '70,900 km' },
      { value: 80500, label: '80,500 km' },
    ],
  }),
  // 19: Ascending Full-Span (2-digit to 5-digit TTh)
  makeChallenge({
    id: 'sort-19',
    order: 'asc',
    motif: 'trophy',
    badgeLabel: 'Ascending · All Sizes (10s to 10,000s)',
    headingPrefix: 'Arrange from 2-digit to 5-digit numbers in',
    entityPlural: 'Numbers',
    leftEndpoint: 'Smallest (#1)',
    rightEndpoint: 'Largest (#6)',
    clue: 'Count the number of digits first! 2 digits (85) < 3 digits (412) < 4 digits (3,900 & 7,250) < 5 digits (18,400 & 62,150).',
    entries: [
      { value: 18400 },
      { value: 412 },
      { value: 62150 },
      { value: 3900 },
      { value: 85 },
      { value: 7250 },
    ],
  }),
  // 20: Descending Full-Span (5-digit TTh down to 2-digit)
  makeChallenge({
    id: 'sort-20',
    order: 'desc',
    motif: 'tag',
    badgeLabel: 'Descending · Final Mix (10,000s to 10s)',
    headingPrefix: 'Arrange from largest to smallest in',
    entityPlural: 'Numbers',
    leftEndpoint: 'Largest (#1)',
    rightEndpoint: 'Smallest (#6)',
    clue: 'More digits means a bigger number! Start with the 5-digit numbers (91,500 → 44,080), then 4-digit, 3-digit, and 2-digit.',
    entries: [
      { value: 940 },
      { value: 44080 },
      { value: 99 },
      { value: 91500 },
      { value: 8020 },
      { value: 1650 },
    ],
  }),
];

interface ActiveDrag {
  itemId: string;
  sourceSlot: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

const SortCardGraphic: React.FC<{
  motif: SortMotif;
  color: string;
  value: number;
  minVal: number;
  maxVal: number;
}> = ({ motif, color, value, minVal, maxVal }) => {
  if (motif === 'bike') {
    return (
      <svg viewBox="0 0 64 36" className="w-12 h-7">
        <circle cx="15" cy="25" r="8" fill="none" stroke="#1E293B" strokeWidth="2.5" />
        <circle cx="15" cy="25" r="2" fill={color} />
        <circle cx="49" cy="25" r="8" fill="none" stroke="#1E293B" strokeWidth="2.5" />
        <circle cx="49" cy="25" r="2" fill={color} />
        <path
          d="M15 25 L28 25 L38 14 L24 14 Z"
          fill="none"
          stroke={color}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M36 9 L42 9 L49 25" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="21" y1="11" x2="27" y2="11" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="26" y="16" width="8" height="5" rx="1.5" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.2" />
      </svg>
    );
  }

  const ratio = maxVal > minVal ? (value - minVal) / (maxVal - minVal) : 0.5;
  const barH = Math.round(12 + Math.max(0.1, Math.min(1, ratio)) * 18);

  if (motif === 'town') {
    return (
      <svg viewBox="0 0 64 36" className="w-12 h-7">
        <rect x="10" y={34 - barH * 0.7} width="12" height={barH * 0.7} rx="2" fill={color} fillOpacity="0.45" />
        <rect x="25" y={34 - barH} width="14" height={barH} rx="2" fill={color} />
        <rect x="42" y={34 - barH * 0.8} width="12" height={barH * 0.8} rx="2" fill={color} fillOpacity="0.7" />
        <line x1="6" y1="34" x2="58" y2="34" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (motif === 'mountain') {
    return (
      <svg viewBox="0 0 64 36" className="w-12 h-7">
        <polygon points="8,33 25,8 42,33" fill={color} fillOpacity="0.85" />
        <polygon points="28,33 43,14 57,33" fill={color} fillOpacity="0.45" />
        <polygon points="21,14 25,8 29,14 27,13 25,15 23,13" fill="#FFFFFF" />
      </svg>
    );
  }

  if (motif === 'book') {
    return (
      <svg viewBox="0 0 64 36" className="w-12 h-7">
        <path
          d="M12 9 C19 7 27 8 32 12 C37 8 45 7 52 9 L52 30 C45 28 37 29 32 32 C27 29 19 28 12 30 Z"
          fill={color}
          fillOpacity="0.16"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="32" y1="12" x2="32" y2="32" stroke={color} strokeWidth="2" />
      </svg>
    );
  }

  if (motif === 'tag') {
    return (
      <svg viewBox="0 0 64 36" className="w-12 h-7">
        <path
          d="M14 18 L24 8 L50 8 L50 28 L24 28 Z"
          fill={color}
          fillOpacity="0.18"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="18" r="2.5" fill={color} />
        <line x1="31" y1="15" x2="44" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <line x1="31" y1="21" x2="41" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // trophy
  return (
    <svg viewBox="0 0 64 36" className="w-12 h-7">
      <path
        d="M22 8 H42 V16 C42 22 37 25 32 25 C27 25 22 22 22 16 Z"
        fill={color}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="2.2"
      />
      <path d="M22 11 H16 C16 17 19 19 22 19" fill="none" stroke={color} strokeWidth="2" />
      <path d="M42 11 H48 C48 17 45 19 42 19" fill="none" stroke={color} strokeWidth="2" />
      <line x1="32" y1="25" x2="32" y2="31" stroke={color} strokeWidth="2.4" />
      <line x1="25" y1="31" x2="39" y2="31" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
};

interface SortChallengeProgress {
  slots: Array<string | null>;
  checked: boolean;
  won: boolean;
}

const EMPTY_SLOTS: Array<string | null> = [null, null, null, null, null, null];

export const Page22: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page22Stage>('q1');

  // Q1, Q2, Q3 '?' reveal state
  const [q1Revealed, setQ1Revealed] = useState<boolean[]>([false, false, false, false, false]);
  const [q2Revealed, setQ2Revealed] = useState<boolean[]>([false, false, false, false, false]);
  const [q3Revealed, setQ3Revealed] = useState<boolean>(false);

  // 20 Ascending / Descending Sorter Challenges state
  const [sortIdx, setSortIdx] = useState<number>(0);
  const [sortProgressMap, setSortProgressMap] = useState<Record<string, SortChallengeProgress>>({});

  const [showClue, setShowClue] = useState<boolean>(false);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wonAtRef = useRef<number>(0);

  const activeChallenge = SORT_CHALLENGES[sortIdx];
  const currentSortProgress: SortChallengeProgress = sortProgressMap[activeChallenge.id] ?? {
    slots: EMPTY_SLOTS,
    checked: false,
    won: false,
  };

  useEffect(() => {
    setMascotVisible(stage !== 'complete');
    stopTimer();
    if (stage !== 'complete') setMascot('curious');
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  // Reset clue when moving between steps or challenges
  useEffect(() => {
    setShowClue(false);
    setActiveDrag(null);
    setHoverSlot(null);
  }, [stage, sortIdx]);

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'q1') {
      setQ1Revealed([true, true, true, true, true]);
      setMascot('happy');
    } else if (stage === 'q2') {
      setQ2Revealed([true, true, true, true, true]);
      setMascot('happy');
    } else if (stage === 'q3') {
      setQ3Revealed(true);
      setMascot('happy');
    } else if (stage === 'sort') {
      setSortProgressMap((prev) => ({
        ...prev,
        [activeChallenge.id]: {
          slots: activeChallenge.expected.map((item) => item.id),
          checked: true,
          won: true,
        },
      }));
      setMascot('dance');
      if (sortIdx === SORT_CHALLENGES.length - 1) {
        markCompleted('page-22');
      }
    }
  }, [revealAnswers, stage, activeChallenge, sortIdx, setMascot, markCompleted]);

  const isSortStage = stage === 'sort';
  const activeSortItems = activeChallenge.items;
  const activeSortExpected = activeChallenge.expected;
  const activeSlots = currentSortProgress.slots;
  const activeChecked = currentSortProgress.checked;
  const activeWon = currentSortProgress.won;
  const minVal = Math.min(...activeSortItems.map((i) => i.value));
  const maxVal = Math.max(...activeSortItems.map((i) => i.value));

  const updateCurrentSort = useCallback(
    (updater: (prev: SortChallengeProgress) => SortChallengeProgress) => {
      setSortProgressMap((prev) => {
        const cur = prev[activeChallenge.id] ?? {
          slots: EMPTY_SLOTS,
          checked: false,
          won: false,
        };
        return {
          ...prev,
          [activeChallenge.id]: updater(cur),
        };
      });
    },
    [activeChallenge.id]
  );

  const findItem = useCallback(
    (id: string | null) =>
      id ? activeSortItems.find((item) => item.id === id) ?? null : null,
    [activeSortItems]
  );

  const placedIds = new Set(activeSlots.filter((x): x is string => x !== null));
  const trayItems = activeSortItems.filter((item) => !placedIds.has(item.id));
  const allSixPlaced = activeSlots.every((s) => s !== null);

  const placeItemInSlot = useCallback(
    (itemId: string, targetSlot: number, sourceSlot: number | null) => {
      if (activeWon) return;
      updateCurrentSort((cur) => {
        const nextSlots = [...cur.slots];
        const displaced = nextSlots[targetSlot];
        if (sourceSlot !== null) {
          nextSlots[sourceSlot] = displaced;
        }
        nextSlots[targetSlot] = itemId;
        return { ...cur, checked: false, slots: nextSlots };
      });
    },
    [activeWon, updateCurrentSort]
  );

  const handleTapTrayItem = useCallback(
    (itemId: string) => {
      if (activeWon) return;
      const firstEmpty = activeSlots.findIndex((s) => s === null);
      if (firstEmpty === -1) return;
      placeItemInSlot(itemId, firstEmpty, null);
    },
    [activeWon, activeSlots, placeItemInSlot]
  );

  const handleClearSlot = useCallback(
    (slotIdx: number) => {
      if (activeWon || activeSlots[slotIdx] === null) return;
      updateCurrentSort((cur) => {
        const nextSlots = [...cur.slots];
        nextSlots[slotIdx] = null;
        return { ...cur, checked: false, slots: nextSlots };
      });
    },
    [activeWon, activeSlots, updateCurrentSort]
  );

  const findSlotAtPoint = useCallback((x: number, y: number): number | null => {
    const pad = 16;
    for (let i = 0; i < 6; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        x >= rect.left - pad &&
        x <= rect.right + pad &&
        y >= rect.top - pad &&
        y <= rect.bottom + pad
      ) {
        return i;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!activeDrag || !isSortStage) return;

    const handleMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const moved = activeDrag.hasMoved || dist > 6;
      setActiveDrag((prev) =>
        prev ? { ...prev, currentX: e.clientX, currentY: e.clientY, hasMoved: moved } : null
      );
      if (moved) {
        setHoverSlot(findSlotAtPoint(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const didDrag = activeDrag.hasMoved || dist > 6;

      if (didDrag) {
        const hitSlot = findSlotAtPoint(e.clientX, e.clientY);
        if (hitSlot !== null) {
          placeItemInSlot(activeDrag.itemId, hitSlot, activeDrag.sourceSlot);
        } else if (activeDrag.sourceSlot !== null) {
          handleClearSlot(activeDrag.sourceSlot);
        }
      } else {
        if (activeDrag.sourceSlot !== null) {
          handleClearSlot(activeDrag.sourceSlot);
        } else {
          handleTapTrayItem(activeDrag.itemId);
        }
      }

      setActiveDrag(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeDrag, isSortStage, findSlotAtPoint, placeItemInSlot, handleClearSlot, handleTapTrayItem]);

  const handleCheckSort = () => {
    if (!allSixPlaced) return;
    const isExact = activeSlots.every((id, idx) => id === activeSortExpected[idx].id);
    if (isExact) {
      wonAtRef.current = Date.now();
      updateCurrentSort((cur) => ({ ...cur, checked: true, won: true }));
      setMascot('dance');
      if (sortIdx === SORT_CHALLENGES.length - 1) markCompleted('page-22');
    } else {
      updateCurrentSort((cur) => ({ ...cur, checked: true, won: false }));
      setMascot('sad');
    }
  };

  const handleAutoSort = () => {
    wonAtRef.current = Date.now();
    updateCurrentSort(() => ({
      slots: activeSortExpected.map((item) => item.id),
      checked: true,
      won: true,
    }));
    setShowClue(false);
    setMascot('dance');
    if (sortIdx === SORT_CHALLENGES.length - 1) markCompleted('page-22');
  };

  const handleResetAll = () => {
    setQ1Revealed([false, false, false, false, false]);
    setQ2Revealed([false, false, false, false, false]);
    setQ3Revealed(false);
    setSortIdx(0);
    setSortProgressMap({});
    setShowClue(false);
    setStage('q1');
  };

  const stageNum = STAGE_ORDER.indexOf(stage);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'q1') {
        setStage('q2');
      } else if (stage === 'q2') {
        setStage('q3');
      } else if (stage === 'q3') {
        setStage('sort');
      } else if (stage === 'sort') {
        if (Date.now() - wonAtRef.current < 800) return;
        if (sortIdx < SORT_CHALLENGES.length - 1) {
          setSortIdx((i) => i + 1);
        } else {
          markCompleted('page-22');
          setStage('complete');
        }
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setSortIdx(SORT_CHALLENGES.length - 1);
        setStage('sort');
      } else if (stage === 'sort') {
        if (sortIdx > 0) {
          setSortIdx((i) => i - 1);
        } else {
          setStage('q3');
        }
      } else if (stageNum > 0) {
        setStage(STAGE_ORDER[stageNum - 1]);
      } else if (stage === 'q1') {
        prevTopic();
      }
    }
  );

  const renderBlankBox = (
    revealed: boolean,
    value: string,
    onTap: () => void,
    wide = false
  ) => (
    <button
      type="button"
      onClick={onTap}
      title={revealed ? value : 'Tap to reveal'}
      className={`h-14 px-4 rounded-2xl border-2 text-xl sm:text-2xl font-extrabold tabular-nums transition-all inline-flex items-center justify-center ${
        wide ? 'min-w-[180px]' : 'min-w-[110px]'
      } ${
        revealed
          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
          : 'bg-amber-50/75 hover:bg-amber-100 border-dashed border-amber-400 text-amber-700 cursor-pointer'
      }`}
    >
      {revealed ? value : '?'}
    </button>
  );

  const totalQuestionsCount = 3 + SORT_CHALLENGES.length;
  const currentQuestionNum = stage === 'sort' ? 4 + sortIdx : stageNum + 1;

  const renderTopStepper = () => (
    <div className="w-full flex flex-col gap-2 mb-3">
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(stageNum > 0 || (stage === 'sort' && sortIdx > 0)) && (
            <button
              type="button"
              onClick={() => {
                if (stage === 'sort' && sortIdx > 0) {
                  setSortIdx((i) => i - 1);
                } else {
                  setStage(STAGE_ORDER[Math.max(0, stageNum - 1)]);
                }
              }}
              className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
          )}
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700 whitespace-nowrap">
            Question {currentQuestionNum} of {totalQuestionsCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {STAGE_ORDER.map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => setStage(s)}
              className={`px-2.5 h-7 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                stage === s
                  ? 'bg-blue-600 text-white'
                  : idx < stageNum
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                  : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s === 'sort' ? `Order (1–${SORT_CHALLENGES.length})` : `Q${idx + 1}`}
            </button>
          ))}
        </div>
      </div>

      {stage === 'sort' && (
        <div
          data-no-tap="true"
          className="w-full flex flex-wrap items-center justify-center gap-1"
        >
          {SORT_CHALLENGES.map((ch, idx) => {
            const done = !!sortProgressMap[ch.id]?.won;
            const active = idx === sortIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSortIdx(idx)}
                title={`${idx + 1}. ${ch.badgeLabel}`}
                className={`w-6 h-6 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white shadow-2xs'
                    : done
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-4 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {/* ========= STEP 1: Q1 ========= */}
        {stage === 'q1' && (
          <motion.div
            key="p22-q1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 tabular-nums text-balance">
              Write <span className="whitespace-nowrap">5 numbers</span> between{' '}
              <span className="text-blue-600 whitespace-nowrap">23,568</span> and{' '}
              <span className="text-blue-600 whitespace-nowrap">24,234</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-500 mb-7">
              Tap each <strong className="text-amber-600">?</strong> box to reveal an example!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-semibold text-slate-500 mb-8">
              {Q1_ANSWERS.map((ans, idx) => (
                <React.Fragment key={ans}>
                  {renderBlankBox(q1Revealed[idx], ans, () => {
                    setQ1Revealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
                    setMascot('happy');
                  })}
                  {idx < 3 && <span>,</span>}
                  {idx === 3 && <span className="px-1">and</span>}
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {!q1Revealed.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    setQ1Revealed([true, true, true, true, true]);
                    setMascot('happy');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Eye size={15} className="text-emerald-600" />
                  <span>Reveal All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStage('q2')}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
              >
                <span>Next: Question 2</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ========= STEP 2: Q2 ========= */}
        {stage === 'q2' && (
          <motion.div
            key="p22-q2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 tabular-nums text-balance">
              Write <span className="whitespace-nowrap">5 numbers</span> that are more than{' '}
              <span className="text-indigo-600 whitespace-nowrap">38,125</span>{' '}
              but less than <span className="text-indigo-600 whitespace-nowrap">38,600</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-500 mb-7">
              Tap each <strong className="text-amber-600">?</strong> box to reveal an example!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-semibold text-slate-500 mb-8">
              {Q2_ANSWERS.map((ans, idx) => (
                <React.Fragment key={ans}>
                  {renderBlankBox(q2Revealed[idx], ans, () => {
                    setQ2Revealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
                    setMascot('happy');
                  })}
                  {idx < 3 && <span>,</span>}
                  {idx === 3 && <span className="px-1">and</span>}
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {!q2Revealed.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    setQ2Revealed([true, true, true, true, true]);
                    setMascot('happy');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Eye size={15} className="text-emerald-600" />
                  <span>Reveal All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStage('q3')}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
              >
                <span>Next: Question 3</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ========= STEP 3: Q3 ========= */}
        {stage === 'q3' && (
          <motion.div
            key="p22-q3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-6 tabular-nums text-balance">
              Ravi&apos;s car has been driven for <span className="text-blue-600 whitespace-nowrap">56,987 km</span>.
              Sheetal&apos;s car has been driven <span className="text-emerald-600 whitespace-nowrap">67,543 km</span>.
              Whose car has been driven more?
            </h1>

            {/* Clean Visual Distance Comparison Bars */}
            <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-4 space-y-3 mb-6 text-left">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                  <span>Ravi&apos;s car</span>
                  <span className="text-blue-600">56,987 km</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-[76%] rounded-full bg-blue-500" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                  <span>Sheetal&apos;s car</span>
                  <span className="text-emerald-600">67,543 km</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-[92%] rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>

            <div className="mb-6">
              {renderBlankBox(
                q3Revealed,
                Q3_ANSWER,
                () => {
                  setQ3Revealed(true);
                  setMascot('dance');
                },
                true
              )}
            </div>

            <button
              type="button"
              onClick={() => setStage('sort')}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
            >
              <span>Next: Ascending &amp; Descending (20 Challenges)</span>
              <ArrowRight size={16} />
            </button>
          </motion.div>
        )}

        {/* ========= STEP 4: 20 ASCENDING / DESCENDING INTERACTIVE SORTERS ========= */}
        {isSortStage && (
          <motion.div
            key={`p22-${activeChallenge.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-4xl mx-auto flex flex-col gap-3.5"
          >
            {renderTopStepper()}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 border border-indigo-200 text-indigo-700 mb-1">
                  {activeChallenge.order === 'asc' ? <Bike size={13} /> : <Building2 size={13} />}
                  <span>
                    Challenge {sortIdx + 1} of {SORT_CHALLENGES.length} ·{' '}
                    {activeChallenge.order === 'asc'
                      ? 'Ascending (Increasing) Order'
                      : 'Descending (Decreasing) Order'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {activeChallenge.headingPrefix}{' '}
                  <span className="text-blue-600">
                    {activeChallenge.order === 'asc' ? 'ascending order' : 'descending order'}
                  </span>
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowClue((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    showClue
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <Lightbulb size={13} className="text-amber-500" />
                  <span>Clue</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoSort}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-emerald-700 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>Auto Sort</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updateCurrentSort(() => ({
                      slots: EMPTY_SLOTS,
                      checked: false,
                      won: false,
                    }));
                    setMascot('curious');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {showClue && (
              <div
                data-no-tap="true"
                className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium"
              >
                {activeChallenge.clue}
              </div>
            )}

            {/* 6 PODIUM SLOTS */}
            <div className="rounded-3xl bg-white border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 px-1">
                <span>{activeChallenge.leftEndpoint}</span>
                <span>
                  {activeChallenge.order === 'asc'
                    ? '→ Increasing Order →'
                    : '→ Decreasing Order →'}
                </span>
                <span>{activeChallenge.rightEndpoint}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {activeSlots.map((itemId, idx) => {
                  const item = findItem(itemId);
                  const isCorrectHere = activeChecked && item?.id === activeSortExpected[idx].id;
                  const isWrongHere =
                    activeChecked && item !== null && item.id !== activeSortExpected[idx].id;
                  const isHovered = hoverSlot === idx;

                  return (
                    <div
                      key={idx}
                      data-no-tap="true"
                      ref={(el) => {
                        slotRefs.current[idx] = el;
                      }}
                      onPointerDown={(e) => {
                        if (!item || activeWon) return;
                        e.preventDefault();
                        setActiveDrag({
                          itemId: item.id,
                          sourceSlot: idx,
                          startX: e.clientX,
                          startY: e.clientY,
                          currentX: e.clientX,
                          currentY: e.clientY,
                          hasMoved: false,
                        });
                      }}
                      className={`h-28 rounded-2xl border-2 p-2 flex flex-col items-center justify-center transition-all touch-none ${
                        isCorrectHere
                          ? 'bg-emerald-50 border-emerald-500'
                          : isWrongHere
                          ? 'bg-rose-50 border-rose-400 cursor-grab'
                          : item
                          ? 'bg-blue-50/40 border-blue-300 cursor-grab active:cursor-grabbing'
                          : isHovered
                          ? 'bg-blue-50 border-blue-500 scale-105'
                          : 'bg-slate-50 border-dashed border-slate-300'
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 mb-0.5">#{idx + 1}</span>
                      {item ? (
                        <>
                          <SortCardGraphic
                            motif={activeChallenge.motif}
                            color={item.accentHex}
                            value={item.value}
                            minVal={minVal}
                            maxVal={maxVal}
                          />
                          {item.title && (
                            <span className="text-[10px] font-bold text-slate-500">
                              {item.title}
                            </span>
                          )}
                          <span
                            className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                              isCorrectHere
                                ? 'text-emerald-800'
                                : isWrongHere
                                ? 'text-rose-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {item.label}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-slate-300">Drop here</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AVAILABLE ITEMS TRAY */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <GripHorizontal size={14} />
                  {activeChallenge.entityPlural} ({trayItems.length} left — drag or tap)
                </span>
              </div>

              {trayItems.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {trayItems.map((item) => (
                    <div
                      key={item.id}
                      data-no-tap="true"
                      onPointerDown={(e) => {
                        if (activeWon) return;
                        e.preventDefault();
                        setActiveDrag({
                          itemId: item.id,
                          sourceSlot: null,
                          startX: e.clientX,
                          startY: e.clientY,
                          currentX: e.clientX,
                          currentY: e.clientY,
                          hasMoved: false,
                        });
                      }}
                      className="rounded-2xl border-2 border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/50 py-2.5 px-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-colors"
                    >
                      <SortCardGraphic
                        motif={activeChallenge.motif}
                        color={item.accentHex}
                        value={item.value}
                        minVal={minVal}
                        maxVal={maxVal}
                      />
                      {item.title && (
                        <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                          {item.title}
                        </span>
                      )}
                      <span
                        className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${item.colorClass}`}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                  {activeWon ? (
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 tabular-nums">
                      <CheckCircle2 size={18} className="shrink-0" />
                      <span>
                        Perfect!{' '}
                        {activeSortExpected
                          .map((it) => (it.title ? `${it.title} (${it.label})` : it.label))
                          .join(activeChallenge.order === 'asc' ? ' < ' : ' > ')}
                      </span>
                    </div>
                  ) : activeChecked ? (
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-700">
                      <XCircle size={17} />
                      <span>Red boxes are out of order — tap or drag cards to swap!</span>
                    </div>
                  ) : (
                    <span className="text-sm font-medium text-slate-600">
                      All 6 placed! Click Check Order to verify:
                    </span>
                  )}

                  {!activeWon ? (
                    <button
                      type="button"
                      onClick={handleCheckSort}
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                    >
                      Check Order
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (sortIdx < SORT_CHALLENGES.length - 1) {
                          setSortIdx((i) => i + 1);
                        } else {
                          markCompleted('page-22');
                          setStage('complete');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                    >
                      <span>
                        {sortIdx < SORT_CHALLENGES.length - 1
                          ? `Next: Challenge ${sortIdx + 2}`
                          : 'Finish'}
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ========= SUMMARY ========= */}
        {stage === 'complete' && (
          <motion.div
            key="p22-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-3">
              Awesome! All{' '}
              <span className="text-emerald-600 whitespace-nowrap">
                {totalQuestionsCount} Questions
              </span>{' '}
              Completed!
            </h1>

            <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left space-y-2 text-xs sm:text-sm text-slate-700 mb-6 tabular-nums">
              <div>
                <strong className="text-blue-700">10 Ascending Challenges:</strong> Sorted from
                smallest to largest across <span className="whitespace-nowrap">2-digit (10s)</span>{' '}
                to <span className="whitespace-nowrap">5-digit (10,000s)</span> numbers.
              </div>
              <div>
                <strong className="text-indigo-700">10 Descending Challenges:</strong> Sorted from
                largest to smallest across <span className="whitespace-nowrap">2-digit (10s)</span>{' '}
                to <span className="whitespace-nowrap">5-digit (10,000s)</span> numbers.
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm cursor-pointer shadow-xs"
            >
              <RotateCcw size={15} />
              <span>Practice Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING DRAG GHOST */}
      {activeDrag && activeDrag.hasMoved && isSortStage && (() => {
        const item = findItem(activeDrag.itemId);
        if (!item) return null;
        return (
          <div
            style={{
              left: activeDrag.currentX,
              top: activeDrag.currentY,
              transform: 'translate(-50%, -50%) scale(1.06)',
            }}
            className="fixed z-50 pointer-events-none px-4 py-2.5 rounded-2xl bg-white border-2 border-blue-500 shadow-xl flex flex-col items-center"
          >
            <SortCardGraphic
              motif={activeChallenge.motif}
              color={item.accentHex}
              value={item.value}
              minVal={minVal}
              maxVal={maxVal}
            />
            {item.title && <span className="text-[10px] font-bold text-slate-500">{item.title}</span>}
            <span className={`text-sm font-extrabold tabular-nums ${item.colorClass}`}>
              {item.label}
            </span>
          </div>
        );
      })()}
    </div>
  );
};
