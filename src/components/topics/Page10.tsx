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

const CHALLENGES: Challenge[] = [
  {
    id: 'a',
    taskNum: 1,
    original: '1478',
    goalText: 'Interchange any two digits in 1,478 to make a number larger than 5,500.',
    clue: 'To make a number larger than 5,500, the first digit must be 7 or 8.',
    answerExplanation: 'Swap 1 and 7 to get 7,418 (or swap 1 and 8 to get 8,471).',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num > 5500;
    },
  },
  {
    id: 'b1',
    taskNum: 2,
    original: '10593',
    goalText: 'Interchange two digits of 10,593 to make a number between 11,000 and 15,000.',
    clue: 'Look for a swap that puts 3 in the Thousands place (13,059).',
    answerExplanation: 'Swapping 0 and 3 gives 13,059.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num >= 11000 && num <= 15000;
    },
  },
  {
    id: 'b2',
    taskNum: 3,
    original: '10593',
    goalText: 'Interchange two digits of 10,593 to make a number more than 35,000.',
    clue: 'Put the largest available digit (5) in the Ten Thousands place.',
    answerExplanation: 'Swapping 1 and 5 gives 50,193.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num > 35000;
    },
  },
  {
    id: 'c1',
    taskNum: 4,
    original: '48247',
    goalText: 'Interchange two digits of 48,247 to make a number as small as possible.',
    clue: 'Put the smallest available digit (2) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 2 gives 28,447.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num === 28447;
    },
  },
  {
    id: 'c2',
    taskNum: 5,
    original: '48247',
    goalText: 'Interchange two digits of 48,247 to make a number as big as possible.',
    clue: 'Put the largest available digit (8) in the Ten Thousands place at the front.',
    answerExplanation: 'Swapping 4 and 8 gives 84,247.',
    validator: (digits) => {
      const num = parseInt(digits.join(''), 10);
      return num === 84247;
    },
  },
];

const fmtNum = (str: string) => {
  const n = parseInt(str, 10);
  if (isNaN(n)) return str;
  return n.toLocaleString('en-IN');
};

const PLACE_LABELS_4 = ['Thousands', 'Hundreds', 'Tens', 'Ones'];
const PLACE_LABELS_5 = ['Ten Thousands', 'Thousands', 'Hundreds', 'Tens', 'Ones'];
const PLACE_CODES_4 = ['1,000s', '100s', '10s', '1s'];
const PLACE_CODES_5 = ['10,000s', '1,000s', '100s', '10s', '1s'];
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
  const isModified = digits.join('') !== activeChallenge.original;

  const handleResetTask = useCallback(() => {
    setDigits(activeChallenge.original.split(''));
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

  // Swap any two digit positions and check if the challenge condition is met
  const performSwap = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (fromIdx === toIdx || solvedMap[activeChallenge.id]) return;

      setDigits((prev) => {
        const nextDigits = [...prev];
        const temp = nextDigits[fromIdx];
        nextDigits[fromIdx] = nextDigits[toIdx];
        nextDigits[toIdx] = temp;

        if (activeChallenge.validator(nextDigits)) {
          solvedAtRef.current = Date.now();
          setSolvedMap((m) => ({ ...m, [activeChallenge.id]: true }));
        }
        return nextDigits;
      });
      setSelectedIndex(null);
    },
    [activeChallenge, solvedMap]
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
    if (isCurrentSolved) return;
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
      } else if (stage === 'play' && isCurrentSolved) {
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
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-700">
                  Task {activeChallenge.taskNum} of {CHALLENGES.length}
                </span>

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
                    const placeLabels = digits.length === 5 ? PLACE_LABELS_5 : PLACE_LABELS_4;
                    const placeCodes = digits.length === 5 ? PLACE_CODES_5 : PLACE_CODES_4;
                    const colorStyle = CARD_COLORS[idx % CARD_COLORS.length];

                    return (
                      <div key={idx} className="flex flex-col items-center">
                        <span className="text-[11px] font-semibold text-slate-500 mb-1">
                          {placeCodes[idx]}
                        </span>
                        <button
                          ref={(el) => {
                            cardRefs.current[idx] = el;
                          }}
                          type="button"
                          disabled={isCurrentSolved}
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

                {isModified && !isCurrentSolved && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                    <span>Not quite yet! Try swapping again or</span>
                    <button
                      type="button"
                      onClick={handleResetTask}
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-bold cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Reset</span>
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
                You successfully completed all 5 NCERT digit-interchanging tasks!
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStage('intro');
                    setCurrentIndex(0);
                    setSolvedMap({});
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
