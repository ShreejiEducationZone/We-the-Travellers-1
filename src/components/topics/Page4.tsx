import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { CommaPlacementBox } from '../ui/CommaPlacementBox';

type Page4Stage =
  | 'intro'
  | 'chart-game'
  | 'comma-learn'
  | 'comma-quiz'
  | 'comma-game'
  | 'token-learn'
  | 'token-game'
  | 'word-num-quiz'
  | 'complete';

// Canonical reference dimensions that scale proportionally to fit any screen without scrolling or wrapping
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface PlaceLevel {
  value: number;
  label: string;
  column: string;
  digits: [string, string, string, string, string]; // [TTh, Th, H, T, O]
  equation: string;
  note: string;
}

const PLACE_LEVELS: PlaceLevel[] = [
  {
    value: 1,
    label: '1 One',
    column: 'O',
    digits: ['', '', '', '', '1'],
    equation: '1 One = 1',
    note: 'Start with a single unit cube in the Ones (O) column.',
  },
  {
    value: 10,
    label: '1 Ten',
    column: 'T',
    digits: ['', '', '', '1', '0'],
    equation: '10 Ones = 1 Ten = 10',
    note: 'Multiply by 10: ten unit cubes join into 1 Ten rod.',
  },
  {
    value: 100,
    label: '1 Hundred',
    column: 'H',
    digits: ['', '', '1', '0', '0'],
    equation: '10 Tens = 1 Hundred = 100',
    note: 'Multiply by 10 again: ten rods form a 10 × 10 Hundred flat.',
  },
  {
    value: 1000,
    label: '1 Thousand',
    column: 'Th',
    digits: ['', '1', '0', '0', '0'],
    equation: '10 Hundreds = 1 Thousand = 1,000',
    note: 'Multiply by 10 again: ten flats stack into a 1,000 cube.',
  },
  {
    value: 10000,
    label: 'Ten Thousand',
    column: 'TTh',
    digits: ['1', '0', '0', '0', '0'],
    equation: '10 Thousands = Ten Thousand = 10,000',
    note: 'We add a new column, TTh, which stands for Ten Thousand!',
  },
];

interface ChoiceQuestion {
  promptPrefix: string;
  highlight: string;
  promptSuffix: string;
  options: string[];
  correctAnswer: string;
  successNote: string;
  isNumericOptions?: boolean;
  optionExplanations?: Record<string, string>;
}

const COMMA_COUNT_QUESTIONS: ChoiceQuestion[] = [
  {
    promptPrefix: 'How many commas come in ',
    highlight: '100',
    promptSuffix: '?',
    options: ['1', '2', '0', '3'],
    correctAnswer: '0',
    successNote: '100 has only 3 digits, so it needs 0 commas.',
    isNumericOptions: true,
  },
  {
    promptPrefix: 'How many commas come in ',
    highlight: '1000',
    promptSuffix: '?',
    options: ['0', '1', '2', '3'],
    correctAnswer: '1',
    successNote: '1000 has 4 digits, so it has 1 comma: 1,000.',
    isNumericOptions: true,
  },
];

interface CommaRound {
  raw: string;
  formatted: string;
  words: string;
  correctGapIndex: number;
  placeLabels: string[];
}

