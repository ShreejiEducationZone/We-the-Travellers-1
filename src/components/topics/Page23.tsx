import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  Eye,
  Layers,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page23Stage = 'q7' | 'q8' | 'q9' | 'complete';

// =================== Q7 DATA: EXPANDED FORM (20 CHALLENGES) ===================
interface Q7Item {
  letter: string;
  num: number;
  parts: number[];
  tray: number[];
}

const Q7_ITEMS: Q7Item[] = [
  // Original NCERT Q7 (b)-(f)
  { letter: 'b', num: 8062, parts: [8000, 60, 2], tray: [800, 60, 8000, 2, 600, 20] },
  { letter: 'c', num: 9980, parts: [9000, 900, 80], tray: [9000, 80, 90, 900, 8, 90000] },
  { letter: 'd', num: 10304, parts: [10000, 300, 4], tray: [1000, 300, 10000, 30, 4, 40] },
  { letter: 'e', num: 23004, parts: [20000, 3000, 4], tray: [3000, 20000, 4, 2000, 300, 40] },
  { letter: 'f', num: 70405, parts: [70000, 400, 5], tray: [400, 7000, 5, 70000, 40, 50] },
  // 15 new Expanded Form challenges (2-digit up to 5-digit TTh, total 20)
  { letter: 'g', num: 47, parts: [40, 7], tray: [400, 40, 70, 7, 4, 470] },
  { letter: 'h', num: 309, parts: [300, 9], tray: [30, 300, 90, 9, 3000, 900] },
  { letter: 'i', num: 650, parts: [600, 50], tray: [60, 500, 600, 5, 50, 6000] },
  { letter: 'j', num: 842, parts: [800, 40, 2], tray: [80, 400, 2, 800, 20, 40] },
  { letter: 'k', num: 1050, parts: [1000, 50], tray: [100, 500, 1000, 5, 50, 10000] },
  { letter: 'l', num: 4009, parts: [4000, 9], tray: [400, 90, 4000, 9, 40, 900] },
  { letter: 'm', num: 6320, parts: [6000, 300, 20], tray: [600, 30, 6000, 2, 300, 20] },
  { letter: 'n', num: 15240, parts: [10000, 5000, 200, 40], tray: [1000, 5000, 20, 10000, 200, 40] },
  { letter: 'o', num: 30502, parts: [30000, 500, 2], tray: [3000, 500, 20, 30000, 50, 2] },
  { letter: 'p', num: 40809, parts: [40000, 800, 9], tray: [4000, 80, 9, 40000, 800, 90] },
  { letter: 'q', num: 48205, parts: [40000, 8000, 200, 5], tray: [4000, 8000, 20, 40000, 200, 5] },
  { letter: 'r', num: 52070, parts: [50000, 2000, 70], tray: [5000, 200, 70, 50000, 2000, 700] },
  { letter: 's', num: 64518, parts: [60000, 4000, 500, 10, 8], tray: [6000, 60000, 4000, 500, 10, 8] },
  { letter: 't', num: 81006, parts: [80000, 1000, 6], tray: [8000, 100, 60, 80000, 1000, 6] },
  { letter: 'u', num: 90340, parts: [90000, 300, 40], tray: [9000, 30, 400, 90000, 300, 40] },
];

// =================== Q8 DATA: PLACE VALUE DECOMPOSITION ===================
interface Q8Blank {
  expected: number;
  unitLabel: string;
  multiplier: number;
  options: number[];
}

interface Q8Segment {
  text?: string;
  blankIndex?: number;
}

interface Q8Item {
  letter: string;
  total: number;
  fixedSum: number;
  blanks: Q8Blank[];
  segments: Q8Segment[];
  clue: string;
  explanation: string;
}

