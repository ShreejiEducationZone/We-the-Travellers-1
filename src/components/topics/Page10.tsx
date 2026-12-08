import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Lightbulb, Eye, RotateCcw, ArrowRight, Play } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page10Stage = 'intro' | 'play' | 'complete';

interface Challenge {
  id: string;
  taskNum: number;
  original: string;
  goalText: string;
  clue: string;
  answerExplanation: string;
  validator: (digits: string[]) => boolean;
}

const bestOneSwap = (original: string, mode: 'min' | 'max'): number => {
  const arr = original.split('');
  let best = mode === 'min' ? Infinity : -Infinity;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const copy = [...arr];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      const n = parseInt(copy.join(''), 10);
      best = mode === 'min' ? Math.min(best, n) : Math.max(best, n);
    }
  }
  return best;
};

const CHALLENGES: Challenge[] = [
  // 2-Digit (10s)
  {
    id: 't1',
    taskNum: 1,
    original: '37',
    goalText: 'Swap two digits (only 1 time) of 37 to make a larger number.',
    clue: 'Put the bigger digit (7) in the Tens place.',
    answerExplanation: 'Swap 3 and 7 once to get 73.',
    validator: (digits) => parseInt(digits.join(''), 10) > 37,
  },
  {
    id: 't2',
    taskNum: 2,
    original: '82',
    goalText: 'Swap two digits (only 1 time) of 82 to make a smaller number.',
    clue: 'Put the smaller digit (2) in the Tens place.',
    answerExplanation: 'Swap 8 and 2 once to get 28.',
    validator: (digits) => parseInt(digits.join(''), 10) < 82,
  },
  {
    id: 't3',
    taskNum: 3,
    original: '49',
    goalText: 'Swap two digits (only 1 time) of 49 to make the largest possible number.',
    clue: 'Move 9 to the Tens place.',
    answerExplanation: 'Swap 4 and 9 once to get 94.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('49', 'max'),
  },
  // 3-Digit (100s)
  {
    id: 'h1',
    taskNum: 4,
    original: '385',
    goalText: 'Swap two digits (only 1 time) of 385 to make the largest possible number.',
    clue: 'Put the largest digit (8) in the Hundreds place.',
    answerExplanation: 'Swap 3 and 8 once to get 835.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('385', 'max'),
  },
  {
    id: 'h2',
    taskNum: 5,
    original: '619',
    goalText: 'Swap two digits (only 1 time) of 619 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Hundreds place.',
    answerExplanation: 'Swap 6 and 1 once to get 169.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('619', 'min'),
  },
  {
    id: 'h3',
    taskNum: 6,
    original: '472',
    goalText: 'Swap two digits (only 1 time) of 472 to make a number between 700 and 750.',
    clue: 'Put 7 in the Hundreds place so it becomes 742.',
    answerExplanation: 'Swap 4 and 7 once to get 742.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 700 && num <= 750;
    },
  },
  {
    id: 'h4',
    taskNum: 7,
    original: '528',
    goalText: 'Swap two digits (only 1 time) of 528 to make the smallest possible number.',
    clue: 'Move 2 to the Hundreds place.',
    answerExplanation: 'Swap 5 and 2 once to get 258.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('528', 'min'),
  },
  // 4-Digit (1,000s)
  {
    id: 'a',
    taskNum: 8,
    original: '1478',
    goalText: 'Swap two digits (only 1 time) of 1,478 to make a number larger than 5,500.',
    clue: 'To make a number larger than 5,500, the first digit must be 7 or 8.',
    answerExplanation: 'Swap 1 and 7 once to get 7,418 (or swap 1 and 8 to get 8,471).',
    validator: (digits) => parseInt(digits.join(''), 10) > 5500,
  },
  {
    id: 'th1',
    taskNum: 9,
    original: '5291',
    goalText: 'Swap two digits (only 1 time) of 5,291 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Thousands place.',
    answerExplanation: 'Swap 5 and 1 once to get 1,295.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('5291', 'min'),
  },
  {
    id: 'th2',
    taskNum: 10,
    original: '3649',
    goalText: 'Swap two digits (only 1 time) of 3,649 to make the largest possible number.',
    clue: 'Put the largest digit (9) in the Thousands place.',
    answerExplanation: 'Swap 3 and 9 once to get 9,643.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('3649', 'max'),
  },
  {
    id: 'th3',
    taskNum: 11,
    original: '4083',
    goalText: 'Swap two digits (only 1 time) of 4,083 to make a number between 8,000 and 8,500.',
    clue: 'Move 8 into the Thousands place at the front.',
    answerExplanation: 'Swap 4 and 8 once to get 8,043.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 8000 && num <= 8500;
    },
  },
  {
    id: 'th4',
    taskNum: 12,
    original: '7319',
    goalText: 'Swap two digits (only 1 time) of 7,319 to make the smallest possible number.',
    clue: 'Put the smallest digit (1) in the Thousands place.',
    answerExplanation: 'Swap 7 and 1 once to get 1,379.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('7319', 'min'),
  },
  // 5-Digit (10,000s / TTh)
  {
    id: 'b1',
    taskNum: 13,
    original: '10593',
    goalText: 'Swap two digits (only 1 time) of 10,593 to make a number between 11,000 and 15,000.',
    clue: 'Look for a swap that puts 3 in the Thousands place (13,590).',
    answerExplanation: 'Swapping 0 and 3 once gives 13,590.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 11000 && num <= 15000;
    },
  },
  {
    id: 'b2',
    taskNum: 14,
    original: '10593',
    goalText: 'Swap two digits (only 1 time) of 10,593 to make a number more than 35,000.',
    clue: 'Put 5 or 9 in the Ten Thousands place.',
    answerExplanation: 'Swapping 1 and 5 once gives 50,193 (or swap 1 and 9 to get 90,513).',
    validator: (digits) => parseInt(digits.join(''), 10) > 35000,
  },
  {
    id: 'c1',
    taskNum: 15,
    original: '48247',
    goalText: 'Swap two digits (only 1 time) of 48,247 to make the smallest possible number.',
    clue: 'Put the smallest digit (2) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 2 once gives 28,447.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('48247', 'min'),
  },
  {
    id: 'c2',
    taskNum: 16,
    original: '48247',
    goalText: 'Swap two digits (only 1 time) of 48,247 to make the largest possible number.',
    clue: 'Put the largest digit (8) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 8 once gives 84,247.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('48247', 'max'),
  },
  {
    id: 'tth1',
    taskNum: 17,
    original: '63185',
    goalText: 'Swap two digits (only 1 time) of 63,185 to make the smallest possible number.',
    clue: 'Move the smallest digit (1) to the Ten Thousands place.',
    answerExplanation: 'Swapping 6 and 1 once gives 13,685.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('63185', 'min'),
  },
  {
    id: 'tth2',
    taskNum: 18,
    original: '35294',
    goalText: 'Swap two digits (only 1 time) of 35,294 to make the largest possible number.',
    clue: 'Move the largest digit (9) to the Ten Thousands place.',
    answerExplanation: 'Swapping 3 and 9 once gives 95,234.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('35294', 'max'),
  },
  {
    id: 'tth3',
    taskNum: 19,
    original: '20764',
    goalText: 'Swap two digits (only 1 time) of 20,764 to make a number between 40,000 and 65,000.',
    clue: 'Swap 2 with 4 or 6 at the Ten Thousands place.',
    answerExplanation: 'Swapping 2 and 4 gives 40,762 (or 2 and 6 gives 60,724).',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 40000 && num <= 65000;
    },
  },
  {
    id: 'tth4',
    taskNum: 20,
    original: '59138',
    goalText: 'Swap two digits (only 1 time) of 59,138 to make the smallest possible number.',
    clue: 'Move the smallest digit (1) into the Ten Thousands place.',
    answerExplanation: 'Swapping 5 and 1 once gives 19,538.',
    validator: (digits) => parseInt(digits.join(''), 10) === bestOneSwap('59138', 'min'),
  },
];

