import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Undo2,
  Minus,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import { CommaPlacementBox } from '../ui/CommaPlacementBox';

type Page5Stage = 'intro' | 'play' | 'mcq' | 'comma' | 'complete';
type PlaceKey = 'tth' | 'th' | 'h' | 't' | 'o';

// Canonical reference dimensions that scale proportionally to fit any screen without scrolling or wrapping
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

const ONES_WORDS = [
  '',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS_WORDS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

function twoDigitWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES_WORDS[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${TENS_WORDS[tens]}-${ONES_WORDS[ones]}` : TENS_WORDS[tens];
}

function numberToWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const thousands = Math.floor(n / 1000);
  const remainder = n % 1000;
  const hundreds = Math.floor(remainder / 100);
  const lastTwo = remainder % 100;

  if (thousands > 0) {
    parts.push(`${twoDigitWords(thousands)} thousand`);
  }
  if (hundreds > 0) {
    parts.push(`${ONES_WORDS[hundreds]} hundred`);
  }
  if (lastTwo > 0) {
    parts.push(twoDigitWords(lastTwo));
  }

  const raw = parts.join(' ');
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

interface TokenPlaceMeta {
  key: PlaceKey;
  short: string;
  fullName: string;
  value: number;
  valueLabel: string;
  cardBg: string;
  cardHoverBg: string;
  cardBorder: string;
  cardHoverBorder: string;
  textColor: string;
  reelActiveBg: string;
  reelActiveBorder: string;
  reelText: string;
  chipBg: string;
  chipBorder: string;
}

const TOKEN_PLACES: TokenPlaceMeta[] = [
  {
    key: 'tth',
    short: 'TTh',
    fullName: 'Ten Thousands',
    value: 10000,
    valueLabel: '10,000',
    cardBg: 'bg-purple-50',
    cardHoverBg: 'hover:bg-purple-100',
    cardBorder: 'border-purple-300',
    cardHoverBorder: 'hover:border-purple-400',
    textColor: 'text-purple-900',
    reelActiveBg: 'bg-purple-50',
    reelActiveBorder: 'border-purple-400',
    reelText: 'text-purple-700',
    chipBg: 'bg-purple-100',
    chipBorder: 'border-purple-300',
  },
  {
    key: 'th',
    short: 'Th',
    fullName: 'Thousands',
    value: 1000,
    valueLabel: '1,000',
    cardBg: 'bg-lime-50',
    cardHoverBg: 'hover:bg-lime-100',
    cardBorder: 'border-lime-400',
    cardHoverBorder: 'hover:border-lime-500',
    textColor: 'text-lime-900',
    reelActiveBg: 'bg-lime-50',
    reelActiveBorder: 'border-lime-500',
    reelText: 'text-lime-800',
    chipBg: 'bg-lime-100',
    chipBorder: 'border-lime-400',
  },
  {
    key: 'h',
    short: 'H',
    fullName: 'Hundreds',
    value: 100,
    valueLabel: '100',
    cardBg: 'bg-orange-50',
    cardHoverBg: 'hover:bg-orange-100',
    cardBorder: 'border-orange-300',
    cardHoverBorder: 'hover:border-orange-400',
    textColor: 'text-orange-900',
    reelActiveBg: 'bg-orange-50',
    reelActiveBorder: 'border-orange-400',
    reelText: 'text-orange-700',
    chipBg: 'bg-orange-100',
    chipBorder: 'border-orange-300',
  },
  {
    key: 't',
    short: 'T',
    fullName: 'Tens',
    value: 10,
    valueLabel: '10',
    cardBg: 'bg-sky-50',
    cardHoverBg: 'hover:bg-sky-100',
    cardBorder: 'border-sky-300',
    cardHoverBorder: 'hover:border-sky-400',
    textColor: 'text-sky-900',
    reelActiveBg: 'bg-sky-50',
    reelActiveBorder: 'border-sky-400',
    reelText: 'text-sky-700',
    chipBg: 'bg-sky-100',
    chipBorder: 'border-sky-300',
  },
  {
    key: 'o',
    short: 'O',
    fullName: 'Ones',
    value: 1,
    valueLabel: '1',
    cardBg: 'bg-pink-50',
    cardHoverBg: 'hover:bg-pink-100',
    cardBorder: 'border-pink-300',
    cardHoverBorder: 'hover:border-pink-400',
    textColor: 'text-pink-900',
    reelActiveBg: 'bg-pink-50',
    reelActiveBorder: 'border-pink-400',
    reelText: 'text-pink-700',
    chipBg: 'bg-pink-100',
    chipBorder: 'border-pink-300',
  },
];

const PLACE_BY_KEY: Record<PlaceKey, TokenPlaceMeta> = {
  tth: TOKEN_PLACES[0],
  th: TOKEN_PLACES[1],
  h: TOKEN_PLACES[2],
  t: TOKEN_PLACES[3],
  o: TOKEN_PLACES[4],
};

interface TokenGameLevel {
  target: number;
  wordName: string;
  targetCounts: Record<PlaceKey, number>;
}

const buildGameLevel = (target: number): TokenGameLevel => ({
  target,
  wordName: numberToWords(target),
  targetCounts: {
    tth: Math.floor(target / 10000),
    th: Math.floor((target % 10000) / 1000),
    h: Math.floor((target % 1000) / 100),
    t: Math.floor((target % 100) / 10),
    o: target % 10,
  },
});

// 25 progressive levels covering Ones (O), Tens (T), Hundreds (H), Thousands (Th), and Ten Thousands (TTh)
const GAME_LEVELS: TokenGameLevel[] = [
  // Ones & Tens
  buildGameLevel(7),
  buildGameLevel(35),
  buildGameLevel(80),
  // Hundreds
  buildGameLevel(142),
  buildGameLevel(305),
  buildGameLevel(620),
  buildGameLevel(700),
  buildGameLevel(984),
  // Thousands
  buildGameLevel(1005),
  buildGameLevel(2340),
  buildGameLevel(4089),
  buildGameLevel(5600),
  buildGameLevel(7209),
  buildGameLevel(8010),
  buildGameLevel(9465),
  // Ten Thousands
  buildGameLevel(10001),
  buildGameLevel(10002),
  buildGameLevel(10010),
  buildGameLevel(10024),
  buildGameLevel(10033),
  buildGameLevel(10458),
  buildGameLevel(11214),
  buildGameLevel(13520),
  buildGameLevel(20000),
  buildGameLevel(45867),
];

const EMPTY_COUNTS: Record<PlaceKey, number> = { tth: 0, th: 0, h: 0, t: 0, o: 0 };

interface FlyingTokenEvent {
  id: number;
  placeKey: PlaceKey;
  label: string;
}

interface TableMcqQuestion {
  promptPrefix: string;
  highlight: string;
  promptSuffix: string;
  options: string[];
  correctAnswer: string;
  successNote: string;
  isNumericOptions?: boolean;
  optionExplanations?: Record<string, string>;
}

// MCQs strictly based on the second NCERT table (11,214 · 13,520 · 20,000 · 45,867)
const TABLE_MCQ_QUESTIONS: TableMcqQuestion[] = [
  {
    promptPrefix: 'Which number has ',
    highlight: '1 TTh, 1 Th, 2 H, 1 T, 4 O',
    promptSuffix: '?',
    options: ['1,124', '11,214', '11,241', '12,114'],
    correctAnswer: '11,214',
    successNote: '1 TTh, 1 Th, 2 H, 1 T, 4 O makes 11,214.',
    isNumericOptions: true,
    optionExplanations: {
      '1,124': 'Wrong! 1,124 has 1 Th, 1 H, 2 T, 4 O — it is missing the Ten Thousands (TTh) digit.',
      '11,241': 'Wrong! 11,241 has 4 Tens and 1 One — that does not match 1 T and 4 O.',
      '12,114': 'Wrong! 12,114 has 2 Thousands and 1 Hundred — that does not match 1 Th and 2 H.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: '11,214',
    promptSuffix: ' in words?',
    options: [
      'Eleven thousand two hundred forty',
      'Eleven thousand two hundred fourteen',
      'One thousand two hundred fourteen',
      'Eleven thousand one hundred twenty-four',
    ],
    correctAnswer: 'Eleven thousand two hundred fourteen',
    successNote: '11,214 is written as Eleven thousand two hundred fourteen.',
    optionExplanations: {
      'Eleven thousand two hundred forty':
        'Wrong! "Eleven thousand two hundred forty" is 11,240 in numbers — that does not match 11,214.',
      'One thousand two hundred fourteen':
        'Wrong! "One thousand two hundred fourteen" is 1,214 in numbers — that does not match 11,214.',
      'Eleven thousand one hundred twenty-four':
        'Wrong! "Eleven thousand one hundred twenty-four" is 11,124 in numbers — that does not match 11,214.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Thirteen thousand five hundred twenty',
    promptSuffix: ' in numbers?',
    options: ['1,352', '13,502', '13,520', '31,520'],
    correctAnswer: '13,520',
    successNote: 'Thirteen thousand five hundred twenty is written as 13,520.',
    isNumericOptions: true,
    optionExplanations: {
      '1,352':
        'Wrong! 1,352 in words is "One thousand three hundred fifty-two" — that does not match Thirteen thousand five hundred twenty.',
      '13,502':
        'Wrong! 13,502 in words is "Thirteen thousand five hundred two" — that does not match Thirteen thousand five hundred twenty.',
      '31,520':
        'Wrong! 31,520 in words is "Thirty-one thousand five hundred twenty" — that does not match Thirteen thousand five hundred twenty.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: 'Twenty thousand',
    promptSuffix: ' in numbers?',
    options: ['2,000', '20,000', '20,002', '200,000'],
    correctAnswer: '20,000',
    successNote: 'Twenty thousand is written as 20,000.',
    isNumericOptions: true,
    optionExplanations: {
      '2,000': 'Wrong! 2,000 in words is "Two thousand" — that does not match Twenty thousand.',
      '20,002': 'Wrong! 20,002 in words is "Twenty thousand two" — that does not match Twenty thousand.',
      '200,000': 'Wrong! 200,000 in words is "Two lakh" (Two hundred thousand) — that does not match Twenty thousand.',
    },
  },
  {
    promptPrefix: 'How do we write ',
    highlight: '45,867',
    promptSuffix: ' in words?',
    options: [
      'Forty-five thousand eight hundred seventy-six',
      'Fifty-four thousand eight hundred sixty-seven',
      'Forty-five thousand eight hundred sixty-seven',
      'Four thousand five hundred eighty-seven',
    ],
    correctAnswer: 'Forty-five thousand eight hundred sixty-seven',
    successNote: '45,867 is written as Forty-five thousand eight hundred sixty-seven.',
    optionExplanations: {
      'Forty-five thousand eight hundred seventy-six':
        'Wrong! "Forty-five thousand eight hundred seventy-six" is 45,876 in numbers — that does not match 45,867.',
      'Fifty-four thousand eight hundred sixty-seven':
        'Wrong! "Fifty-four thousand eight hundred sixty-seven" is 54,867 in numbers — that does not match 45,867.',
      'Four thousand five hundred eighty-seven':
        'Wrong! "Four thousand five hundred eighty-seven" is 4,587 in numbers — that does not match 45,867.',
    },
  },
];

interface TableCommaRound {
  raw: string;
  formatted: string;
  words: string;
  correctGapIndex: number;
}

// Comma placement rounds starting with the second NCERT table + extra Ten-Thousand practice
const TABLE_COMMA_ROUNDS: TableCommaRound[] = [
  {
    raw: '11214',
    formatted: '11,214',
    words: 'Eleven thousand two hundred fourteen',
    correctGapIndex: 1,
  },
  {
    raw: '13520',
    formatted: '13,520',
    words: 'Thirteen thousand five hundred twenty',
    correctGapIndex: 1,
  },
  {
    raw: '20000',
    formatted: '20,000',
    words: 'Twenty thousand',
    correctGapIndex: 1,
  },
  {
    raw: '45867',
    formatted: '45,867',
    words: 'Forty-five thousand eight hundred sixty-seven',
    correctGapIndex: 1,
  },
  {
    raw: '10500',
    formatted: '10,500',
    words: 'Ten thousand five hundred',
    correctGapIndex: 1,
  },
  {
    raw: '27040',
    formatted: '27,040',
    words: 'Twenty-seven thousand forty',
    correctGapIndex: 1,
  },
  {
    raw: '38915',
    formatted: '38,915',
    words: 'Thirty-eight thousand nine hundred fifteen',
    correctGapIndex: 1,
  },
  {
    raw: '50005',
    formatted: '50,005',
    words: 'Fifty thousand five',
    correctGapIndex: 1,
  },
  {
    raw: '64280',
    formatted: '64,280',
    words: 'Sixty-four thousand two hundred eighty',
    correctGapIndex: 1,
  },
  {
    raw: '89104',
    formatted: '89,104',
    words: 'Eighty-nine thousand one hundred four',
    correctGapIndex: 1,
  },
];

export const Page5: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page5Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  // Active Token Game state
  const [levelIdx, setLevelIdx] = useState<number>(0);
  const [counts, setCounts] = useState<Record<PlaceKey, number>>({ ...EMPTY_COUNTS });
  const [history, setHistory] = useState<PlaceKey[]>([]);
  const [lastAddedPlace, setLastAddedPlace] = useState<PlaceKey | null>(null);
  const [flyingToken, setFlyingToken] = useState<FlyingTokenEvent | null>(null);
  const [shakeDisplay, setShakeDisplay] = useState<boolean>(false);
  const [checkStatus, setCheckStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [checkedTotal, setCheckedTotal] = useState<number | null>(null);

  // Table-based MCQ Quiz state (Number <-> Words)
  const [mcqIdx, setMcqIdx] = useState<number>(0);
  const [mcqSolved, setMcqSolved] = useState<boolean>(false);
  const [mcqWrongOpt, setMcqWrongOpt] = useState<string | null>(null);
  const [mcqShakeOpt, setMcqShakeOpt] = useState<string | null>(null);

  // Table-based Comma Placement state
  const [commaIdx, setCommaIdx] = useState<number>(0);
  const [commaSolved, setCommaSolved] = useState<boolean>(false);
  const [wrongGapIdx, setWrongGapIdx] = useState<number | null>(null);
  const [commaHint, setCommaHint] = useState<string>('');

  const flyIdRef = useRef<number>(0);
  const flyTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const wrongFeedbackTimerRef = useRef<number | null>(null);

  // Hide corner MascotCompanion so only Page 5's embedded Sezy renders
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (wrongFeedbackTimerRef.current) window.clearTimeout(wrongFeedbackTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  // Auto-scale the canonical game console to fit any viewport cleanly with zero scroll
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

  const currentLevel = GAME_LEVELS[levelIdx];

  const currentTotal =
    counts.tth * 10000 +
    counts.th * 1000 +
    counts.h * 100 +
    counts.t * 10 +
    counts.o;

  const isExactWin = checkStatus === 'correct';
  const isWrongCheck = checkStatus === 'wrong';

  // Teacher Mode "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play') {
      setCounts({ ...currentLevel.targetCounts });
      setLastAddedPlace(null);
      setCheckStatus('correct');
      setCheckedTotal(currentLevel.target);
    } else if (stage === 'mcq') {
      setMcqSolved(true);
      setMcqWrongOpt(null);
    } else if (stage === 'comma') {
      setCommaSolved(true);
      setWrongGapIdx(null);
      setCommaHint('');
    }
  }, [revealAnswers, stage, currentLevel]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-5');
    }
  }, [stage, markCompleted]);

  // Determine Sezy's reactive mood during gameplay
  const sezyMood: MascotMood = isExactWin
    ? 'dance'
    : isWrongCheck
    ? 'sad'
    : currentTotal > 0
    ? 'happy'
    : 'curious';

  const handleLaunchToken = (placeKey: PlaceKey) => {
    if (isExactWin) return;
    if (counts[placeKey] >= 9) return;

    const nextCounts = { ...counts, [placeKey]: counts[placeKey] + 1 };
    setCounts(nextCounts);
    setHistory((prev) => [...prev, placeKey]);
    setLastAddedPlace(placeKey);
    if (checkStatus !== 'idle') {
      setCheckStatus('idle');
      setCheckedTotal(null);
    }

    const meta = PLACE_BY_KEY[placeKey];
    const nextFlyId = ++flyIdRef.current;
    setFlyingToken({ id: nextFlyId, placeKey, label: `+${meta.valueLabel}` });

    if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
    flyTimerRef.current = window.setTimeout(() => {
      setFlyingToken((curr) => (curr && curr.id === nextFlyId ? null : curr));
    }, 650);
  };

  const handleRemoveToken = (placeKey: PlaceKey) => {
    if (isExactWin || counts[placeKey] <= 0) return;
    setCounts((prev) => ({ ...prev, [placeKey]: prev[placeKey] - 1 }));
    setHistory((prev) => {
      const idx = prev.lastIndexOf(placeKey);
      if (idx === -1) return prev;
      return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
    setLastAddedPlace(placeKey);
    if (checkStatus !== 'idle') {
      setCheckStatus('idle');
      setCheckedTotal(null);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || isExactWin) return;
    const lastKey = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCounts((prev) => ({ ...prev, [lastKey]: Math.max(0, prev[lastKey] - 1) }));
    setLastAddedPlace(lastKey);
    if (checkStatus !== 'idle') {
      setCheckStatus('idle');
      setCheckedTotal(null);
    }
  };

  const handleCheckNumber = () => {
    if (isExactWin || currentTotal === 0) return;
    setCheckedTotal(currentTotal);
    if (currentTotal === currentLevel.target) {
      setCheckStatus('correct');
    } else {
      setCheckStatus('wrong');
      setShakeDisplay(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShakeDisplay(false), 380);
    }
  };

  const handleResetLevel = () => {
    setCounts({ ...EMPTY_COUNTS });
    setHistory([]);
    setLastAddedPlace(null);
    setFlyingToken(null);
    setCheckStatus('idle');
    setCheckedTotal(null);
  };

  const handleNextLevel = () => {
    if (levelIdx < GAME_LEVELS.length - 1) {
      setLevelIdx((prev) => prev + 1);
      setCounts({ ...EMPTY_COUNTS });
      setHistory([]);
      setLastAddedPlace(null);
      setFlyingToken(null);
      setCheckStatus('idle');
      setCheckedTotal(null);
    } else {
      setMcqIdx(0);
      setMcqSolved(false);
      setMcqWrongOpt(null);
      setMcqShakeOpt(null);
      setStage('mcq');
    }
  };

  // --- MCQ Handlers ---
  const currentMcq = TABLE_MCQ_QUESTIONS[mcqIdx];

  const handleMcqPick = (option: string) => {
    if (mcqSolved) return;
    if (option === currentMcq.correctAnswer) {
      setMcqSolved(true);
      setMcqWrongOpt(null);
      setMcqShakeOpt(null);
    } else {
      setMcqWrongOpt(option);
      setMcqShakeOpt(option);
      if (wrongFeedbackTimerRef.current) window.clearTimeout(wrongFeedbackTimerRef.current);
      wrongFeedbackTimerRef.current = window.setTimeout(() => {
        setMcqShakeOpt(null);
      }, 550);
    }
  };

  const handleNextMcq = () => {
    if (mcqIdx < TABLE_MCQ_QUESTIONS.length - 1) {
      setMcqIdx((prev) => prev + 1);
      setMcqSolved(false);
      setMcqWrongOpt(null);
      setMcqShakeOpt(null);
    } else {
      setCommaIdx(0);
      setCommaSolved(false);
      setWrongGapIdx(null);
      setCommaHint('');
      setStage('comma');
    }
  };

  // --- Comma Placement Handlers ---
  const currentCommaRound = TABLE_COMMA_ROUNDS[commaIdx];

  const handleGapClick = (gapIdx: number) => {
    if (commaSolved) return;
    if (gapIdx === currentCommaRound.correctGapIndex) {
      setCommaSolved(true);
      setWrongGapIdx(null);
      setCommaHint('');
    } else {
      setWrongGapIdx(gapIdx);
      setCommaHint('Wrong! Try again — count 3 digits from the right.');
      if (wrongFeedbackTimerRef.current) window.clearTimeout(wrongFeedbackTimerRef.current);
      wrongFeedbackTimerRef.current = window.setTimeout(() => {
        setWrongGapIdx(null);
      }, 650);
    }
  };

  const handleNextComma = () => {
    if (commaIdx < TABLE_COMMA_ROUNDS.length - 1) {
      setCommaIdx((prev) => prev + 1);
      setCommaSolved(false);
      setWrongGapIdx(null);
      setCommaHint('');
    } else {
      setStage('complete');
    }
  };

  const handleReplayAll = () => {
    setLevelIdx(0);
    setCounts({ ...EMPTY_COUNTS });
    setHistory([]);
    setLastAddedPlace(null);
    setFlyingToken(null);
    setCheckStatus('idle');
    setCheckedTotal(null);
    setMcqIdx(0);
    setMcqSolved(false);
    setMcqWrongOpt(null);
    setMcqShakeOpt(null);
    setCommaIdx(0);
    setCommaSolved(false);
    setWrongGapIdx(null);
    setCommaHint('');
    setStage('intro');
  };

  // Tap-to-advance on intro, or clicking outside interactive boxes to skip/advance
  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play') {
      handleNextLevel();
    } else if (stage === 'mcq') {
      handleNextMcq();
    } else if (stage === 'comma') {
      handleNextComma();
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      setStage('comma');
    } else if (stage === 'comma') {
      if (commaIdx > 0) {
        setCommaIdx((prev) => prev - 1);
        setCommaSolved(false);
        setWrongGapIdx(null);
        setCommaHint('');
      } else {
        setStage('mcq');
      }
    } else if (stage === 'mcq') {
      if (mcqIdx > 0) {
        setMcqIdx((prev) => prev - 1);
        setMcqSolved(false);
        setMcqWrongOpt(null);
      } else {
        setStage('play');
      }
    } else if (stage === 'play') {
      if (levelIdx > 0) {
        setLevelIdx((prev) => prev - 1);
        handleResetLevel();
      } else {
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  const availableTokens = TOKEN_PLACES;

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden ${
        stage !== 'complete' ? 'cursor-pointer px-4' : 'px-4'
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY INVITATION — "ARE YOU READY TO PLAY THE TOKEN GAME?" */}
        {stage === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={152} height={162} />
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              Are you ready to play the{' '}
              <span className="text-blue-600">Token Game</span>?
            </h1>

            <p className="text-base sm:text-xl text-gray-600">
              Tap anywhere to start building numbers beyond{' '}
              <strong className="text-gray-900 tabular-nums whitespace-nowrap">10,000</strong>!
            </p>
          </motion.div>
        )}

        {/* STAGE 2: ANIMATED TOKEN MACHINE GAME */}
        {stage === 'play' && (
          <motion.div
            key={`token-arcade-${levelIdx}`}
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
              className="absolute top-0 left-0 flex flex-col px-6 py-3.5"
            >
              {/* Top Game HUD */}
              <div className="flex items-center justify-between gap-4 mb-3 shrink-0">
                <div>
                  <p className="text-sm font-medium text-indigo-600 mb-0.5">
                    Token Game · Level {levelIdx + 1} of {GAME_LEVELS.length}
                  </p>
                  <h1 className="text-3xl font-bold text-gray-900 tracking-tight leading-tight">
                    Build{' '}
                    <span className="text-blue-600 tabular-nums whitespace-nowrap">
                      {formatNumber(currentLevel.target)}
                    </span>{' '}
                    using tokens
                  </h1>
                </div>

                {/* Live Sezy Companion + Quick Undo/Reset */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-3 cursor-default"
                >
                  {currentTotal > 0 && !isExactWin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700 transition-colors cursor-pointer"
                      >
                        <Undo2 size={14} />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetLevel}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700 transition-colors cursor-pointer"
                      >
                        <RotateCcw size={14} />
                        <span>Reset</span>
                      </button>
                    </div>
                  )}
                  <Mascot3D mood={sezyMood} width={68} height={72} />
                </div>
              </div>

              {/* Main Game Console Card */}
              <div
                onClick={(e) => {
                  if (!isExactWin) e.stopPropagation();
                }}
                className={`flex-1 min-h-0 bg-white border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-hidden transition-colors ${
                  isExactWin
                    ? 'border-emerald-400 cursor-pointer'
                    : isWrongCheck
                    ? 'border-rose-300 cursor-default'
                    : 'border-gray-200 cursor-default'
                }`}
              >
                {/* UPPER ZONE: ANIMATED LIVE NUMBER & CHECK RESULT */}
                <motion.div
                  animate={shakeDisplay ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.34 }}
                  className={`flex-1 min-h-0 rounded-2xl border p-4 flex flex-col justify-between transition-colors ${
                    isExactWin
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : isWrongCheck
                      ? 'bg-rose-50/50 border-rose-200'
                      : 'bg-slate-50/80 border-gray-200'
                  }`}
                >
                  {/* 5 Animated Place-Value Reels (TTh | Th , H | T | O) */}
                  <div className="flex items-center justify-center gap-2.5 pt-2">
                    {TOKEN_PLACES.map((place, idx) => {
                      const digit = counts[place.key];
                      const isNonZero = digit > 0;
                      const isPartOfNumber = currentTotal >= place.value;
                      const isJustAdded = lastAddedPlace === place.key;
                      const hasFlyingHere = flyingToken?.placeKey === place.key;

                      return (
                        <React.Fragment key={place.key}>
                          <div className="relative flex-1 max-w-[144px]">
                            {/* Rising Animated Token Chip on Tap */}
                            <AnimatePresence>
                              {hasFlyingHere && flyingToken && (
                                <motion.div
                                  key={flyingToken.id}
                                  initial={{ opacity: 0, y: 56, scale: 0.85 }}
                                  animate={{ opacity: 1, y: -14, scale: 1 }}
                                  exit={{ opacity: 0, y: -28, scale: 0.9 }}
                                  transition={{ duration: 0.42, ease: 'easeOut' }}
                                  className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-lg border text-xs font-bold tabular-nums shadow-xs whitespace-nowrap ${place.chipBg} ${place.chipBorder} ${place.textColor}`}
                                >
                                  {flyingToken.label}
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Digit Reel Box */}
                            <div
                              className={`rounded-xl border-2 py-2 px-2 text-center transition-colors ${
                                isExactWin
                                  ? 'bg-white border-emerald-400'
                                  : isWrongCheck
                                  ? 'bg-rose-50/70 border-rose-300'
                                  : isNonZero
                                  ? `${place.reelActiveBg} ${place.reelActiveBorder}`
                                  : isPartOfNumber
                                  ? 'bg-white border-gray-300'
                                  : 'bg-white border-gray-200'
                              }`}
                            >
                              <div className="text-xs font-bold text-gray-500">
                                {place.short}
                              </div>

                              <div className="h-13 flex items-center justify-center overflow-hidden">
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.span
                                    key={`${place.key}-${digit}-${isPartOfNumber ? 'on' : 'off'}`}
                                    initial={{ y: 24, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    exit={{ y: -24, opacity: 0 }}
                                    transition={{
                                      type: 'spring',
                                      stiffness: 380,
                                      damping: 26,
                                    }}
                                    className={`text-5xl font-bold tabular-nums leading-none ${
                                      isExactWin
                                        ? 'text-emerald-700'
                                        : isWrongCheck && isNonZero
                                        ? 'text-rose-600'
                                        : isNonZero
                                        ? place.reelText
                                        : isPartOfNumber
                                        ? 'text-gray-900'
                                        : 'text-gray-300'
                                    } ${isJustAdded ? 'drop-shadow-xs' : ''}`}
                                  >
                                    {digit}
                                  </motion.span>
                                </AnimatePresence>
                              </div>

                              <div className="text-[11px] font-medium text-gray-500">
                                {place.fullName}
                              </div>
                            </div>
                          </div>

                          {/* Comma between Th and H */}
                          {idx === 1 && (
                            <span
                              aria-hidden="true"
                              className={`text-4xl font-bold pb-2 ${
                                isExactWin
                                  ? 'text-emerald-600'
                                  : currentTotal >= 1000
                                  ? 'text-gray-900'
                                  : 'text-gray-300'
                              }`}
                            >
                              ,
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Live Addition Equation (Word Format reveals on Check Number) */}
                  {(() => {
                    const activeTerms = TOKEN_PLACES.filter((p) => counts[p.key] > 0).map((p) => ({
                      key: p.key,
                      val: formatNumber(counts[p.key] * p.value),
                      color: p.reelText,
                    }));

                    return (
                      <div className="flex flex-col items-center justify-center text-center gap-1 pt-1">
                        {currentTotal === 0 ? (
                          <span className="text-lg font-medium text-gray-400">
                            Tap tokens below, then click Check Number
                          </span>
                        ) : (
                          <>
                            <motion.div
                              key={`eq-${currentTotal}`}
                              initial={{ opacity: 0.4, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2 }}
                              className="flex flex-wrap items-baseline justify-center gap-2 text-2xl font-bold tabular-nums"
                            >
                              {activeTerms.length > 1 && (
                                <>
                                  {activeTerms.map((term, i) => (
                                    <React.Fragment key={term.key}>
                                      {i > 0 && <span className="text-gray-400 text-xl">+</span>}
                                      <span className={term.color}>{term.val}</span>
                                    </React.Fragment>
                                  ))}
                                  <span className="text-gray-400 text-xl">=</span>
                                </>
                              )}
                              <span
                                className={`text-3xl tracking-tight ${
                                  isExactWin
                                    ? 'text-emerald-700'
                                    : isWrongCheck
                                    ? 'text-rose-600'
                                    : 'text-gray-900'
                                }`}
                              >
                                {formatNumber(currentTotal)}
                              </span>
                            </motion.div>

                            {(isExactWin || isWrongCheck) && checkedTotal !== null && (
                              <motion.div
                                key={`word-${checkedTotal}-${checkStatus}`}
                                initial={{ opacity: 0, y: 3 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2 }}
                                className={`text-lg font-semibold ${
                                  isExactWin ? 'text-emerald-800' : 'text-rose-700'
                                }`}
                              >
                                {numberToWords(checkedTotal)}
                              </motion.div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* Check Number / Win / Wrong Feedback Strip */}
                  <div className="min-h-[44px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      {isExactWin && (
                        <motion.div
                          key="win-bar"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="flex flex-wrap items-center justify-center gap-4"
                        >
                          <div className="inline-flex items-center gap-2 text-emerald-700 font-bold text-sm sm:text-base">
                            <CheckCircle2 size={20} className="shrink-0" />
                            <span>
                              Correct! You built {formatNumber(currentLevel.target)} (&ldquo;{currentLevel.wordName}&rdquo;)!
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNextLevel();
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                          >
                            <span>
                              {levelIdx < GAME_LEVELS.length - 1
                                ? `Next: ${formatNumber(GAME_LEVELS[levelIdx + 1].target)}`
                                : 'Next: Quick Quiz'}
                            </span>
                            <ArrowRight size={15} />
                          </button>
                        </motion.div>
                      )}

                      {isWrongCheck && checkedTotal !== null && (
                        <motion.div
                          key={`wrong-bar-${checkedTotal}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="flex flex-wrap items-center justify-center gap-3"
                        >
                          <div className="inline-flex items-center gap-2 text-rose-700 font-semibold text-sm">
                            <XCircle size={17} className="shrink-0" />
                            <span>
                              You built {formatNumber(checkedTotal)} (&ldquo;{numberToWords(checkedTotal)}&rdquo;) — it&apos;s wrong, try again!
                            </span>
                          </div>
                        </motion.div>
                      )}

                      {!isExactWin && !isWrongCheck && (
                        <motion.div
                          key="check-bar"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center justify-center gap-3"
                        >
                          <button
                            type="button"
                            disabled={currentTotal === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckNumber();
                            }}
                            className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed shadow-xs"
                          >
                            <CheckCircle2 size={16} />
                            <span>Check Number</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>

                {/* LOWER ZONE: INTERACTIVE TOKEN LAUNCHER DECK (ALL 5 TOKENS) */}
                <div className="shrink-0">
                  <div className="flex items-center justify-center gap-2.5">
                    {availableTokens.map((token) => {
                      const count = counts[token.key];
                      const isDisabled = isExactWin || count >= 9;

                      return (
                        <div
                          key={token.key}
                          className="relative flex-1 max-w-[188px]"
                        >
                          <button
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleLaunchToken(token.key)}
                            className={`w-full py-3.5 px-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-colors ${token.cardBg} ${token.cardHoverBg} ${token.cardBorder} ${token.cardHoverBorder} ${
                              isDisabled
                                ? 'opacity-60 cursor-default'
                                : 'cursor-pointer'
                            }`}
                          >
                            <span
                              className={`text-2xl font-bold tabular-nums leading-none ${token.textColor}`}
                            >
                              {token.valueLabel}
                            </span>
                            <span className="text-xs font-semibold text-gray-700 mt-1">
                              {token.short} · {token.fullName}
                            </span>
                            <span className="text-[11px] font-medium text-gray-500 tabular-nums">
                              {count > 0 ? `${count} added` : 'Tap to add'}
                            </span>
                          </button>

                          {/* Subtle quick-subtract button when at least 1 token of this type is added */}
                          {count > 0 && !isExactWin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveToken(token.key);
                              }}
                              aria-label={`Remove one ${token.valueLabel} token`}
                              title={`Remove one ${token.valueLabel} token`}
                              className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-300 text-gray-600 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Minus size={14} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: TABLE-BASED NUMBER <-> WORDS MCQ QUIZ */}
        {stage === 'mcq' && (
          <motion.div
            key={`table-mcq-${mcqIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              {currentMcq.promptPrefix}
              <span
                className={`text-blue-600 tabular-nums inline-block whitespace-nowrap ${
                  currentMcq.highlight.length > 20 ? 'text-base sm:text-3xl md:text-4xl' : ''
                }`}
              >
                {currentMcq.highlight}
              </span>
              {currentMcq.promptSuffix}
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mb-7">
              Tap the right option.
            </p>

            <div
              onClick={(e) => {
                if (!mcqSolved) e.stopPropagation();
              }}
              className={`w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 ${
                mcqSolved ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {currentMcq.options.map((opt) => {
                const isCorrect = opt === currentMcq.correctAnswer;
                const isWrong = mcqWrongOpt === opt;
                const isShaking = mcqShakeOpt === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={mcqSolved}
                    onClick={(e) => {
                      if (!mcqSolved) {
                        e.stopPropagation();
                        handleMcqPick(opt);
                      }
                    }}
                    animate={isShaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`px-5 py-4 rounded-2xl border-2 font-semibold transition-colors ${
                      currentMcq.isNumericOptions
                        ? 'text-2xl sm:text-3xl tabular-nums'
                        : 'text-sm sm:text-base'
                    } ${
                      mcqSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : mcqSolved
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
                {mcqWrongOpt && !mcqSolved && (
                  <motion.div
                    key={`mcq-wrong-${mcqWrongOpt}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium max-w-2xl text-left"
                  >
                    <XCircle size={18} className="text-rose-600 shrink-0" />
                    <span>
                      {currentMcq.optionExplanations?.[mcqWrongOpt] ?? 'Wrong answer, try again!'}
                    </span>
                  </motion.div>
                )}

                {mcqSolved && (
                  <motion.div
                    key="mcq-solved"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm sm:text-base font-medium"
                  >
                    <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                    <span>Great! {currentMcq.successNote}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* STAGE 4: TABLE-BASED INTERACTIVE COMMA PLACEMENT */}
        {stage === 'comma' && (
          <motion.div
            key={`table-comma-${commaIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <CommaPlacementBox
              roundKey={`p5-${commaIdx}`}
              raw={currentCommaRound.raw}
              formatted={currentCommaRound.formatted}
              words={currentCommaRound.words}
              correctGapIndex={currentCommaRound.correctGapIndex}
              solved={commaSolved}
              wrongGapIdx={wrongGapIdx}
              hint={commaHint}
              onGapClick={handleGapClick}
              progressLabel={`Question ${commaIdx + 1} of ${TABLE_COMMA_ROUNDS.length}`}
            />
          </motion.div>
        )}

        {/* STAGE 5: CLEAN MINIMAL VICTORY SCREEN */}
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
              <Mascot3D mood="dance" width={140} height={148} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
              Awesome! You mastered{' '}
              <span className="text-blue-600 whitespace-nowrap">Beyond 10,000</span>!
            </h1>

            <p className="text-base sm:text-lg text-gray-600 mb-8 max-w-md">
              You built numbers from{' '}
              <strong className="text-gray-900 tabular-nums whitespace-nowrap">7</strong> to{' '}
              <strong className="text-gray-900 tabular-nums whitespace-nowrap">45,867</strong> across Ones, Tens, Hundreds, Thousands, and Ten Thousands!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={nextTopic}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Next: Number Bridge</span>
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