const Q8_ITEMS: Q8Item[] = [
  {
    letter: 'b',
    total: 68,
    fixedSum: 18,
    blanks: [{ expected: 5, unitLabel: 'Tens', multiplier: 10, options: [4, 5, 6, 7] }],
    segments: [{ blankIndex: 0 }, { text: 'Tens + 18\u00A0Ones' }],
    clue: 'Subtract 18 from 68: 68 − 18 = 50. How many Tens make 50?',
    explanation: '5 Tens (50) + 18 Ones = 68!',
  },
  {
    letter: 'c',
    total: 607,
    fixedSum: 400,
    blanks: [{ expected: 207, unitLabel: 'Ones', multiplier: 1, options: [7, 107, 207, 607] }],
    segments: [{ text: '4\u00A0Hundreds +' }, { blankIndex: 0 }, { text: 'Ones' }],
    clue: '4 Hundreds = 400. What is left from 607? (607 − 400)',
    explanation: '400 + 207 Ones = 607!',
  },
  {
    letter: 'd',
    total: 5621,
    fixedSum: 4020,
    blanks: [
      { expected: 16, unitLabel: 'Hundreds', multiplier: 100, options: [6, 16, 15, 26] },
      { expected: 1, unitLabel: 'Ones', multiplier: 1, options: [1, 10, 21, 5] },
    ],
    segments: [
      { text: '4\u00A0Thousand +' },
      { blankIndex: 0 },
      { text: 'Hundreds + 2\u00A0Tens +' },
      { blankIndex: 1 },
      { text: 'Ones' },
    ],
    clue: '5 Thousand = 4 Thousand + 10 Hundreds! Add the remaining 6 Hundreds -> 16 Hundreds.',
    explanation: '4,000 + 1,600 + 20 + 1 = 5,621!',
  },
  {
    letter: 'e',
    total: 7069,
    fixedSum: 2000,
    blanks: [
      { expected: 5, unitLabel: 'Thousand', multiplier: 1000, options: [4, 5, 6, 7] },
      { expected: 69, unitLabel: 'Ones', multiplier: 1, options: [9, 60, 69, 169] },
    ],
    segments: [
      { blankIndex: 0 },
      { text: 'Thousand + 20\u00A0Hundreds +' },
      { blankIndex: 1 },
      { text: 'Ones' },
    ],
    clue: '20 Hundreds = 2,000. So 7,069 − 2,000 leaves 5,069 = 5 Thousand + 69 Ones!',
    explanation: '5,000 + 2,000 + 69 = 7,069!',
  },
  {
    letter: 'f',
    total: 37608,
    fixedSum: 17008,
    blanks: [
      { expected: 2, unitLabel: 'Ten Thousand', multiplier: 10000, options: [1, 2, 3, 4] },
      { expected: 6, unitLabel: 'Hundreds', multiplier: 100, options: [0, 6, 16, 60] },
    ],
    segments: [
      { blankIndex: 0 },
      { text: 'Ten\u00A0Thousand + 17\u00A0Thousand +' },
      { blankIndex: 1 },
      { text: 'Hundreds + 8\u00A0Ones' },
    ],
    clue: '37,608 − 17,000 = 20,608! So we need 2 Ten Thousand and 6 Hundreds.',
    explanation: '20,000 + 17,000 + 600 + 8 = 37,608!',
  },
  {
    letter: 'g',
    total: 43001,
    fixedSum: 30001,
    blanks: [
      { expected: 13, unitLabel: 'Thousand', multiplier: 1000, options: [3, 10, 13, 43] },
      { expected: 0, unitLabel: 'Hundreds', multiplier: 100, options: [0, 1, 10, 30] },
    ],
    segments: [
      { text: '3\u00A0Ten\u00A0Thousand +' },
      { blankIndex: 0 },
      { text: 'Thousand +' },
      { blankIndex: 1 },
      { text: 'Hundreds + 1\u00A0Ones' },
    ],
    clue: '3 Ten Thousand = 30,000. Remaining 13,000 = 13 Thousand + 0 Hundreds!',
    explanation: '30,000 + 13,000 + 0 + 1 = 43,001!',
  },
];

// =================== Q9 DATA: RUPEE NOTES & THOUSANDS ===================
interface Q9Item {
  letter: string;
  amount: number;
  isCurrency: boolean;
  unitLabel: string;
  question: string;
  options: string[];
  correct: string;
  clue: string;
  note: string;
}