const COMMA_ROUNDS: CommaRound[] = [
  {
    raw: '1000',
    formatted: '1,000',
    words: 'One Thousand',
    correctGapIndex: 0, // 1,000
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '10000',
    formatted: '10,000',
    words: 'Ten Thousand',
    correctGapIndex: 1, // 10,000
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '1380',
    formatted: '1,380',
    words: 'One Thousand Three Hundred Eighty',
    correctGapIndex: 0, // 1,380
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '9123',
    formatted: '9,123',
    words: 'Nine Thousand One Hundred Twenty-Three',
    correctGapIndex: 0, // 9,123
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '4500',
    formatted: '4,500',
    words: 'Four Thousand Five Hundred',
    correctGapIndex: 0, // 4,500
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '25000',
    formatted: '25,000',
    words: 'Twenty-Five Thousand',
    correctGapIndex: 1, // 25,000
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '14520',
    formatted: '14,520',
    words: 'Fourteen Thousand Five Hundred Twenty',
    correctGapIndex: 1, // 14,520
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '2050',
    formatted: '2,050',
    words: 'Two Thousand Fifty',
    correctGapIndex: 0, // 2,050
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '3009',
    formatted: '3,009',
    words: 'Three Thousand Nine',
    correctGapIndex: 0, // 3,009
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '5640',
    formatted: '5,640',
    words: 'Five Thousand Six Hundred Forty',
    correctGapIndex: 0, // 5,640
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '6905',
    formatted: '6,905',
    words: 'Six Thousand Nine Hundred Five',
    correctGapIndex: 0, // 6,905
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '7080',
    formatted: '7,080',
    words: 'Seven Thousand Eighty',
    correctGapIndex: 0, // 7,080
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '8412',
    formatted: '8,412',
    words: 'Eight Thousand Four Hundred Twelve',
    correctGapIndex: 0, // 8,412
    placeLabels: ['Th', 'H', 'T', 'O'],
  },
  {
    raw: '10010',
    formatted: '10,010',
    words: 'Ten Thousand Ten',
    correctGapIndex: 1, // 10,010
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '12345',
    formatted: '12,345',
    words: 'Twelve Thousand Three Hundred Forty-Five',
    correctGapIndex: 1, // 12,345
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '30005',
    formatted: '30,005',
    words: 'Thirty Thousand Five',
    correctGapIndex: 1, // 30,005
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '42600',
    formatted: '42,600',
    words: 'Forty-Two Thousand Six Hundred',
    correctGapIndex: 1, // 42,600
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '54090',
    formatted: '54,090',
    words: 'Fifty-Four Thousand Ninety',
    correctGapIndex: 1, // 54,090
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '68125',
    formatted: '68,125',
    words: 'Sixty-Eight Thousand One Hundred Twenty-Five',
    correctGapIndex: 1, // 68,125
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
  {
    raw: '95432',
    formatted: '95,432',
    words: 'Ninety-Five Thousand Four Hundred Thirty-Two',
    correctGapIndex: 1, // 95,432
    placeLabels: ['TTh', 'Th', 'H', 'T', 'O'],
  },
];

const WORD_NUM_QUESTIONS: ChoiceQuestion[] = [
  {
    promptPrefix: 'How do we read ',
    highlight: '4,506',
    promptSuffix: ' in words?',
    options: [
      'Four Thousand Five Hundred Six',
      'Four Thousand Five Hundred Sixty',
      'Forty-Five Thousand Six',
      'Four Hundred Fifty-Six',
    ],
    correctAnswer: 'Four Thousand Five Hundred Six',
    successNote: '4,506 is read as Four Thousand Five Hundred Six.',
    optionExplanations: {
      'Four Thousand Five Hundred Sixty':
        'Wrong! "Four Thousand Five Hundred Sixty" is 4,560 in numbers — that does not match 4,506.',
      'Forty-Five Thousand Six':
        'Wrong! "Forty-Five Thousand Six" is 45,006 in numbers — that does not match 4,506.',
      'Four Hundred Fifty-Six':
        'Wrong! "Four Hundred Fifty-Six" is 456 in numbers — that does not match 4,506.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Seven Thousand Two Hundred Forty',
    promptSuffix: ' in numbers?',
    options: ['7,024', '7,240', '72,400', '7,420'],
    correctAnswer: '7,240',
    successNote: 'Seven Thousand Two Hundred Forty is written as 7,240.',
    isNumericOptions: true,
    optionExplanations: {
      '7,024':
        'Wrong! 7,024 in words is "Seven Thousand Twenty-Four" — that does not match Seven Thousand Two Hundred Forty.',
      '72,400':
        'Wrong! 72,400 in words is "Seventy-Two Thousand Four Hundred" — that does not match Seven Thousand Two Hundred Forty.',
      '7,420':
        'Wrong! 7,420 in words is "Seven Thousand Four Hundred Twenty" — that does not match Seven Thousand Two Hundred Forty.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '10,305',
    promptSuffix: ' in words?',
    options: [
      'Ten Thousand Three Hundred Fifty',
      'One Thousand Three Hundred Five',
      'Ten Thousand Three Hundred Five',
      'Ten Thousand Thirty-Five',
    ],
    correctAnswer: 'Ten Thousand Three Hundred Five',
    successNote: '10,305 is read as Ten Thousand Three Hundred Five.',
    optionExplanations: {
      'Ten Thousand Three Hundred Fifty':
        'Wrong! "Ten Thousand Three Hundred Fifty" is 10,350 in numbers — that does not match 10,305.',
      'One Thousand Three Hundred Five':
        'Wrong! "One Thousand Three Hundred Five" is 1,305 in numbers — that does not match 10,305.',
      'Ten Thousand Thirty-Five':
        'Wrong! "Ten Thousand Thirty-Five" is 10,035 in numbers — that does not match 10,305.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Eight Hundred Nine',
    promptSuffix: ' in numbers?',
    options: ['890', '809', '8,009', '89'],
    correctAnswer: '809',
    successNote: 'Eight Hundred Nine is written as 809.',
    isNumericOptions: true,
    optionExplanations: {
      '890': 'Wrong! 890 in words is "Eight Hundred Ninety" — that does not match Eight Hundred Nine.',
      '8,009': 'Wrong! 8,009 in words is "Eight Thousand Nine" — that does not match Eight Hundred Nine.',
      '89': 'Wrong! 89 in words is "Eighty-Nine" — that does not match Eight Hundred Nine.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '3,070',
    promptSuffix: ' in words?',
    options: [
      'Three Thousand Seven',
      'Three Thousand Seven Hundred',
      'Three Thousand Seventy',
      'Thirty Thousand Seventy',
    ],
    correctAnswer: 'Three Thousand Seventy',
    successNote: '3,070 is read as Three Thousand Seventy.',
    optionExplanations: {
      'Three Thousand Seven':
        'Wrong! "Three Thousand Seven" is 3,007 in numbers — that does not match 3,070.',
      'Three Thousand Seven Hundred':
        'Wrong! "Three Thousand Seven Hundred" is 3,700 in numbers — that does not match 3,070.',
      'Thirty Thousand Seventy':
        'Wrong! "Thirty Thousand Seventy" is 30,070 in numbers — that does not match 3,070.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Six Thousand Four Hundred Two',
    promptSuffix: ' in numbers?',
    options: ['6,420', '6,042', '6,402', '64,002'],
    correctAnswer: '6,402',
    successNote: 'Six Thousand Four Hundred Two is written as 6,402.',
    isNumericOptions: true,
    optionExplanations: {
      '6,420':
        'Wrong! 6,420 in words is "Six Thousand Four Hundred Twenty" — that does not match Six Thousand Four Hundred Two.',
      '6,042':
        'Wrong! 6,042 in words is "Six Thousand Forty-Two" — that does not match Six Thousand Four Hundred Two.',
      '64,002':
        'Wrong! 64,002 in words is "Sixty-Four Thousand Two" — that does not match Six Thousand Four Hundred Two.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '9,815',
    promptSuffix: ' in words?',
    options: [
      'Nine Thousand Eight Hundred Fifty',
      'Nine Thousand Eight Hundred Fifteen',
      'Nine Thousand Eighteen',
      'Ninety-Eight Thousand Fifteen',
    ],
    correctAnswer: 'Nine Thousand Eight Hundred Fifteen',
    successNote: '9,815 is read as Nine Thousand Eight Hundred Fifteen.',
    optionExplanations: {
      'Nine Thousand Eight Hundred Fifty':
        'Wrong! "Nine Thousand Eight Hundred Fifty" is 9,850 in numbers — that does not match 9,815.',
      'Nine Thousand Eighteen':
        'Wrong! "Nine Thousand Eighteen" is 9,018 in numbers — that does not match 9,815.',
      'Ninety-Eight Thousand Fifteen':
        'Wrong! "Ninety-Eight Thousand Fifteen" is 98,015 in numbers — that does not match 9,815.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Twelve Thousand Sixty',
    promptSuffix: ' in numbers?',
    options: ['1,260', '12,600', '12,006', '12,060'],
    correctAnswer: '12,060',
    successNote: 'Twelve Thousand Sixty is written as 12,060.',
    isNumericOptions: true,
    optionExplanations: {
      '1,260':
        'Wrong! 1,260 in words is "One Thousand Two Hundred Sixty" — that does not match Twelve Thousand Sixty.',
      '12,600':
        'Wrong! 12,600 in words is "Twelve Thousand Six Hundred" — that does not match Twelve Thousand Sixty.',
      '12,006':
        'Wrong! 12,006 in words is "Twelve Thousand Six" — that does not match Twelve Thousand Sixty.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '20,040',
    promptSuffix: ' in words?',
    options: [
      'Two Thousand Forty',
      'Twenty Thousand Four Hundred',
      'Twenty Thousand Four',
      'Twenty Thousand Forty',
    ],
    correctAnswer: 'Twenty Thousand Forty',
    successNote: '20,040 is read as Twenty Thousand Forty.',
    optionExplanations: {
      'Two Thousand Forty':
        'Wrong! "Two Thousand Forty" is 2,040 in numbers — that does not match 20,040.',
      'Twenty Thousand Four Hundred':
        'Wrong! "Twenty Thousand Four Hundred" is 20,400 in numbers — that does not match 20,040.',
      'Twenty Thousand Four':
        'Wrong! "Twenty Thousand Four" is 20,004 in numbers — that does not match 20,040.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Thirty-Five Thousand Nine Hundred',
    promptSuffix: ' in numbers?',
    options: ['3,590', '35,090', '35,900', '35,009'],
    correctAnswer: '35,900',
    successNote: 'Thirty-Five Thousand Nine Hundred is written as 35,900.',
    isNumericOptions: true,
    optionExplanations: {
      '3,590':
        'Wrong! 3,590 in words is "Three Thousand Five Hundred Ninety" — that does not match Thirty-Five Thousand Nine Hundred.',
      '35,090':
        'Wrong! 35,090 in words is "Thirty-Five Thousand Ninety" — that does not match Thirty-Five Thousand Nine Hundred.',
      '35,009':
        'Wrong! 35,009 in words is "Thirty-Five Thousand Nine" — that does not match Thirty-Five Thousand Nine Hundred.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '47,208',
    promptSuffix: ' in words?',
    options: [
      'Forty-Seven Thousand Two Hundred Eighty',
      'Forty-Seven Thousand Two Hundred Eight',
      'Four Thousand Seven Hundred Twenty-Eight',
      'Seventy-Four Thousand Two Hundred Eight',
    ],
    correctAnswer: 'Forty-Seven Thousand Two Hundred Eight',
    successNote: '47,208 is read as Forty-Seven Thousand Two Hundred Eight.',
    optionExplanations: {
      'Forty-Seven Thousand Two Hundred Eighty':
        'Wrong! "Forty-Seven Thousand Two Hundred Eighty" is 47,280 in numbers — that does not match 47,208.',
      'Four Thousand Seven Hundred Twenty-Eight':
        'Wrong! "Four Thousand Seven Hundred Twenty-Eight" is 4,728 in numbers — that does not match 47,208.',
      'Seventy-Four Thousand Two Hundred Eight':
        'Wrong! "Seventy-Four Thousand Two Hundred Eight" is 74,208 in numbers — that does not match 47,208.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Fifty Thousand Seven',
    promptSuffix: ' in numbers?',
    options: ['5,007', '50,070', '50,700', '50,007'],
    correctAnswer: '50,007',
    successNote: 'Fifty Thousand Seven is written as 50,007.',
    isNumericOptions: true,
    optionExplanations: {
      '5,007': 'Wrong! 5,007 in words is "Five Thousand Seven" — that does not match Fifty Thousand Seven.',
      '50,070': 'Wrong! 50,070 in words is "Fifty Thousand Seventy" — that does not match Fifty Thousand Seven.',
      '50,700': 'Wrong! 50,700 in words is "Fifty Thousand Seven Hundred" — that does not match Fifty Thousand Seven.',
    },
  },
  {
    promptPrefix: 'How do we read ',
    highlight: '84,092',
    promptSuffix: ' in words?',
    options: [
      'Eighty-Four Thousand Nine Hundred Two',
      'Forty-Eight Thousand Ninety-Two',
      'Eighty-Four Thousand Ninety-Two',
      'Eight Thousand Four Hundred Ninety-Two',
    ],
    correctAnswer: 'Eighty-Four Thousand Ninety-Two',
    successNote: '84,092 is read as Eighty-Four Thousand Ninety-Two.',
    optionExplanations: {
      'Eighty-Four Thousand Nine Hundred Two':
        'Wrong! "Eighty-Four Thousand Nine Hundred Two" is 84,902 in numbers — that does not match 84,092.',
      'Forty-Eight Thousand Ninety-Two':
        'Wrong! "Forty-Eight Thousand Ninety-Two" is 48,092 in numbers — that does not match 84,092.',
      'Eight Thousand Four Hundred Ninety-Two':
        'Wrong! "Eight Thousand Four Hundred Ninety-Two" is 8,492 in numbers — that does not match 84,092.',
    },
  },
];

type PlaceKey = 'tth' | 'th' | 'h' | 't' | 'o';
type PlaceMode = 'h' | 'th' | 'tth';

interface TokenRound {
  target: number;
  placeMode: PlaceMode;
  counts: Record<PlaceKey, number>;
  expandedText: string;
  subtitle: string;
}

const buildTokenRound = (target: number, subtitle: string): TokenRound => {
  const tth = Math.floor(target / 10000);
  const th = Math.floor((target % 10000) / 1000);
  const h = Math.floor((target % 1000) / 100);
  const t = Math.floor((target % 100) / 10);
  const o = target % 10;
  const placeMode: PlaceMode = target >= 10000 ? 'tth' : target >= 1000 ? 'th' : 'h';

  const parts: string[] = [];
  if (placeMode === 'tth') {
    parts.push(`${tth} ${tth === 1 ? 'Ten Thousand' : 'Ten Thousands'}`);
  }
  if (placeMode !== 'h') {
    parts.push(`${th} ${th === 1 ? 'Thousand' : 'Thousands'}`);
  }
  parts.push(`${h} ${h === 1 ? 'Hundred' : 'Hundreds'}`);
  parts.push(`${t} ${t === 1 ? 'Ten' : 'Tens'}`);
  parts.push(`${o} ${o === 1 ? 'One' : 'Ones'}`);

  return {
    target,
    placeMode,
    counts: { tth, th, h, t, o },
    expandedText: parts.join(' + '),
    subtitle,
  };
};

const TOKEN_ROUNDS: TokenRound[] = [
  // Hundreds (7 levels)
  buildTokenRound(245, 'Start with Hundreds (100), Tens (10), and Ones (1)!'),
  buildTokenRound(508, 'Notice the 0 in the Tens place — no 10-tokens needed!'),
  buildTokenRound(720, 'Notice the 0 in the Ones place — no 1-tokens needed!'),
  buildTokenRound(400, 'Build 400 using only 100-tokens!'),
  buildTokenRound(863, 'Use 8 Hundreds, 6 Tens, and 3 Ones.'),
  buildTokenRound(905, 'Watch the 0 in Tens — skip 10-tokens!'),
  buildTokenRound(690, '6 Hundreds and 9 Tens make 690.'),
  // Thousands (9 levels)
  buildTokenRound(1380, 'Notice the 0 in the Ones place — no 1-tokens needed!'),
  buildTokenRound(9123, 'Use the same digits 0–9 in different places to build big numbers.'),
  buildTokenRound(2407, 'Zero in the Tens place — skip the 10-tokens!'),
  buildTokenRound(3050, 'Zeros in Hundreds and Ones — only Th and T tokens needed.'),
  buildTokenRound(4600, '4 Thousands and 6 Hundreds make 4,600!'),
  buildTokenRound(5009, '5 Thousands and 9 Ones — watch both middle zeros!'),
  buildTokenRound(6714, 'Place tokens carefully across Th, H, T, and O.'),
  buildTokenRound(7082, '7 Thousands, 0 Hundreds, 8 Tens, 2 Ones.'),
  buildTokenRound(8901, '8 Thousands, 9 Hundreds, 0 Tens, 1 One.'),
  // Ten Thousands (9 levels)
  buildTokenRound(10245, 'Bonus challenge using the new TTh (10,000) token!'),
  buildTokenRound(12300, '1 Ten Thousand + 2 Thousands + 3 Hundreds!'),
  buildTokenRound(15048, 'Notice the 0 in Hundreds — no 100-tokens needed.'),
  buildTokenRound(20605, 'Zeros in Thousands and Tens — check each place carefully!'),
  buildTokenRound(24130, '2 Ten Thousands + 4 Thousands + 1 Hundred + 3 Tens.'),
  buildTokenRound(35004, 'Watch the two zeros in Hundreds and Tens!'),
  buildTokenRound(40070, 'Only TTh (10,000) and T (10) tokens are needed here!'),
  buildTokenRound(56819, 'All 5 places have tokens — build 56,819!'),
  buildTokenRound(89052, 'Final token challenge: 89,052!'),
];

interface PlaceMeta {
  key: PlaceKey;
  short: string;
  name: string;
  singular: string;
  value: number;
  valueLabel: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  colBg: string;
  colHeaderText: string;
}

const PLACE_META: Record<PlaceKey, PlaceMeta> = {
  tth: {
    key: 'tth',
    short: 'TTh',
    name: 'Ten Thousands',
    singular: 'Ten Thousand',
    value: 10000,
    valueLabel: '10,000',
    chipBg: 'bg-purple-100',
    chipBorder: 'border-purple-300',
    chipText: 'text-purple-900',
    colBg: 'bg-purple-50/40',
    colHeaderText: 'text-purple-700',
  },
  th: {
    key: 'th',
    short: 'Th',
    name: 'Thousands',
    singular: 'Thousand',
    value: 1000,
    valueLabel: '1,000',
    chipBg: 'bg-lime-100',
    chipBorder: 'border-lime-400',
    chipText: 'text-lime-900',
    colBg: 'bg-lime-50/40',
    colHeaderText: 'text-lime-800',
  },
  h: {
    key: 'h',
    short: 'H',
    name: 'Hundreds',
    singular: 'Hundred',
    value: 100,
    valueLabel: '100',
    chipBg: 'bg-orange-100',
    chipBorder: 'border-orange-300',
    chipText: 'text-orange-900',
    colBg: 'bg-orange-50/40',
    colHeaderText: 'text-orange-800',
  },
  t: {
    key: 't',
    short: 'T',
    name: 'Tens',
    singular: 'Ten',
    value: 10,
    valueLabel: '10',
    chipBg: 'bg-sky-100',
    chipBorder: 'border-sky-300',
    chipText: 'text-sky-900',
    colBg: 'bg-sky-50/40',
    colHeaderText: 'text-sky-800',
  },
  o: {
    key: 'o',
    short: 'O',
    name: 'Ones',
    singular: 'One',
    value: 1,
    valueLabel: '1',
    chipBg: 'bg-pink-100',
    chipBorder: 'border-pink-300',
    chipText: 'text-pink-900',
    colBg: 'bg-pink-50/40',
    colHeaderText: 'text-pink-800',
  },
};

const EMPTY_COUNTS: Record<PlaceKey, number> = { tth: 0, th: 0, h: 0, t: 0, o: 0 };

// Clean SVG / geometric visual models for 1, 10, 100, 1,000, and 10,000 matching the NCERT page
const BaseTenModel: React.FC<{ level: number }> = ({ level }) => {
  if (level === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="w-11 h-11 rounded-md bg-amber-300 border-2 border-amber-700/80 shadow-xs"
        />
        <span className="text-sm font-semibold text-gray-700 tabular-nums">1 unit cube</span>
      </div>
    );
  }

  if (level === 1) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <motion.div
          initial={{ scaleX: 0.4, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="flex items-center border-2 border-amber-700/80 rounded-sm overflow-hidden shadow-xs"
        >
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className={`w-6 h-6 bg-amber-300 ${i < 9 ? 'border-r border-amber-700/60' : ''}`}
            />
          ))}
        </motion.div>
        <span className="text-sm font-semibold text-gray-700 tabular-nums">10 Ones = 1 Ten rod</span>
      </div>
    );
  }

  if (level === 2) {
    return (
      <div className="flex flex-col items-center justify-center gap-2">
        <motion.svg
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          viewBox="0 0 120 120"
          className="w-32 h-32"
          aria-label="10 by 10 grid representing 100"
        >
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="3"
            fill="#FDE047"
            stroke="#92400E"
            strokeWidth="2.2"
          />
          {Array.from({ length: 9 }).map((_, idx) => {
            const pos = 4 + (idx + 1) * 11.2;
            return (
              <g key={idx}>
                <line x1={pos} y1="4" x2={pos} y2="116" stroke="#92400E" strokeWidth="1" strokeOpacity="0.65" />
                <line x1="4" y1={pos} x2="116" y2={pos} stroke="#92400E" strokeWidth="1" strokeOpacity="0.65" />
              </g>
            );
          })}
        </motion.svg>
        <span className="text-sm font-semibold text-gray-700 tabular-nums">10 Tens = 1 Hundred flat</span>
      </div>
    );
  }

  if (level === 3) {
    const frontX = 24;
    const frontY = 44;
    const size = 90;
    const dx = 32;
    const dy = -26;
    const steps = 10;

    return (
      <div className="flex flex-col items-center justify-center gap-1.5">
        <motion.svg
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          viewBox="0 0 170 150"
          className="w-40 h-36"
          aria-label="10 by 10 by 10 cube representing 1,000"
        >
          <polygon
            points={`${frontX},${frontY} ${frontX + size},${frontY} ${frontX + size + dx},${frontY + dy} ${frontX + dx},${frontY + dy}`}
            fill="#FEF08A"
            stroke="#92400E"
            strokeWidth="1.8"
          />
          <polygon
            points={`${frontX + size},${frontY} ${frontX + size + dx},${frontY + dy} ${frontX + size + dx},${frontY + size + dy} ${frontX + size},${frontY + size}`}
            fill="#F59E0B"
            stroke="#92400E"
            strokeWidth="1.8"
          />
          <rect
            x={frontX}
            y={frontY}
            width={size}
            height={size}
            fill="#FCD34D"
            stroke="#92400E"
            strokeWidth="1.8"
          />
          {Array.from({ length: steps - 1 }).map((_, idx) => {
            const t = (idx + 1) / steps;
            const xFront = frontX + size * t;
            const yFront = frontY + size * t;
            return (
              <g key={idx} stroke="#92400E" strokeWidth="0.75" strokeOpacity="0.6">
                <line x1={xFront} y1={frontY} x2={xFront} y2={frontY + size} />
                <line x1={frontX} y1={yFront} x2={frontX + size} y2={yFront} />
                <line x1={xFront} y1={frontY} x2={xFront + dx} y2={frontY + dy} />
                <line
                  x1={frontX + dx * t}
                  y1={frontY + dy * t}
                  x2={frontX + size + dx * t}
                  y2={frontY + dy * t}
                />
                <line
                  x1={frontX + size + dx * t}
                  y1={frontY + dy * t}
                  x2={frontX + size + dx * t}
                  y2={frontY + size + dy * t}
                />
                <line x1={frontX + size} y1={yFront} x2={frontX + size + dx} y2={yFront + dy} />
              </g>
            );
          })}
        </motion.svg>
        <span className="text-sm font-semibold text-gray-700 tabular-nums">10 Hundreds = 1 Thousand cube</span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center gap-2.5 w-full px-2"
    >
      <div className="grid grid-cols-5 gap-1.5 w-full">
        {Array.from({ length: 10 }).map((_, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.03, duration: 0.2 }}
            className="py-1 rounded-lg bg-lime-100 border border-lime-400 text-lime-900 text-[11px] font-bold tabular-nums text-center"
          >
            1,000
          </motion.div>
        ))}
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-medium text-gray-500">10 tokens bundle into</span>
        <ArrowRight size={15} className="text-indigo-500" />
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.28, duration: 0.25 }}
          className="px-3.5 py-1.5 rounded-xl bg-purple-100 border-2 border-purple-400 text-purple-900 text-base font-bold tabular-nums"
        >
          10,000
        </motion.div>
      </div>
    </motion.div>
  );
};

export const Page4: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page4Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  // Step 1 Game: ×10 Place Value Chart state
  const [unlockedLevel, setUnlockedLevel] = useState<number>(0);
  const [selectedLevel, setSelectedLevel] = useState<number>(0);

  // Step 2A Quiz: Comma Count Quiz state
  const [commaQuizIdx, setCommaQuizIdx] = useState<number>(0);
  const [commaQuizSolved, setCommaQuizSolved] = useState<boolean>(false);
  const [commaQuizWrongOpt, setCommaQuizWrongOpt] = useState<string | null>(null);

  // Step 2B Game: Comma Placement state
  const [commaRoundIdx, setCommaRoundIdx] = useState<number>(0);
  const [commaSolved, setCommaSolved] = useState<boolean>(false);
  const [wrongGapIdx, setWrongGapIdx] = useState<number | null>(null);
  const [commaHint, setCommaHint] = useState<string>('');

  // Step 3 Game: Token Number Builder state
  const [tokenRoundIdx, setTokenRoundIdx] = useState<number>(0);
  const [tokenCounts, setTokenCounts] = useState<Record<PlaceKey, number>>({ ...EMPTY_COUNTS });
  const [showHint, setShowHint] = useState<boolean>(false);
  const [tokenStatus, setTokenStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [tokenFeedback, setTokenFeedback] = useState<string>('');

  // Step 4 Quiz: Number <-> Words Practice state
  const [wordQuizIdx, setWordQuizIdx] = useState<number>(0);
  const [wordQuizSolved, setWordQuizSolved] = useState<boolean>(false);
  const [wordQuizWrongOpt, setWordQuizWrongOpt] = useState<string | null>(null);
  const [wordQuizShakeOpt, setWordQuizShakeOpt] = useState<string | null>(null);

  const wrongGapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongGapTimerRef.current) window.clearTimeout(wrongGapTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 500 ? 12 : 28;
      const padY = rect.height < 420 ? 12 : 24;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      const nextScale = Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15);
      setBoardScale(nextScale);
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [stage]);

  // Support Teacher Mode "Reveal Answers" toggle
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'chart-game') {
      setUnlockedLevel(4);
      setSelectedLevel(4);
    } else if (stage === 'comma-quiz') {
      setCommaQuizSolved(true);
      setCommaQuizWrongOpt(null);
    } else if (stage === 'comma-game') {
      setCommaSolved(true);
      setWrongGapIdx(null);
      setCommaHint('');
    } else if (stage === 'token-game') {
      const round = TOKEN_ROUNDS[tokenRoundIdx];
      setTokenCounts({ ...round.counts });
      setShowHint(true);
      setTokenStatus('correct');
      setTokenFeedback(`${formatNumber(round.target)} = ${round.expandedText}.`);
    } else if (stage === 'word-num-quiz') {
      setWordQuizSolved(true);
      setWordQuizWrongOpt(null);
    }
  }, [revealAnswers, stage, tokenRoundIdx]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-4');
    }
  }, [stage, markCompleted]);

  // --- Tap-to-advance on presentation screens or outside interactive game boxes ---
  const isTapAdvanceStage = stage !== 'complete';

  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('chart-game');
    } else if (stage === 'chart-game') {
      if (unlockedLevel < 4) {
        const next = unlockedLevel + 1;
        setUnlockedLevel(next);
        setSelectedLevel(next);
      } else {
        setStage('comma-learn');
      }
    } else if (stage === 'comma-learn') {
      setStage('comma-quiz');
    } else if (stage === 'comma-quiz') {
      handleNextCommaQuiz();
    } else if (stage === 'comma-game') {
      handleNextCommaRound();
    } else if (stage === 'token-learn') {
      setStage('token-game');
    } else if (stage === 'token-game') {
      handleNextTokenRound();
    } else if (stage === 'word-num-quiz') {
      handleNextWordQuiz();
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      setStage('word-num-quiz');
    } else if (stage === 'word-num-quiz') {
      if (wordQuizIdx > 0) {
        setWordQuizIdx((prev) => prev - 1);
        setWordQuizSolved(false);
        setWordQuizWrongOpt(null);
        setWordQuizShakeOpt(null);
      } else {
        setStage('token-game');
      }
    } else if (stage === 'token-game') {
      if (tokenRoundIdx > 0) {
        setTokenRoundIdx((prev) => prev - 1);
        setTokenCounts({ ...EMPTY_COUNTS });
        setShowHint(false);
        setTokenStatus('idle');
        setTokenFeedback('');
      } else {
        setStage('token-learn');
      }
    } else if (stage === 'token-learn') {
      setStage('comma-game');
    } else if (stage === 'comma-game') {
      if (commaRoundIdx > 0) {
        setCommaRoundIdx((prev) => prev - 1);
        setCommaSolved(false);
        setWrongGapIdx(null);
        setCommaHint('');
      } else {
        setStage('comma-quiz');
      }
    } else if (stage === 'comma-quiz') {
      if (commaQuizIdx > 0) {
        setCommaQuizIdx((prev) => prev - 1);
        setCommaQuizSolved(false);
        setCommaQuizWrongOpt(null);
      } else {
        setStage('comma-learn');
      }
    } else if (stage === 'comma-learn') {
      setStage('chart-game');
    } else if (stage === 'chart-game') {
      if (unlockedLevel > 0) {
        const prev = unlockedLevel - 1;
        setUnlockedLevel(prev);
        setSelectedLevel(prev);
      } else {
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  // --- Step 2A: Comma Count Quiz Handlers ---
  const currentCommaQuestion = COMMA_COUNT_QUESTIONS[commaQuizIdx];

  const handleCommaQuizPick = (option: string) => {
    if (commaQuizSolved) return;
    if (option === currentCommaQuestion.correctAnswer) {
      setCommaQuizSolved(true);
      setCommaQuizWrongOpt(null);
    } else {
      setCommaQuizWrongOpt(option);
      if (wrongGapTimerRef.current) window.clearTimeout(wrongGapTimerRef.current);
      wrongGapTimerRef.current = window.setTimeout(() => {
        setCommaQuizWrongOpt(null);
      }, 650);
    }
  };

  const handleNextCommaQuiz = () => {
    if (commaQuizIdx < COMMA_COUNT_QUESTIONS.length - 1) {
      setCommaQuizIdx((prev) => prev + 1);
      setCommaQuizSolved(false);
      setCommaQuizWrongOpt(null);
    } else {
      setStage('comma-game');
    }
  };

  // --- Step 2 Handlers ---
  const currentCommaRound = COMMA_ROUNDS[commaRoundIdx];

  const handleGapClick = (gapIdx: number) => {
    if (commaSolved) return;
    if (gapIdx === currentCommaRound.correctGapIndex) {
      setCommaSolved(true);
      setWrongGapIdx(null);
      setCommaHint('');
    } else {
      setWrongGapIdx(gapIdx);
      setCommaHint('Wrong! Try again — count 3 digits from the right.');
      if (wrongGapTimerRef.current) window.clearTimeout(wrongGapTimerRef.current);
      wrongGapTimerRef.current = window.setTimeout(() => {
        setWrongGapIdx(null);
      }, 650);
    }
  };

  const handleNextCommaRound = () => {
    if (commaRoundIdx < COMMA_ROUNDS.length - 1) {
      setCommaRoundIdx((prev) => prev + 1);
      setCommaSolved(false);
      setWrongGapIdx(null);
      setCommaHint('');
    } else {
      setStage('token-learn');
    }
  };

  // --- Step 3 Handlers ---
  const currentTokenRound = TOKEN_ROUNDS[tokenRoundIdx];
  const activePlaces: PlaceKey[] =
    currentTokenRound.placeMode === 'tth'
      ? ['tth', 'th', 'h', 't', 'o']
      : currentTokenRound.placeMode === 'th'
      ? ['th', 'h', 't', 'o']
      : ['h', 't', 'o'];

  const builtTotal =
    tokenCounts.tth * 10000 +
    tokenCounts.th * 1000 +
    tokenCounts.h * 100 +
    tokenCounts.t * 10 +
    tokenCounts.o;

  const handleAdjustToken = (key: PlaceKey, delta: number) => {
    if (tokenStatus === 'correct') return;
    setTokenCounts((prev) => {
      const nextVal = Math.max(0, Math.min(9, prev[key] + delta));
      return { ...prev, [key]: nextVal };
    });
    if (tokenStatus === 'wrong') {
      setTokenStatus('idle');
      setTokenFeedback('');
    }
  };

  const handleClearTokens = () => {
    setTokenCounts({ ...EMPTY_COUNTS });
    setTokenStatus('idle');
    setTokenFeedback('');
  };

  const handleCheckTokens = () => {
    const target = currentTokenRound.counts;
    const isExactMatch = activePlaces.every((k) => tokenCounts[k] === target[k]);

    if (isExactMatch) {
      setTokenStatus('correct');
      setShowHint(true);
      setTokenFeedback(`${formatNumber(currentTokenRound.target)} = ${currentTokenRound.expandedText}.`);
      return;
    }

    const mismatchKey = activePlaces.find((k) => tokenCounts[k] !== target[k]);
    if (mismatchKey) {
      const meta = PLACE_META[mismatchKey];
      const have = tokenCounts[mismatchKey];
      const need = target[mismatchKey];
      setTokenStatus('wrong');
      if (need === 0) {
        setTokenFeedback(
          `Look at the ${meta.name} (${meta.short}) digit — it is 0, so remove your ${meta.valueLabel} tokens.`
        );
      } else if (have < need) {
        setTokenFeedback(
          `Add more ${meta.valueLabel} tokens! You have ${have} in ${meta.name}, try ${need}.`
        );
      } else {
        setTokenFeedback(
          `Too many ${meta.valueLabel} tokens! You have ${have} in ${meta.name}, try ${need}.`
        );
      }
    }
  };

  const handleNextTokenRound = () => {
    if (tokenRoundIdx < TOKEN_ROUNDS.length - 1) {
      setTokenRoundIdx((prev) => prev + 1);
      setTokenCounts({ ...EMPTY_COUNTS });
      setShowHint(false);
      setTokenStatus('idle');
      setTokenFeedback('');
    } else {
      setStage('word-num-quiz');
    }
  };

  // --- Step 4: Number <-> Words Quiz Handlers ---
  const currentWordQuestion = WORD_NUM_QUESTIONS[wordQuizIdx];

  const handleWordQuizPick = (option: string) => {
    if (wordQuizSolved) return;
    if (option === currentWordQuestion.correctAnswer) {
      setWordQuizSolved(true);
      setWordQuizWrongOpt(null);
      setWordQuizShakeOpt(null);
    } else {
      setWordQuizWrongOpt(option);
      setWordQuizShakeOpt(option);
      if (wrongGapTimerRef.current) window.clearTimeout(wrongGapTimerRef.current);
      wrongGapTimerRef.current = window.setTimeout(() => {
        setWordQuizShakeOpt(null);
      }, 550);
    }
  };

  const handleNextWordQuiz = () => {
    if (wordQuizIdx < WORD_NUM_QUESTIONS.length - 1) {
      setWordQuizIdx((prev) => prev + 1);
      setWordQuizSolved(false);
      setWordQuizWrongOpt(null);
      setWordQuizShakeOpt(null);
    } else {
      setStage('complete');
    }
  };

  const handleReplayAll = () => {
    setUnlockedLevel(0);
    setSelectedLevel(0);
    setCommaQuizIdx(0);
    setCommaQuizSolved(false);
    setCommaQuizWrongOpt(null);
    setCommaRoundIdx(0);
    setCommaSolved(false);
    setWrongGapIdx(null);
    setCommaHint('');
    setTokenRoundIdx(0);
    setTokenCounts({ ...EMPTY_COUNTS });
    setShowHint(false);
    setTokenStatus('idle');
    setTokenFeedback('');
    setWordQuizIdx(0);
    setWordQuizSolved(false);
    setWordQuizWrongOpt(null);
    setStage('intro');
  };

  const activePlaceLevel = PLACE_LEVELS[selectedLevel];
  const isChartComplete = unlockedLevel === 4;

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden ${
        isTapAdvanceStage ? 'cursor-pointer px-6' : 'px-4'
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STEP 1A: LEARN — INTRODUCING THE PLACE VALUE CHART & ×10 RULE */}
        {stage === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              Step 1 of 3 · Place Value Chart
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-4 text-balance">
              Every digit has a home — meet{' '}
              <span className="text-purple-700">TTh</span>!
            </h1>
            <p className="text-sm sm:text-lg text-gray-600 max-w-2xl mb-7 leading-relaxed">
              In a place value chart, each column moving left becomes{' '}
              <strong className="text-gray-900">10 times bigger (×10)</strong>. After Thousands (<strong className="text-gray-900">Th</strong>), we add a new column <strong className="text-purple-700">TTh</strong> for <strong className="text-gray-900 whitespace-nowrap">Ten Thousand</strong>.
            </p>

            {/* Simple Visual Preview of the 5 Columns */}
            <div className="w-full max-w-xl bg-white border border-gray-200 rounded-2xl p-4 sm:p-5">
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { short: 'TTh', label: 'Ten Thousand', highlight: true },
                  { short: 'Th', label: 'Thousand', highlight: false },
                  { short: 'H', label: 'Hundred', highlight: false },
                  { short: 'T', label: 'Ten', highlight: false },
                  { short: 'O', label: 'One', highlight: false },
                ].map((col) => (
                  <div
                    key={col.short}
                    className={`py-2.5 px-1 rounded-xl border ${
                      col.highlight
                        ? 'bg-purple-50 border-purple-300 text-purple-900'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  >
                    <div className="text-base sm:text-lg font-bold">{col.short}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5 leading-tight">{col.label}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs sm:text-sm text-gray-600 mt-3">
                <span className="whitespace-nowrap">10 Ones = 1 Ten</span> · <span className="whitespace-nowrap">10 Tens = 1 Hundred</span> · <span className="whitespace-nowrap">10 Hundreds = 1 Thousand</span> · <span className="whitespace-nowrap">10 Thousands = <strong className="text-purple-700">10,000</strong></span>
              </p>
            </div>
          </motion.div>
        )}

        {/* STEP 1B: PLAY — INTERACTIVE ×10 PLACE VALUE CHART */}
        {stage === 'chart-game' && (
          <motion.div
            key="chart-game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative overflow-hidden shrink-0"
            style={{
              width: BOARD_WIDTH * boardScale,
              height: BOARD_HEIGHT * boardScale,
            }}
          >
            <div
              style={{
                width: BOARD_WIDTH,
                height: BOARD_HEIGHT,
                transform: `scale(${boardScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 flex flex-col px-6 py-4"
            >
              {/* Top Prompt */}
              <div className="mb-3 shrink-0">
                <p className="text-sm font-medium text-indigo-600 mb-0.5">
                  Step 1 of 3 · Notice the ×10 Pattern
                </p>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                  Tap anywhere to <span className="text-blue-600">multiply by 10</span> and unlock up to{' '}
                  <span className="text-purple-700">TTh</span>
                </h1>
              </div>

              {/* Two-Zone Stage */}
              <div className="flex-1 flex flex-row gap-5 min-h-0">
                {/* Left Zone: NCERT Place Value Chart with Curved ×10 Arrows */}
                <div className="flex-1 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
                  <div>
                    {/* Curved ×10 Arrows aligned exactly over the 5 columns */}
                    <svg
                      viewBox="0 0 600 46"
                      className="w-full h-[44px] overflow-visible"
                      aria-hidden="true"
                    >
                      {[
                        { fromX: 540, toX: 420, requiredLevel: 1 },
                        { fromX: 420, toX: 300, requiredLevel: 2 },
                        { fromX: 300, toX: 180, requiredLevel: 3 },
                        { fromX: 180, toX: 60, requiredLevel: 4 },
                      ].map((arc, idx) => {
                        const isLit = unlockedLevel >= arc.requiredLevel;
                        const isLatest = selectedLevel === arc.requiredLevel;
                        const midX = (arc.fromX + arc.toX) / 2;
                        const strokeColor = isLatest
                          ? '#2563EB'
                          : isLit
                          ? '#D97706'
                          : '#D1D5DB';

                        return (
                          <g key={idx}>
                            <text
                              x={midX}
                              y={13}
                              textAnchor="middle"
                              fontSize="13"
                              fontWeight={isLit ? '700' : '500'}
                              fill={isLatest ? '#1D4ED8' : isLit ? '#B45309' : '#9CA3AF'}
                            >
                              ×10
                            </text>
                            <path
                              d={`M ${arc.fromX - 6} 40 C ${arc.fromX - 24} 16, ${arc.toX + 24} 16, ${arc.toX + 8} 38`}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={isLatest ? '2.6' : '2'}
                              strokeDasharray={isLit ? undefined : '4 4'}
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${arc.toX + 4} 31 L ${arc.toX + 7} 40 L ${arc.toX + 16} 36`}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={isLatest ? '2.6' : '2'}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {/* 5-Column Place Value Table */}
                    <div className="border border-gray-300 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-5 bg-gray-50 border-b border-gray-300">
                        {[
                          { short: 'TTh', sub: 'Ten Thousand' },
                          { short: 'Th', sub: 'Thousand' },
                          { short: 'H', sub: 'Hundred' },
                          { short: 'T', sub: 'Ten' },
                          { short: 'O', sub: 'One' },
                        ].map((col, idx) => {
                          const isTThNew = idx === 0 && unlockedLevel === 4;
                          const isCurrentCol = activePlaceLevel.column === col.short;
                          return (
                            <div
                              key={col.short}
                              className={`py-2 px-2 text-center transition-colors ${
                                idx < 4 ? 'border-r border-gray-300' : ''
                              } ${
                                isTThNew
                                  ? 'bg-purple-50 text-purple-900'
                                  : isCurrentCol
                                  ? 'bg-blue-50 text-blue-900'
                                  : 'text-gray-900'
                              }`}
                            >
                              <div className="text-base font-bold leading-tight">{col.short}</div>
                              <div className="text-[11px] font-medium text-gray-500 leading-tight">
                                {col.sub}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {PLACE_LEVELS.map((row, rowIdx) => {
                        const isUnlocked = rowIdx <= unlockedLevel;
                        const isSelected = rowIdx === selectedLevel;
                        const canPreviewRow = isUnlocked && rowIdx < unlockedLevel;

                        return (
                          <div
                            key={row.value}
                            role={canPreviewRow ? 'button' : undefined}
                            tabIndex={canPreviewRow ? 0 : undefined}
                            onClick={(e) => {
                              if (canPreviewRow) {
                                e.stopPropagation();
                                setSelectedLevel(rowIdx);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (canPreviewRow && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                e.stopPropagation();
                                setSelectedLevel(rowIdx);
                              }
                            }}
                            className={`w-full grid grid-cols-5 text-center transition-colors ${
                              rowIdx < 4 ? 'border-b border-gray-200' : ''
                            } ${
                              isSelected
                                ? rowIdx === 4
                                  ? 'bg-purple-50/70'
                                  : 'bg-blue-50/70'
                                : canPreviewRow
                                ? 'bg-white hover:bg-gray-50 cursor-pointer'
                                : isUnlocked
                                ? 'bg-white'
                                : 'bg-gray-50/40'
                            }`}
                          >
                            {row.digits.map((digit, colIdx) => (
                              <div
                                key={colIdx}
                                className={`h-[52px] flex items-center justify-center text-2xl font-bold tabular-nums ${
                                  colIdx < 4 ? 'border-r border-gray-200' : ''
                                } ${
                                  !isUnlocked
                                    ? 'text-transparent'
                                    : digit === '1'
                                    ? rowIdx === 4
                                      ? 'text-purple-700'
                                      : 'text-blue-700'
                                    : 'text-gray-800'
                                }`}
                              >
                                {isUnlocked ? (
                                  <motion.span
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.22 }}
                                  >
                                    {digit}
                                  </motion.span>
                                ) : (
                                  '·'
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Key Takeaway Strip */}
                  <div className="pt-2 flex items-center justify-between gap-3 text-xs text-gray-600">
                    <span>
                      {isChartComplete ? (
                        <>
                          <strong className="text-purple-800">TTh</strong> stands for{' '}
                          <strong className="text-gray-900">Ten Thousand</strong>. Moving 1 column left always multiplies by{' '}
                          <strong className="text-gray-900">10</strong>.
                        </>
                      ) : (
                        'Each tap reveals the next ×10 column in the chart.'
                      )}
                    </span>
                    <span className="font-semibold text-gray-500 tabular-nums shrink-0">
                      {unlockedLevel + 1} / 5 unlocked
                    </span>
                  </div>
                </div>

                {/* Right Zone: Visual Base-10 Block Explorer */}
                <div className="w-[330px] shrink-0 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-hidden">
                  <div className="flex items-baseline justify-between shrink-0">
                    <h2 className="text-base font-semibold text-gray-900">
                      {activePlaceLevel.label}
                    </h2>
                    <span className="text-sm font-bold text-blue-600 tabular-nums">
                      {formatNumber(activePlaceLevel.value)}
                    </span>
                  </div>

                  <div className="flex-1 min-h-[240px] rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden p-3">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedLevel}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full flex items-center justify-center"
                      >
                        <BaseTenModel level={selectedLevel} />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border text-center shrink-0 ${
                      selectedLevel === 4
                        ? 'bg-purple-50 border-purple-200'
                        : 'bg-blue-50/70 border-blue-200'
                    }`}
                  >
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        selectedLevel === 4 ? 'text-purple-900' : 'text-blue-900'
                      }`}
                    >
                      {activePlaceLevel.equation}
                    </p>
                    <p className="text-xs text-gray-600 mt-1 leading-snug">
                      {activePlaceLevel.note}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 2A: LEARN — BASIC KNOWLEDGE FOR THE COMMA RULE */}
        {stage === 'comma-learn' && (
          <motion.div
            key="comma-learn"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              Step 2 of 3 · Easy Reading Trick
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-4 text-balance">
              We use a <span className="text-blue-600">comma</span> to read large numbers easily
            </h1>
            <p className="text-sm sm:text-lg text-gray-600 max-w-xl mb-7 leading-relaxed">
              Count <strong className="text-gray-900">3 digits from the right</strong> (Ones, Tens, Hundreds) and put a comma right before the Thousands!
            </p>

            {/* Visual Before & After Example */}
            <div className="bg-white border border-gray-200 rounded-2xl px-6 sm:px-10 py-6 flex flex-col sm:flex-row items-center gap-5 sm:gap-8">
              <div className="text-center">
                <div className="text-xs font-medium text-gray-500 mb-1">Without comma</div>
                <div className="text-3xl sm:text-4xl font-bold text-gray-400 tabular-nums tracking-wider">
                  10000
                </div>
              </div>

              <ArrowRight size={24} className="text-blue-500 shrink-0 rotate-90 sm:rotate-0" />

              <div className="text-center">
                <div className="text-xs font-medium text-emerald-700 mb-1">With comma (3 digits from right)</div>
                <div className="text-3xl sm:text-4xl font-bold text-gray-900 tabular-nums tracking-wider">
                  <span className="text-blue-600">10</span>
                  <span className="text-rose-600 mx-0.5">,</span>
                  <span>000</span>
                </div>
                <div className="text-xs font-medium text-gray-500 mt-1 whitespace-nowrap">
                  Ten Thousand
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 2B: QUIZ — HOW MANY COMMAS COME IN 100 / 1000? */}
        {stage === 'comma-quiz' && (
          <motion.div
            key={`comma-quiz-${commaQuizIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              {currentCommaQuestion.promptPrefix}
              <span className="text-blue-600 tabular-nums whitespace-nowrap">{currentCommaQuestion.highlight}</span>
              {currentCommaQuestion.promptSuffix}
            </h1>
            <p className="text-sm sm:text-lg text-gray-600 mb-8">
              Choose the right answer.
            </p>

            <div
              onClick={(e) => {
                if (!commaQuizSolved) e.stopPropagation();
              }}
              className={`grid grid-cols-4 gap-3 sm:gap-4 mb-6 ${
                commaQuizSolved ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {currentCommaQuestion.options.map((opt) => {
                const isCorrect = opt === currentCommaQuestion.correctAnswer;
                const isWrong = commaQuizWrongOpt === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={commaQuizSolved}
                    onClick={(e) => {
                      if (!commaQuizSolved) {
                        e.stopPropagation();
                        handleCommaQuizPick(opt);
                      }
                    }}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 text-2xl sm:text-3xl font-bold tabular-nums transition-colors ${
                      commaQuizSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-600 cursor-pointer'
                        : commaQuizSolved
                        ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-gray-200 hover:border-blue-400 text-gray-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[60px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                {commaQuizWrongOpt && !commaQuizSolved && (
                  <motion.div
                    key="comma-quiz-wrong"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
                  >
                    <XCircle size={17} className="shrink-0" />
                    <span>Wrong answer, try again!</span>
                  </motion.div>
                )}

                {commaQuizSolved && (
                  <motion.div
                    key="comma-quiz-solved"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm sm:text-base font-medium"
                  >
                    <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                    <span>Great! {currentCommaQuestion.successNote}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* STEP 2C: PLAY — INTERACTIVE COMMA PLACEMENT GAME */}
        {stage === 'comma-game' && (
          <motion.div
            key={`comma-game-${commaRoundIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <CommaPlacementBox
              roundKey={`p4-${commaRoundIdx}`}
              raw={currentCommaRound.raw}
              formatted={currentCommaRound.formatted}
              words={currentCommaRound.words}
              correctGapIndex={currentCommaRound.correctGapIndex}
              solved={commaSolved}
              wrongGapIdx={wrongGapIdx}
              hint={commaHint}
              onGapClick={handleGapClick}
              progressLabel={`Question ${commaRoundIdx + 1} of ${COMMA_ROUNDS.length}`}
            />
          </motion.div>
        )}

        {/* STEP 3A: LEARN — BASIC KNOWLEDGE FOR INDIAN PLACE VALUE & TOKENS */}
        {stage === 'token-learn' && (
          <motion.div
            key="token-learn"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              Step 3 of 3 · Indian Place Value System
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-4 text-balance">
              We use digits <span className="text-blue-600 tabular-nums">0–9</span> in different places to build any number
            </h1>
            <p className="text-sm sm:text-lg text-gray-600 max-w-2xl mb-6 leading-relaxed">
              Each place has its own token value. Look at how we break a number like{' '}
              <strong className="text-gray-900 tabular-nums">1,230</strong> into tokens:
            </p>

            {/* Clear Worked Mini-Example Card */}
            <div className="w-full max-w-2xl bg-white border border-gray-200 rounded-2xl p-5">
              <div className="text-base sm:text-lg font-bold text-gray-900 tabular-nums mb-4">
                1,230 = <span className="whitespace-nowrap">1 Thousand</span> + <span className="whitespace-nowrap">2 Hundreds</span> + <span className="whitespace-nowrap">3 Tens</span> + <span className="whitespace-nowrap">0 Ones</span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {/* 1 Thousand */}
                <div className="p-3 rounded-xl bg-lime-50/60 border border-lime-200 flex flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-lime-800">1 Thousand</span>
                  <span className="px-2.5 py-1 rounded-lg bg-lime-100 border border-lime-400 text-lime-900 text-xs font-bold tabular-nums">
                    1,000
                  </span>
                </div>

                {/* 2 Hundreds */}
                <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200 flex flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-orange-800">2 Hundreds</span>
                  <div className="flex flex-wrap justify-center gap-1">
                    <span className="px-2 py-1 rounded-lg bg-orange-100 border border-orange-300 text-orange-900 text-xs font-bold tabular-nums">
                      100
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-orange-100 border border-orange-300 text-orange-900 text-xs font-bold tabular-nums">
                      100
                    </span>
                  </div>
                </div>

                {/* 3 Tens */}
                <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200 flex flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-sky-800">3 Tens</span>
                  <div className="flex flex-wrap justify-center gap-1">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className="px-2 py-1 rounded-lg bg-sky-100 border border-sky-300 text-sky-900 text-xs font-bold tabular-nums"
                      >
                        10
                      </span>
                    ))}
                  </div>
                </div>

                {/* 0 Ones */}
                <div className="p-3 rounded-xl bg-pink-50/60 border border-pink-200 flex flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-pink-800">0 Ones</span>
                  <span className="text-xs text-gray-500 font-medium py-1">No 1-tokens</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 3B: PLAY — INDIAN PLACE VALUE TOKEN BUILDER GAME */}
        {stage === 'token-game' && (
          <motion.div
            key="token-game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative overflow-hidden shrink-0"
            style={{
              width: BOARD_WIDTH * boardScale,
              height: BOARD_HEIGHT * boardScale,
            }}
          >
            <div
              style={{
                width: BOARD_WIDTH,
                height: BOARD_HEIGHT,
                transform: `scale(${boardScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 flex flex-col px-6 py-4"
            >
              {/* Top Prompt */}
              <div className="mb-3 shrink-0">
                <p className="text-sm font-medium text-indigo-600 mb-0.5">
                  Step 3 of 3 · Token Builder Game · Challenge {tokenRoundIdx + 1} of {TOKEN_ROUNDS.length}
                </p>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">
                  Build <span className="text-blue-600 tabular-nums whitespace-nowrap">{formatNumber(currentTokenRound.target)}</span> using place-value tokens
                </h1>
              </div>

              {/* Two-Zone Token Builder */}
              <div className="flex-1 flex flex-row gap-5 min-h-0">
                {/* Left Zone: Place Value Token Mat + Live Digits Strip */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-hidden cursor-default"
                >
                  <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-gray-100 shrink-0">
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs font-medium text-gray-500">Target Number</span>
                      <span className="text-3xl font-bold text-gray-900 tabular-nums tracking-tight">
                        {formatNumber(currentTokenRound.target)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHint((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-xs font-medium text-gray-700 transition-colors cursor-pointer"
                    >
                      {showHint ? <EyeOff size={14} /> : <Eye size={14} />}
                      <span>{showHint ? 'Hide Clue' : 'Show Clue'}</span>
                    </button>
                  </div>

                  {showHint && (
                    <div className="px-3 py-2 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs font-medium text-indigo-900 shrink-0">
                      {currentTokenRound.expandedText}
                    </div>
                  )}

                  {/* Color-Coded Place Value Columns */}
                  <div
                    className={`flex-1 grid gap-2.5 min-h-0 ${
                      currentTokenRound.placeMode === 'tth'
                        ? 'grid-cols-5'
                        : currentTokenRound.placeMode === 'th'
                        ? 'grid-cols-4'
                        : 'grid-cols-3'
                    }`}
                  >
                    {activePlaces.map((placeKey) => {
                      const meta = PLACE_META[placeKey];
                      const count = tokenCounts[placeKey];

                      return (
                        <div
                          key={placeKey}
                          className={`rounded-xl border border-gray-200 ${meta.colBg} p-2 flex flex-col overflow-hidden`}
                        >
                          <div className="flex items-center justify-between mb-2 shrink-0">
                            <span className={`text-xs font-bold ${meta.colHeaderText}`}>
                              {meta.short}
                            </span>
                            <span className="text-[11px] font-semibold text-gray-500 tabular-nums">
                              {count}
                            </span>
                          </div>

                          <div className="flex-1 flex flex-wrap content-start justify-center gap-1.5 overflow-hidden">
                            {count === 0 ? (
                              <div className="w-full h-full flex items-center justify-center">
                                <span className="text-xs text-gray-400 font-medium">Empty (0)</span>
                              </div>
                            ) : (
                              Array.from({ length: count }).map((_, idx) => (
                                <motion.button
                                  key={idx}
                                  type="button"
                                  disabled={tokenStatus === 'correct'}
                                  onClick={() => handleAdjustToken(placeKey, -1)}
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ duration: 0.16 }}
                                  title="Tap to remove this token"
                                  className={`px-2 py-1 rounded-lg border text-xs font-bold tabular-nums transition-opacity ${meta.chipBg} ${meta.chipBorder} ${meta.chipText} ${
                                    tokenStatus === 'correct'
                                      ? 'cursor-default'
                                      : 'hover:opacity-75 cursor-pointer'
                                  }`}
                                >
                                  {meta.valueLabel}
                                </motion.button>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Place Value Readout */}
                  <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-2">
                      {activePlaces.map((placeKey) => (
                        <div
                          key={placeKey}
                          className="w-11 py-1 rounded-lg bg-gray-50 border border-gray-200 text-center"
                        >
                          <div className="text-[10px] font-medium text-gray-500">
                            {PLACE_META[placeKey].short}
                          </div>
                          <div className="text-base font-bold text-gray-900 tabular-nums leading-tight">
                            {tokenCounts[placeKey]}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-medium text-gray-500">Your Total</div>
                      <div
                        className={`text-2xl font-bold tabular-nums leading-tight ${
                          tokenStatus === 'correct'
                            ? 'text-emerald-600'
                            : builtTotal === currentTokenRound.target
                            ? 'text-blue-600'
                            : 'text-gray-900'
                        }`}
                      >
                        {formatNumber(builtTotal)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Zone: Token Dispenser & Verify */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-[330px] shrink-0 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between gap-2.5 overflow-hidden cursor-default"
                >
                  <div>
                    <div className="flex items-baseline justify-between mb-0.5">
                      <h2 className="text-base font-semibold text-gray-900">Token Tray</h2>
                      <span className="text-xs font-medium text-gray-500">Max 9 per place</span>
                    </div>
                    <p className="text-xs text-gray-500 mb-2.5">
                      Tap a token or <strong className="text-gray-700">+</strong> to place it on the mat.
                    </p>

                    <div className="flex flex-col gap-1.5">
                      {activePlaces.map((placeKey) => {
                        const meta = PLACE_META[placeKey];
                        const count = tokenCounts[placeKey];
                        const isLocked = tokenStatus === 'correct';

                        return (
                          <div
                            key={placeKey}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-gray-50 border border-gray-200"
                          >
                            <button
                              type="button"
                              disabled={isLocked || count >= 9}
                              onClick={() => handleAdjustToken(placeKey, 1)}
                              className={`min-w-[74px] px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums transition-opacity ${meta.chipBg} ${meta.chipBorder} ${meta.chipText} ${
                                isLocked || count >= 9
                                  ? 'opacity-60 cursor-default'
                                  : 'hover:opacity-85 cursor-pointer'
                              }`}
                            >
                              {meta.valueLabel}
                            </button>

                            <span className="text-xs font-medium text-gray-600 flex-1 truncate">
                              {meta.name}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={isLocked || count === 0}
                                onClick={() => handleAdjustToken(placeKey, -1)}
                                aria-label={`Remove one ${meta.valueLabel} token`}
                                className="w-7 h-7 rounded-lg bg-white hover:bg-gray-100 disabled:opacity-40 border border-gray-200 flex items-center justify-center text-gray-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-5 text-center text-sm font-bold text-gray-900 tabular-nums">
                                {count}
                              </span>
                              <button
                                type="button"
                                disabled={isLocked || count >= 9}
                                onClick={() => handleAdjustToken(placeKey, 1)}
                                aria-label={`Add one ${meta.valueLabel} token`}
                                className="w-7 h-7 rounded-lg bg-white hover:bg-blue-50 disabled:opacity-40 border border-gray-200 hover:border-blue-300 flex items-center justify-center text-blue-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Feedback Area */}
                  <div className="min-h-[54px] flex flex-col justify-center">
                    <AnimatePresence mode="wait">
                      {tokenStatus === 'wrong' && (
                        <motion.div
                          key={`wrong-${tokenFeedback}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                        >
                          <XCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                          <span className="leading-snug font-medium">{tokenFeedback}</span>
                        </motion.div>
                      )}

                      {tokenStatus === 'correct' && (
                        <motion.div
                          key="correct-token"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2"
                        >
                          <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                          <span className="leading-snug font-semibold">{tokenFeedback}</span>
                        </motion.div>
                      )}

                      {tokenStatus === 'idle' && (
                        <motion.p
                          key="idle-token"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-gray-500 text-center leading-snug"
                        >
                          {currentTokenRound.subtitle}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-1.5 shrink-0">
                    {tokenStatus === 'correct' ? (
                      <button
                        type="button"
                        onClick={handleNextTokenRound}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>
                          {tokenRoundIdx < TOKEN_ROUNDS.length - 1
                            ? `Next: Build ${formatNumber(TOKEN_ROUNDS[tokenRoundIdx + 1].target)}`
                            : 'Next: Quick Quiz'}
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleCheckTokens}
                          disabled={builtTotal === 0}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <CheckCircle2 size={16} />
                          <span>Check My Number</span>
                        </button>
                        {builtTotal > 0 && (
                          <button
                            type="button"
                            onClick={handleClearTokens}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-900 border border-gray-200 font-medium text-xs transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Clear Mat</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4: READ & WRITE NUMBERS PRACTICE QUIZ (NUMBER <-> WORDS) */}
        {stage === 'word-num-quiz' && (
          <motion.div
            key={`word-quiz-${wordQuizIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold tabular-nums">
                Question {wordQuizIdx + 1} of {WORD_NUM_QUESTIONS.length}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              {currentWordQuestion.promptPrefix}
              <span
                className={`text-blue-600 tabular-nums inline-block whitespace-nowrap ${
                  currentWordQuestion.highlight.length > 20 ? 'text-lg sm:text-3xl md:text-4xl' : ''
                }`}
              >
                {currentWordQuestion.highlight}
              </span>
              {currentWordQuestion.promptSuffix}
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mb-7">
              Tap the right option.
            </p>

            <div
              onClick={(e) => {
                if (!wordQuizSolved) e.stopPropagation();
              }}
              className={`w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 ${
                wordQuizSolved ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {currentWordQuestion.options.map((opt) => {
                const isCorrect = opt === currentWordQuestion.correctAnswer;
                const isWrong = wordQuizWrongOpt === opt;
                const isShaking = wordQuizShakeOpt === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={wordQuizSolved}
                    onClick={(e) => {
                      if (!wordQuizSolved) {
                        e.stopPropagation();
                        handleWordQuizPick(opt);
                      }
                    }}
                    animate={isShaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`px-5 py-4 rounded-2xl border-2 font-semibold transition-colors ${
                      currentWordQuestion.isNumericOptions
                        ? 'text-2xl sm:text-3xl tabular-nums'
                        : 'text-sm sm:text-base'
                    } ${
                      wordQuizSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : wordQuizSolved
                        ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-gray-200 hover:border-blue-400 text-gray-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[60px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                {wordQuizWrongOpt && !wordQuizSolved && (
                  <motion.div
                    key={`word-quiz-wrong-${wordQuizWrongOpt}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium max-w-2xl text-left"
                  >
                    <XCircle size={18} className="text-rose-600 shrink-0" />
                    <span>
                      {currentWordQuestion.optionExplanations?.[wordQuizWrongOpt] ??
                        'Wrong answer, try again!'}
                    </span>
                  </motion.div>
                )}

                {wordQuizSolved && (
                  <motion.div
                    key="word-quiz-solved"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm sm:text-base font-medium"
                  >
                    <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                    <span>Great! {currentWordQuestion.successNote}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* FINAL CELEBRATION */}
        {stage === 'complete' && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="dance" width={136} height={144} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              Great! You are a <span className="text-blue-600">genius</span>!
            </h1>

            <p className="text-base sm:text-lg text-gray-600 mb-8 max-w-md">
              You can now read, write, place commas, and build large numbers up to{' '}
              <strong className="text-gray-900 tabular-nums whitespace-nowrap">10,000</strong>.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={nextTopic}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Next: Beyond 10,000</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={handleReplayAll}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-900 border border-gray-200 hover:border-gray-300 font-medium text-sm transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
                <span>Play Again</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