const fmtNum = (str: string) => {
  const n = parseInt(str, 10);
  if (isNaN(n)) return str;
  return n.toLocaleString('en-IN');
};

const PLACE_LABELS_ALL = ['Ten Thousands', 'Thousands', 'Hundreds', 'Tens', 'Ones'];
const PLACE_CODES_ALL = ['10,000s', '1,000s', '100s', '10s', '1s'];
const getPlaceLabels = (len: number) => PLACE_LABELS_ALL.slice(5 - len);
const getPlaceCodes = (len: number) => PLACE_CODES_ALL.slice(5 - len);
const CARD_COLORS = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-purple-50 border-purple-200 text-purple-900',
];

interface ActiveDrag {
  sourceIndex: number;
  digit: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

export const Page10: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page10Stage>('intro');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const activeChallenge = CHALLENGES[currentIndex];

  const [digits, setDigits] = useState<string[]>(activeChallenge.original.split(''));
  const [swapCount, setSwapCount] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const cardRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const solvedAtRef = useRef<number>(0);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    setDigits(activeChallenge.original.split(''));
    setSwapCount(0);
    setSelectedIndex(null);
    setActiveDrag(null);
    setHoverIndex(null);
    setShowClue(false);
    setShowAnswer(false);
  }, [currentIndex, activeChallenge]);

  useEffect(() => {
    if (revealAnswers) {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-10');
    }
  }, [stage, markCompleted]);

  const isCurrentSolved = !!solvedMap[activeChallenge.id];
  const isModified = swapCount > 0;
  const isLockedWrong = swapCount >= 1 && !isCurrentSolved;

  const handleResetTask = useCallback(() => {
    setDigits(activeChallenge.original.split(''));
    setSwapCount(0);
    setSelectedIndex(null);
    setActiveDrag(null);
    setHoverIndex(null);
    setSolvedMap((m) => {
      if (!m[activeChallenge.id]) return m;
      const copy = { ...m };
      delete copy[activeChallenge.id];
      return copy;
    });
  }, [activeChallenge]);

  // Swap any two digit positions (strictly 1 swap allowed!) and check condition
  const performSwap = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (fromIdx === toIdx || solvedMap[activeChallenge.id] || swapCount >= 1) return;

      const nextDigits = [...digits];
      const temp = nextDigits[fromIdx];
      nextDigits[fromIdx] = nextDigits[toIdx];
      nextDigits[toIdx] = temp;

      setDigits(nextDigits);
      setSwapCount(1);
      setSelectedIndex(null);

      if (activeChallenge.validator(nextDigits)) {
        solvedAtRef.current = Date.now();
        setSolvedMap((m) => ({ ...m, [activeChallenge.id]: true }));
      }
    },
    [activeChallenge, solvedMap, swapCount, digits]
  );

  // Find which digit card is underneath the pointer coordinates
  const findCardAtPoint = useCallback(
    (clientX: number, clientY: number, ignoreIdx: number): number | null => {
      let bestIdx: number | null = null;
      let bestDist = Infinity;

      for (let i = 0; i < digits.length; i++) {
        if (i === ignoreIdx) continue;
        const el = cardRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        // Generous hit area around each card for effortless drag-and-drop
        const pad = 14;
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dist = Math.hypot(clientX - cx, clientY - cy);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }
      }
      return bestIdx;
    },
    [digits.length]
  );

  const handleCardPointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (isCurrentSolved || isLockedWrong) return;
    e.preventDefault();
    setActiveDrag({
      sourceIndex: idx,
      digit: digits[idx],
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
    setHoverIndex(null);
  };

  useEffect(() => {
    if (!activeDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const hasMoved = activeDrag.hasMoved || dist > 6;

      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved,
            }
          : null
      );

      if (hasMoved) {
        const target = findCardAtPoint(e.clientX, e.clientY, activeDrag.sourceIndex);
        setHoverIndex(target);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const didDrag = activeDrag.hasMoved || dist > 6;

      if (didDrag) {
        const target = findCardAtPoint(e.clientX, e.clientY, activeDrag.sourceIndex);
        if (target !== null && target !== activeDrag.sourceIndex) {
          performSwap(activeDrag.sourceIndex, target);
        }
      } else {
        // Quick tap fallback: tap 1st card to select, tap 2nd card to swap
        const tappedIdx = activeDrag.sourceIndex;
        if (selectedIndex === null) {
          setSelectedIndex(tappedIdx);
        } else if (selectedIndex === tappedIdx) {
          setSelectedIndex(null);
        } else {
          performSwap(selectedIndex, tappedIdx);
        }
      }

      setActiveDrag(null);
      setHoverIndex(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeDrag, findCardAtPoint, performSwap, selectedIndex]);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('play');
      } else if (stage === 'play') {
        // Prevent accidental immediate advance right after releasing a drag/tap swap
        if (Date.now() - solvedAtRef.current < 800) return;
        if (currentIndex < CHALLENGES.length - 1) {
          setCurrentIndex((i) => i + 1);
        } else {
          setStage('complete');
        }
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        if (currentIndex > 0) {
          setCurrentIndex((i) => i - 1);
        } else {
          setStage('intro');
        }
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="flex-1 w-full h-full overflow-y-auto bg-gradient-to-b from-sky-50/60 to-blue-50/40 px-4 sm:px-8 py-6 flex flex-col items-center justify-center select-none"
    >
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-6">
        <AnimatePresence mode="wait">
          {/* ================= INTRO STAGE ================= */}
          {stage === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center text-center px-4"
            >
              <div className="mb-4">
                <Mascot3D mood="wave" width={130} height={138} />
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-4">
                Are you ready for the <span className="text-blue-600">Digit Swap</span> game?
              </h1>

              <button
                type="button"
                onClick={() => setStage('play')}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base transition-colors cursor-pointer shadow-sm"
              >
                <Play size={18} />
                <span>Let&apos;s Start</span>
              </button>
            </motion.div>
          )}

          {/* ================= PLAY STAGE ================= */}
          {stage === 'play' && (
            <motion.div
              key="play"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center gap-6"
            >
              {/* TOP CLUE & ANSWER CONTROLS */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                    Task {activeChallenge.taskNum} of {CHALLENGES.length}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${
                      isCurrentSolved
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : swapCount >= 1
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-blue-50 border-blue-200 text-blue-700'
                    }`}
                  >
                    Swaps: {swapCount} / 1
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClue((v) => !v);
                      setShowAnswer(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showClue
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Lightbulb size={14} className="text-amber-500" />
                    <span>Clue</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer((v) => !v);
                      setShowClue(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showAnswer
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Eye size={14} className="text-emerald-600" />
                    <span>Answer</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isModified && !isCurrentSolved}
                    onClick={handleResetTask}
                    title="Reset digits to original"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* QUICK TASK SWITCHER (1..20) */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full flex flex-wrap items-center justify-center gap-1"
              >
                {CHALLENGES.map((ch, idx) => {
                  const done = !!solvedMap[ch.id];
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-6 h-6 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                      title={`Task ${ch.taskNum}: ${ch.original}`}
                    >
                      {ch.taskNum}
                    </button>
                  );
                })}
              </div>

              {/* Clue / Answer Banners */}
              <AnimatePresence mode="wait">
                {showClue && (
                  <motion.div
                    key={`clue-${activeChallenge.id}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="w-full px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium flex items-start gap-2"
                  >
                    <Lightbulb size={15} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>{activeChallenge.clue}</span>
                  </motion.div>
                )}
                {showAnswer && (
                  <motion.div
                    key={`ans-${activeChallenge.id}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="w-full px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs sm:text-sm font-medium flex items-start gap-2"
                  >
                    <Eye size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>{activeChallenge.answerExplanation}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* TASK GOAL STATEMENT */}
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 text-center leading-snug">
                {activeChallenge.goalText}
              </h2>

              {/* DRAG-AND-DROP (OR TAP) DIGIT CARDS */}
              <div data-no-tap="true" className="flex flex-col items-center gap-3 my-4">
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                  {digits.map((digit, idx) => {
                    const isSelected = selectedIndex === idx;
                    const isDraggingThis =
                      activeDrag?.hasMoved && activeDrag.sourceIndex === idx;
                    const isDropTarget =
                      activeDrag?.hasMoved &&
                      hoverIndex === idx &&
                      activeDrag.sourceIndex !== idx;
                    const placeLabels = getPlaceLabels(digits.length);
                    const placeCodes = getPlaceCodes(digits.length);
                    const colorStyle = CARD_COLORS[idx % CARD_COLORS.length];

                    return (
                      <div key={idx} className="flex flex-col items-center">
                        <span className="text-[11px] font-semibold text-slate-500 mb-1 whitespace-nowrap">
                          {placeCodes[idx]}
                        </span>
                        <button
                          ref={(el) => {
                            cardRefs.current[idx] = el;
                          }}
                          type="button"
                          disabled={isCurrentSolved || isLockedWrong}
                          onPointerDown={(e) => handleCardPointerDown(e, idx)}
                          style={{ touchAction: 'none' }}
                          className={`w-16 h-20 sm:w-20 sm:h-24 rounded-2xl border-2 border-b-4 flex items-center justify-center text-3xl sm:text-4xl font-bold tabular-nums transition-colors ${
                            isCurrentSolved
                              ? 'bg-emerald-50 border-emerald-500 border-b-emerald-600 text-emerald-900 cursor-default'
                              : isDropTarget
                              ? 'bg-blue-100 border-dashed border-blue-600 border-b-blue-600 text-blue-900 ring-2 ring-blue-300'
                              : isSelected
                              ? 'bg-indigo-50 border-indigo-500 border-b-indigo-600 text-indigo-900 ring-2 ring-indigo-300 cursor-grab'
                              : `${colorStyle} hover:border-blue-400 cursor-grab active:cursor-grabbing`
                          } ${isDraggingThis ? 'opacity-30' : 'opacity-100'}`}
                        >
                          {digit}
                        </button>
                        <span className="text-[11px] font-medium text-slate-600 mt-1.5">
                          {placeLabels[idx]}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* CURRENT VALUE PREVIEW */}
                <div className="mt-3 flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-500">Current Value:</span>
                  <span className="text-2xl font-black text-slate-900 tabular-nums">
                    {fmtNum(digits.join(''))}
                  </span>
                </div>

                {(isLockedWrong || (isModified && !isCurrentSolved)) && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold text-center"
                  >
                    <span>
                      You swapped <span className="whitespace-nowrap font-bold">1 time</span> to get{' '}
                      <span className="whitespace-nowrap font-bold">{fmtNum(digits.join(''))}</span> — that doesn&apos;t meet the goal! Only{' '}
                      <span className="whitespace-nowrap font-bold">1 swap</span> is allowed.
                    </span>
                    <button
                      type="button"
                      onClick={handleResetTask}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 font-bold cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw size={12} />
                      <span>Reset &amp; Try Again</span>
                    </button>
                  </div>
                )}
              </div>

              {/* SUCCESS BANNER OR NEXT TASK BUTTON */}
              <AnimatePresence>
                {isCurrentSolved && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-center sm:text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                      <p className="text-sm sm:text-base font-bold text-emerald-950 tabular-nums">
                        Correct! Number is now{' '}
                        <span className="text-blue-700">{fmtNum(digits.join(''))}</span>.
                      </p>
                    </div>

                    {currentIndex < CHALLENGES.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((i) => i + 1)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer shrink-0 mx-auto sm:mx-0"
                      >
                        <span>Next Task</span>
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStage('complete')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer shrink-0 mx-auto sm:mx-0"
                      >
                        <span>Finish Game</span>
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* ================= COMPLETE STAGE ================= */}
          {stage === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full flex flex-col items-center text-center px-4"
            >
              <div className="mb-4">
                <Mascot3D mood="dance" width={144} height={152} />
              </div>

              <h2 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3">
                Amazing! You mastered <span className="text-blue-600">Digit Swap</span>!
              </h2>

              <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md">
                You successfully completed all <span className="whitespace-nowrap">20 digit-interchanging</span> tasks (<span className="whitespace-nowrap">10s to 10,000s</span>)!
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStage('intro');
                    setCurrentIndex(0);
                    setSolvedMap({});
                    setSwapCount(0);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-sky-200 hover:border-sky-300 font-medium text-sm transition-colors cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Play Again</span>
                </button>

                <button
                  type="button"
                  onClick={nextTopic}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <span>Next: Nearest 10s, 100s &amp; 1,000s</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FLOATING DRAG DIGIT CARD OVERLAY */}
      {activeDrag && activeDrag.hasMoved && (
        <div
          style={{
            position: 'fixed',
            left: activeDrag.currentX,
            top: activeDrag.currentY,
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
          }}
          className="pointer-events-none w-16 h-20 sm:w-20 sm:h-24 rounded-2xl border-2 border-blue-500 border-b-4 border-b-blue-600 bg-white text-blue-950 font-bold text-3xl sm:text-4xl tabular-nums shadow-lg flex items-center justify-center"
        >
          {activeDrag.digit}
        </div>
      )}
    </div>
  );
};