const Q9_ITEMS: Q9Item[] = [
  {
    letter: 'b',
    amount: 7934,
    isCurrency: true,
    unitLabel: '₹100 notes',
    question: 'How many notes of ₹100 are there in ₹7,934?',
    options: ['7', '79', '793', '9'],
    correct: '79',
    clue: '₹7,000 has 70 notes of ₹100, and ₹900 has 9 notes → 70 + 9!',
    note: '79 × ₹100 = ₹7,900 (plus ₹34 remaining).',
  },
  {
    letter: 'c',
    amount: 7934,
    isCurrency: false,
    unitLabel: 'Thousands',
    question: 'How many thousands are there in 7,934?',
    options: ['7', '79', '9', '70'],
    correct: '7',
    clue: 'Look at the Thousands digit of 7,934!',
    note: '7 thousands = 7,000.',
  },
  {
    letter: 'd',
    amount: 7934,
    isCurrency: true,
    unitLabel: '₹500 notes',
    question: 'How many ₹500\u00A0notes are there in ₹7,934?',
    options: ['14', '15', '16', '7'],
    correct: '15',
    clue: 'Each 1,000 has two ₹500 notes! 7 thousands → 14 notes, plus 1 more from ₹934.',
    note: '14 + 1 = 15 notes (15 × ₹500 = ₹7,500)!',
  },
  {
    letter: 'e',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹10 notes',
    question: 'How many notes of ₹10 are there in ₹65,342?',
    options: ['653', '6,534', '65,342', '65'],
    correct: '6,534',
    clue: 'Every digit before the Ones place (2) makes complete groups of 10!',
    note: '6,534 × ₹10 = ₹65,340 (plus ₹2 remaining).',
  },
  {
    letter: 'f',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹100 notes',
    question: 'How many notes of ₹100 are there in ₹65,342?',
    options: ['65', '6,534', '653', '342'],
    correct: '653',
    clue: 'Look at all digits from Hundreds to the left: 65,300 ÷ 100!',
    note: '653 × ₹100 = ₹65,300 (plus ₹42 remaining).',
  },
  {
    letter: 'g',
    amount: 65342,
    isCurrency: false,
    unitLabel: 'Thousands',
    question: 'How many thousands are there in 65,342?',
    options: ['6', '65', '5', '653'],
    correct: '65',
    clue: '60,000 is 60 thousands, plus 5 thousands = 65 thousands!',
    note: '65 thousands = 65,000.',
  },
  {
    letter: 'h',
    amount: 65342,
    isCurrency: true,
    unitLabel: '₹500 notes',
    question: 'How many ₹500\u00A0notes are there in ₹65,342?',
    options: ['65', '130', '131', '120'],
    correct: '130',
    clue: '65 thousands × 2 notes per thousand = 130! (Remaining ₹342 is less than ₹500.)',
    note: '130 × ₹500 = ₹65,000 (₹342 remaining < ₹500)!',
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

export const Page23: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page23Stage>('q7');

  // Q7 state (place all blocks -> Check Answer -> compare vs expected)
  const [q7Idx, setQ7Idx] = useState<number>(0);
  const [q7Slots, setQ7Slots] = useState<Array<number | null>>(() =>
    Array(Q7_ITEMS[0].parts.length).fill(null)
  );
  const [q7Checked, setQ7Checked] = useState<boolean>(false);
  const [q7SolvedMap, setQ7SolvedMap] = useState<Record<string, boolean>>({});

  // Q8 state
  const [q8Idx, setQ8Idx] = useState<number>(0);
  const [q8Values, setQ8Values] = useState<Record<number, number>>({});
  const [q8ActiveBlank, setQ8ActiveBlank] = useState<number>(0);
  const [q8WrongOpt, setQ8WrongOpt] = useState<number | null>(null);
  const [showQ8Clue, setShowQ8Clue] = useState<boolean>(false);

  // Q9 state
  const [q9Idx, setQ9Idx] = useState<number>(0);
  const [q9Solved, setQ9Solved] = useState<boolean>(false);
  const [q9WrongOpt, setQ9WrongOpt] = useState<string | null>(null);
  const [showQ9Clue, setShowQ9Clue] = useState<boolean>(false);

  const wrongTimerRef = useRef<number | null>(null);
  const wonAtRef = useRef<number>(0);

  useEffect(() => {
    setMascotVisible(stage !== 'complete');
    stopTimer();
    if (stage !== 'complete') setMascot('curious');
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  const currentQ7 = Q7_ITEMS[q7Idx];
  const currentQ8 = Q8_ITEMS[q8Idx];
  const currentQ9 = Q9_ITEMS[q9Idx];

  const q7AllFilled =
    q7Slots.length === currentQ7.parts.length && q7Slots.every((v) => v !== null);
  const q7UserSum = q7Slots.reduce<number>((acc, v) => acc + (v ?? 0), 0);
  const q7IsExact =
    q7AllFilled && q7Slots.every((v, idx) => v === currentQ7.parts[idx]);
  const q7Solved = q7Checked && q7IsExact;
  const q8Solved = currentQ8.blanks.every((b, idx) => q8Values[idx] === b.expected);

  const selectQ7Index = (nextIdx: number) => {
    setQ7Idx(nextIdx);
    setQ7Slots(Array(Q7_ITEMS[nextIdx].parts.length).fill(null));
    setQ7Checked(false);
    setMascot('curious');
  };

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'q7') {
      setQ7Slots([...currentQ7.parts]);
      setQ7Checked(true);
      setQ7SolvedMap((prev) => ({ ...prev, [currentQ7.letter]: true }));
      setMascot('dance');
    } else if (stage === 'q8') {
      const next: Record<number, number> = {};
      currentQ8.blanks.forEach((b, i) => {
        next[i] = b.expected;
      });
      setQ8Values(next);
      setMascot('dance');
    } else if (stage === 'q9') {
      setQ9Solved(true);
      setQ9WrongOpt(null);
      setMascot('dance');
    }
  }, [revealAnswers, stage, currentQ7, currentQ8, setMascot]);

  // Q7 Handlers: allow any pick -> Check Answer -> compare & retry
  const handleQ7Pick = (val: number) => {
    if (q7Solved || q7Slots.includes(val)) return;
    const emptyIdx = q7Slots.findIndex((v) => v === null);
    if (emptyIdx === -1) return;
    setQ7Slots((prev) => {
      const next = [...prev];
      next[emptyIdx] = val;
      return next;
    });
    setQ7Checked(false);
    setMascot('curious');
  };

  const handleQ7RemoveSlot = (slotIdx: number) => {
    if (q7Solved || q7Slots[slotIdx] === null) return;
    setQ7Slots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setQ7Checked(false);
  };

  const handleQ7Check = () => {
    if (!q7AllFilled) return;
    setQ7Checked(true);
    if (q7IsExact) {
      wonAtRef.current = Date.now();
      setQ7SolvedMap((prev) => ({ ...prev, [currentQ7.letter]: true }));
      setMascot('dance');
    } else {
      setMascot('sad');
    }
  };

  const handleQ7TryAgain = () => {
    setQ7Slots(Array(currentQ7.parts.length).fill(null));
    setQ7Checked(false);
    setMascot('curious');
  };

  const handleNextQ7 = () => {
    if (q7Idx < Q7_ITEMS.length - 1) {
      selectQ7Index(q7Idx + 1);
    } else {
      setStage('q8');
    }
  };

  // Q8 Handler: fill active blank
  const handleQ8OptionPick = (opt: number) => {
    if (q8Solved) return;
    const blank = currentQ8.blanks[q8ActiveBlank];
    if (!blank) return;

    if (opt === blank.expected) {
      const nextVals = { ...q8Values, [q8ActiveBlank]: opt };
      setQ8Values(nextVals);
      setQ8WrongOpt(null);
      setShowQ8Clue(false);

      const nextUnfilled = currentQ8.blanks.findIndex((b, idx) => nextVals[idx] !== b.expected);
      if (nextUnfilled !== -1) {
        setQ8ActiveBlank(nextUnfilled);
        setMascot('happy');
      } else {
        setMascot('dance');
      }
    } else {
      setQ8WrongOpt(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQ8WrongOpt(null), 1100);
    }
  };

  const handleNextQ8 = () => {
    if (q8Idx < Q8_ITEMS.length - 1) {
      setQ8Idx((i) => i + 1);
      setQ8Values({});
      setQ8ActiveBlank(0);
      setQ8WrongOpt(null);
      setShowQ8Clue(false);
      setMascot('curious');
    } else {
      setStage('q9');
    }
  };

  // Q9 Handler
  const handleQ9Pick = (opt: string) => {
    if (q9Solved) return;
    if (opt === currentQ9.correct) {
      setQ9Solved(true);
      setQ9WrongOpt(null);
      setShowQ9Clue(false);
      setMascot('dance');
      if (q9Idx === Q9_ITEMS.length - 1) {
        markCompleted('page-23');
      }
    } else {
      setQ9WrongOpt(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQ9WrongOpt(null), 1100);
    }
  };

  const handleNextQ9 = () => {
    if (q9Idx < Q9_ITEMS.length - 1) {
      setQ9Idx((i) => i + 1);
      setQ9Solved(false);
      setQ9WrongOpt(null);
      setShowQ9Clue(false);
      setMascot('curious');
    } else {
      markCompleted('page-23');
      setStage('complete');
    }
  };

  const handleResetAll = () => {
    setQ7Idx(0);
    setQ7Slots(Array(Q7_ITEMS[0].parts.length).fill(null));
    setQ7Checked(false);
    setQ7SolvedMap({});
    setQ8Idx(0);
    setQ8Values({});
    setQ8ActiveBlank(0);
    setQ8WrongOpt(null);
    setShowQ8Clue(false);
    setQ9Idx(0);
    setQ9Solved(false);
    setQ9WrongOpt(null);
    setShowQ9Clue(false);
    setStage('q7');
  };

  const q8CurrentSum =
    currentQ8.fixedSum +
    currentQ8.blanks.reduce((acc, b, idx) => acc + (q8Values[idx] ?? 0) * b.multiplier, 0);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (Date.now() - wonAtRef.current < 800) return;
      if (stage === 'q7') {
        handleNextQ7();
      } else if (stage === 'q8') {
        handleNextQ8();
      } else if (stage === 'q9') {
        handleNextQ9();
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('q9');
      } else if (stage === 'q9') {
        if (q9Idx > 0) {
          setQ9Idx((i) => i - 1);
          setQ9Solved(false);
          setQ9WrongOpt(null);
          setShowQ9Clue(false);
          setMascot('curious');
        } else {
          setStage('q8');
        }
      } else if (stage === 'q8') {
        if (q8Idx > 0) {
          setQ8Idx((i) => i - 1);
          setQ8Values({});
          setQ8ActiveBlank(0);
          setQ8WrongOpt(null);
          setShowQ8Clue(false);
          setMascot('curious');
        } else {
          setStage('q7');
        }
      } else if (stage === 'q7') {
        if (q7Idx > 0) {
          selectQ7Index(q7Idx - 1);
        } else {
          prevTopic();
        }
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-4 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {/* ========= PART 1: Q7 EXPANDED FORM (20 CHALLENGES) ========= */}
        {stage === 'q7' && (
          <motion.div
            key={`p23-q7-${currentQ7.letter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {/* Section Switcher + Sub-item */}
            <div className="w-full flex items-center justify-between gap-3 mb-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold whitespace-nowrap">
                <Layers size={13} />
                <span>
                  Q7 ({currentQ7.letter}) · {q7Idx + 1} / {Q7_ITEMS.length}
                </span>
              </div>

              <div data-no-tap="true" className="flex items-center gap-1">
                {(['q7', 'q8', 'q9'] as const).map((s, idx) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStage(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      stage === s
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Q{7 + idx}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick 1..20 Q7 Challenge Switcher */}
            <div
              data-no-tap="true"
              className="w-full flex flex-wrap items-center justify-center gap-1 mb-4"
            >
              {Q7_ITEMS.map((item, idx) => {
                const done = !!q7SolvedMap[item.letter];
                const active = idx === q7Idx;
                return (
                  <button
                    key={item.letter}
                    type="button"
                    onClick={() => selectQ7Index(idx)}
                    title={`Q7 (${item.letter}): ${fmt(item.num)}`}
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

            {/* NCERT Worked Example Reminder */}
            <div className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-4 tabular-nums">
              Example (a): 783 = 700 + 80 + 3
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
              Write <span className="text-blue-600 tabular-nums whitespace-nowrap">{fmt(currentQ7.num)}</span> in
              expanded form
            </h1>
            <p className="text-sm text-slate-500 mb-6">
              Tap blocks below to fill from left to right (tap a placed block to remove), then click Check Answer!
            </p>

            {/* Expanded Form Equation Card */}
            <div
              data-no-tap="true"
              className="w-full rounded-3xl bg-white border border-slate-200 shadow-xs p-5 mb-5 flex flex-wrap items-center justify-center gap-2.5"
            >
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mr-1 whitespace-nowrap">
                {fmt(currentQ7.num)} =
              </span>

              {currentQ7.parts.map((part, idx) => {
                const placedVal = q7Slots[idx] ?? null;
                const isFilled = placedVal !== null;
                const firstEmpty = q7Slots.findIndex((v) => v === null);
                const isActive = !isFilled && idx === firstEmpty;
                const isRightSlot = q7Checked && placedVal === part;
                const isWrongSlot = q7Checked && placedVal !== null && placedVal !== part;

                return (
                  <React.Fragment key={idx}>
                    <button
                      type="button"
                      disabled={!isFilled || q7Solved}
                      onClick={() => handleQ7RemoveSlot(idx)}
                      title={isFilled && !q7Solved ? 'Tap to remove block' : undefined}
                      className={`min-w-[92px] h-12 px-3 rounded-xl border-2 text-lg sm:text-xl font-extrabold tabular-nums flex items-center justify-center transition-all whitespace-nowrap ${
                        isRightSlot
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                          : isWrongSlot
                          ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer hover:bg-rose-100'
                          : isFilled
                          ? 'bg-blue-50 border-blue-400 text-blue-900 cursor-pointer hover:bg-blue-100'
                          : isActive
                          ? 'bg-blue-50/70 border-blue-400 border-dashed text-blue-600 cursor-default'
                          : 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                      }`}
                    >
                      {isFilled ? fmt(placedVal) : '?'}
                    </button>
                    {idx < currentQ7.parts.length - 1 && (
                      <span className="text-xl font-bold text-slate-400">+</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Place-Value Number Blocks Tray */}
            {!q7Solved && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 mb-5">
                {currentQ7.tray.map((num) => {
                  const alreadyPicked = q7Slots.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={alreadyPicked || q7AllFilled}
                      onClick={() => handleQ7Pick(num)}
                      className={`px-4 py-3 rounded-xl border-2 text-lg font-extrabold tabular-nums transition-colors whitespace-nowrap ${
                        alreadyPicked
                          ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                          : q7AllFilled
                          ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer shadow-2xs'
                      }`}
                    >
                      {fmt(num)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Action & Comparison Area */}
            {q7Solved ? (
              <div className="w-full flex flex-col items-center gap-3">
                <div className="w-full max-w-xl rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900 tabular-nums flex flex-col sm:flex-row items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                    <span>
                      Your Answer: {q7Slots.map((v) => fmt(v!)).join(' + ')} ={' '}
                      <span className="whitespace-nowrap">{fmt(q7UserSum)}</span>
                    </span>
                  </div>
                  <span className="hidden sm:inline text-emerald-300">|</span>
                  <span className="text-emerald-700 whitespace-nowrap">
                    Expected: {fmt(currentQ7.num)} (Exact Match!)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleNextQ7}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
                >
                  <span>{q7Idx < Q7_ITEMS.length - 1 ? 'Next' : 'Next: Question 8'}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : q7Checked && !q7IsExact ? (
              <div
                data-no-tap="true"
                className="w-full max-w-xl rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col items-center gap-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-sm tabular-nums">
                  <div className="rounded-xl bg-white border border-rose-200 px-3.5 py-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-500 mb-0.5">
                      Your Number
                    </div>
                    <div className="font-extrabold text-rose-800 text-base">
                      {q7Slots.map((v) => fmt(v!)).join(' + ')} ={' '}
                      <span className="whitespace-nowrap">{fmt(q7UserSum)}</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-emerald-200 px-3.5 py-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 mb-0.5">
                      Expected Number
                    </div>
                    <div className="font-extrabold text-emerald-800 text-base whitespace-nowrap">
                      {fmt(currentQ7.num)}
                    </div>
                  </div>
                </div>

                <p className="text-xs font-semibold text-rose-700">
                  {q7UserSum === currentQ7.num
                    ? `Total matches ${fmt(currentQ7.num)}, check the left-to-right place-value order!`
                    : `Your total (${fmt(q7UserSum)}) does not match ${fmt(currentQ7.num)} — try again!`}
                </p>

                <button
                  type="button"
                  onClick={handleQ7TryAgain}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                >
                  <RotateCcw size={14} />
                  <span>Try Again</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {q7Slots.some((v) => v !== null) && (
                  <button
                    type="button"
                    onClick={handleQ7TryAgain}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Clear</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!q7AllFilled}
                  onClick={handleQ7Check}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold cursor-pointer disabled:cursor-not-allowed shadow-xs transition-colors"
                >
                  <CheckCircle2 size={16} />
                  <span>Check Answer</span>
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* ========= PART 2: Q8 FLEXIBLE REGROUPING BLANKS ========= */}
        {stage === 'q8' && (
          <motion.div
            key={`p23-q8-${currentQ8.letter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="w-full flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (q8Idx > 0) {
                      setQ8Idx((i) => i - 1);
                      setQ8Values({});
                      setQ8ActiveBlank(0);
                      setShowQ8Clue(false);
                    } else {
                      setStage('q7');
                    }
                  }}
                  className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 border border-indigo-200 text-indigo-700">
                  Q8 ({currentQ8.letter}) · {q8Idx + 1} / {Q8_ITEMS.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQ8Clue((v) => !v)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl border text-xs font-semibold cursor-pointer ${
                    showQ8Clue
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Lightbulb size={13} className="text-amber-500" />
                  <span>Clue</span>
                </button>

                {(['q7', 'q8', 'q9'] as const).map((s, idx) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStage(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      stage === s
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Q{7 + idx}
                  </button>
                ))}
              </div>
            </div>

            {showQ8Clue && (
              <div className="w-full mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium">
                {currentQ8.clue}
              </div>
            )}

            <div className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-3 tabular-nums">
              Example (a): 983 = 90 Tens + 83 Ones (900 + 83)
            </div>

            {/* Live Balance Equation */}
            <div className="w-full rounded-3xl bg-white border border-slate-200 shadow-xs p-5 mb-5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-3">
                <span>Fill the highlighted ? box</span>
                <span className="tabular-nums text-indigo-600">
                  Live Sum: {fmt(q8CurrentSum)} / {fmt(currentQ8.total)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-lg sm:text-2xl font-bold text-slate-900">
                <span className="text-blue-600 font-extrabold tabular-nums">
                  {fmt(currentQ8.total)} =
                </span>

                {currentQ8.segments.map((seg, i) =>
                  seg.text ? (
                    <span key={i} className="tabular-nums">
                      {seg.text}
                    </span>
                  ) : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setQ8ActiveBlank(seg.blankIndex!)}
                      className={`min-w-[68px] h-11 px-3 rounded-xl border-2 font-extrabold tabular-nums transition-all cursor-pointer ${
                        q8Values[seg.blankIndex!] !== undefined
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : q8ActiveBlank === seg.blankIndex!
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-700'
                          : 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
                      }`}
                    >
                      {q8Values[seg.blankIndex!] !== undefined ? q8Values[seg.blankIndex!] : '?'}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Option Chips for Active Blank */}
            {!q8Solved ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Pick value for {currentQ8.blanks[q8ActiveBlank]?.unitLabel}:
                </p>
                <div className="grid grid-cols-4 gap-3">
                  {currentQ8.blanks[q8ActiveBlank]?.options.map((opt) => {
                    const isWrong = q8WrongOpt === opt;
                    return (
                      <motion.button
                        key={opt}
                        type="button"
                        onClick={() => handleQ8OptionPick(opt)}
                        animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        className={`min-w-[74px] py-3 px-4 rounded-xl border-2 text-xl font-extrabold tabular-nums transition-colors cursor-pointer ${
                          isWrong
                            ? 'bg-rose-50 border-rose-400 text-rose-700'
                            : 'bg-white hover:bg-indigo-50 border-slate-200 hover:border-indigo-400 text-slate-900'
                        }`}
                      >
                        {opt}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold tabular-nums">
                  <CheckCircle2 size={18} className="text-emerald-600" />
                  <span>{currentQ8.explanation}</span>
                </div>

                <button
                  type="button"
                  onClick={handleNextQ8}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                >
                  <span>{q8Idx < Q8_ITEMS.length - 1 ? 'Next' : 'Next: Question 9'}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* ========= PART 3: Q9 RUPEE NOTES & THOUSANDS ========= */}
        {stage === 'q9' && (
          <motion.div
            key={`p23-q9-${currentQ9.letter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="w-full flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (q9Idx > 0) {
                      setQ9Idx((i) => i - 1);
                      setQ9Solved(false);
                      setQ9WrongOpt(null);
                      setShowQ9Clue(false);
                    } else {
                      setStage('q8');
                    }
                  }}
                  className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                  <Banknote size={14} />
                  Q9 ({currentQ9.letter}) · {q9Idx + 1} / {Q9_ITEMS.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQ9Clue((v) => !v)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl border text-xs font-semibold cursor-pointer ${
                    showQ9Clue
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Lightbulb size={13} className="text-amber-500" />
                  <span>Clue</span>
                </button>

                {(['q7', 'q8', 'q9'] as const).map((s, idx) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStage(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      stage === s
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Q{7 + idx}
                  </button>
                ))}
              </div>
            </div>

            {showQ9Clue && (
              <div className="w-full mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium">
                {currentQ9.clue}
              </div>
            )}

            <div className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-4 tabular-nums">
              Example (a): ₹10 notes in ₹7,934 = 793 (since 793 × ₹10 = ₹7,930)
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-6 tabular-nums text-balance">
              {currentQ9.question}
            </h1>

            <div className="w-full max-w-lg grid grid-cols-2 gap-3 mb-5">
              {currentQ9.options.map((opt) => {
                const isCorrect = opt === currentQ9.correct;
                const isWrong = q9WrongOpt === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={q9Solved}
                    onClick={() => handleQ9Pick(opt)}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    className={`px-5 py-4 rounded-2xl border-2 text-2xl sm:text-3xl font-extrabold tabular-nums transition-colors ${
                      q9Solved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : q9Solved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[60px] flex items-center justify-center">
              {q9WrongOpt && !q9Solved && (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                  <XCircle size={17} />
                  <span>Try again! Tap Clue above if you need a hint.</span>
                </div>
              )}

              {q9Solved && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold tabular-nums">
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    <span>{currentQ9.note}</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQ9}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    <span>{q9Idx < Q9_ITEMS.length - 1 ? 'Next' : 'Finish'}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ========= FINAL SUMMARY ========= */}
        {stage === 'complete' && (
          <motion.div
            key="p23-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
              Questions 7, 8 &amp; 9 <span className="text-emerald-600">Mastered</span>!
            </h1>

            <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left space-y-2 text-xs sm:text-sm text-slate-700 mb-6 tabular-nums">
              <div className="flex items-start gap-2">
                <Sparkles size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Q7 Expanded Form:</strong> Break numbers cleanly into Ten-Thousands,
                  Thousands, Hundreds, Tens, and Ones.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Layers size={16} className="text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Q8 Regrouping:</strong> 1 Thousand = 10 Hundreds, 1 Ten = 10 Ones — the
                  total stays the same!
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Banknote size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Q9 Rupee Notes:</strong> Count complete groups of 10, 100, 1,000, and 500
                  (two ₹500 notes per 1,000!).
                </span>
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
    </div>
  );
};
