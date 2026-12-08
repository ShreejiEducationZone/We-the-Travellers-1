import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  Info,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page20Stage = 'learn-pick' | 'learn-swap' | 'learn-subtract' | 'play';
type PlayPhase = 'pick' | 'swapping' | 'subtract' | 'won';

interface ChainStep {
  dHigh: number;
  dLow: number;
  big: number;
  small: number;
  diff: number;
}

interface ActiveDrag {
  digit: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const buildChain = (aInput: number, bInput: number): ChainStep[] => {
  const steps: ChainStep[] = [];
  let d1 = aInput;
  let d2 = bInput;

  for (let i = 0; i < 8; i++) {
    const dHigh = Math.max(d1, d2);
    const dLow = Math.min(d1, d2);
    const big = dHigh * 10 + dLow;
    const small = dLow * 10 + dHigh;
    const diff = big - small;
    steps.push({ dHigh, dLow, big, small, diff });
    if (diff < 10) break;
    d1 = Math.floor(diff / 10);
    d2 = diff % 10;
  }
  return steps;
};

export const Page20: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page20Stage>('learn-pick');
  const [showInfo, setShowInfo] = useState<boolean>(false);

  // --- GUIDED LEARN STEPS (Steps 1-3) ---
  const [learnDigits, setLearnDigits] = useState<number[]>([]);
  const learnChain =
    learnDigits.length === 2 ? buildChain(learnDigits[0], learnDigits[1]) : buildChain(4, 5);
  const learnFirst = learnChain[0];

  // --- PLAY MODE (DRAG & DROP TRAY + SWAP ANIMATION + SUBTRACT) ---
  const [slots, setSlots] = useState<[number | null, number | null]>([null, null]);
  const [playPhase, setPlayPhase] = useState<PlayPhase>('pick');
  const [playChain, setPlayChain] = useState<ChainStep[]>([]);
  const [playStepIdx, setPlayStepIdx] = useState<number>(0);
  const [diffShown, setDiffShown] = useState<boolean>(false);
  const [duplicateToast, setDuplicateToast] = useState<boolean>(false);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverSlot, setHoverSlot] = useState<0 | 1 | null>(null);

  const slotRefs = [useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null)];
  const swapTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearTimers]);

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play' && playChain.length > 0) {
      setPlayPhase('won');
      setPlayStepIdx(playChain.length - 1);
      setDiffShown(true);
      markCompleted('page-20');
    }
  }, [revealAnswers, stage, playChain.length, markCompleted]);

  // Guided Step 1 digit toggle
  const handleLearnDigitPick = (d: number) => {
    if (learnDigits.includes(d)) {
      setLearnDigits((prev) => prev.filter((x) => x !== d));
      return;
    }
    if (learnDigits.length < 2) {
      setLearnDigits((prev) => [...prev, d]);
    } else {
      setLearnDigits([learnDigits[1], d]);
    }
  };

  // Start animated swap when 2 different digits land in slots
  const triggerPlayWithDigits = useCallback(
    (d0: number, d1: number) => {
      clearTimers();
      const chain = buildChain(d0, d1);
      setPlayChain(chain);
      setPlayStepIdx(0);
      setDiffShown(false);
      setPlayPhase('swapping');

      swapTimerRef.current = window.setTimeout(() => {
        setPlayPhase('subtract');
      }, 950);
    },
    [clearTimers]
  );

  const placeDigitInSlot = useCallback(
    (digit: number, targetSlot?: 0 | 1) => {
      if (playPhase !== 'pick') return;

      const idx: 0 | 1 =
        targetSlot !== undefined ? targetSlot : slots[0] === null ? 0 : slots[1] === null ? 1 : 1;
      const otherIdx: 0 | 1 = idx === 0 ? 1 : 0;

      if (slots[otherIdx] === digit) {
        setDuplicateToast(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setDuplicateToast(false), 1500);
        return;
      }

      const nextSlots: [number | null, number | null] = [...slots];
      nextSlots[idx] = digit;
      setSlots(nextSlots);

      if (nextSlots[0] !== null && nextSlots[1] !== null) {
        triggerPlayWithDigits(nextSlots[0], nextSlots[1]);
      }
    },
    [playPhase, slots, triggerPlayWithDigits]
  );

  // Pointer drag detection over Slot 0 / Slot 1
  const findSlotAtPoint = useCallback((x: number, y: number): 0 | 1 | null => {
    const pad = 20;
    for (const idx of [0, 1] as const) {
      const el = slotRefs[idx].current;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        x >= rect.left - pad &&
        x <= rect.right + pad &&
        y >= rect.top - pad &&
        y <= rect.bottom + pad
      ) {
        return idx;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!activeDrag) return;

    const handleMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const moved = activeDrag.hasMoved || dist > 6;
      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved: moved,
            }
          : null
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
          placeDigitInSlot(activeDrag.digit, hitSlot);
        }
      } else {
        // Quick tap fallback places into next empty box
        placeDigitInSlot(activeDrag.digit);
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
  }, [activeDrag, findSlotAtPoint, placeDigitInSlot]);

  const handlePlaySubtract = () => {
    if (playPhase !== 'subtract' || diffShown) return;
    setDiffShown(true);
    if (playStepIdx === playChain.length - 1) {
      setPlayPhase('won');
      markCompleted('page-20');
      setMascot('dance');
    }
  };

  const handlePlayNextStep = () => {
    if (playStepIdx >= playChain.length - 1) return;
    const nextIdx = playStepIdx + 1;
    setPlayStepIdx(nextIdx);
    setDiffShown(false);
    setPlayPhase('swapping');
    if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    swapTimerRef.current = window.setTimeout(() => {
      setPlayPhase('subtract');
    }, 850);
  };

  const handleRestartPlay = () => {
    clearTimers();
    setSlots([null, null]);
    setPlayChain([]);
    setPlayStepIdx(0);
    setDiffShown(false);
    setDuplicateToast(false);
    setPlayPhase('pick');
  };

  const handleFullRestart = () => {
    handleRestartPlay();
    setLearnDigits([]);
    setStage('learn-pick');
  };

  const currentPlayStep = playChain[playStepIdx];

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'learn-pick' && learnDigits.length === 2) {
        setStage('learn-swap');
      } else if (stage === 'learn-swap') {
        setStage('learn-subtract');
      } else if (stage === 'learn-subtract') {
        handleRestartPlay();
        setStage('play');
      } else if (stage === 'play' && playPhase === 'won') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'play') {
        clearTimers();
        setStage('learn-subtract');
      } else if (stage === 'learn-subtract') {
        setStage('learn-swap');
      } else if (stage === 'learn-swap') {
        setStage('learn-pick');
      } else if (stage === 'learn-pick') {
        prevTopic();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-between relative select-none overflow-hidden px-4 sm:px-8 py-4"
    >
      {/* TOP BAR (ALWAYS CLEAN + RESTART IN CORNER) */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700">
            {stage === 'play' ? 'Play · Drag & Drop' : "Learn · Mira's Magic 9"}
          </span>
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            title="How it works"
            className="w-7 h-7 rounded-full bg-white hover:bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center cursor-pointer"
          >
            <Info size={14} />
          </button>
        </div>

        {/* Corner Restart Option */}
        <button
          type="button"
          onClick={stage === 'play' ? handleRestartPlay : handleFullRestart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs"
        >
          <RotateCcw size={13} />
          <span>Restart</span>
        </button>
      </div>

      {/* CENTER CONTENT */}
      <div className="flex-1 w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-0">
        <AnimatePresence mode="wait">
          {/* ========= LEARN STEP 1: PICK ANY 2 DIGITS ========= */}
          {stage === 'learn-pick' && (
            <motion.div
              key="learn-pick"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="w-full max-w-2xl flex flex-col items-center text-center"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
                Step 1 of 3
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
                Take any <span className="text-blue-600 whitespace-nowrap">2 different digits</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-500 mb-6">
                Tap any 2 digits below (for example: 4 and 5)
              </p>

              {/* Selected 2 Digit Preview */}
              <div className="flex items-center gap-4 mb-6">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-extrabold tabular-nums transition-all ${
                      learnDigits[idx] !== undefined
                        ? idx === 0
                          ? 'bg-blue-50 border-blue-400 text-blue-700'
                          : 'bg-amber-50 border-amber-400 text-amber-700'
                        : 'bg-white border-dashed border-slate-300 text-slate-300'
                    }`}
                  >
                    {learnDigits[idx] ?? '?'}
                  </div>
                ))}
              </div>

              {/* Digit Buttons 1..9 */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 mb-7">
                {DIGITS.map((d) => {
                  const selected = learnDigits.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleLearnDigitPick(d)}
                      className={`w-12 h-12 rounded-2xl border-2 text-xl font-extrabold tabular-nums transition-all cursor-pointer ${
                        selected
                          ? 'bg-blue-600 border-blue-700 text-white scale-105 shadow-xs'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-800'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={learnDigits.length < 2}
                onClick={() => setStage('learn-swap')}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold text-base transition-colors cursor-pointer disabled:cursor-default shadow-sm"
              >
                <span>Next: Swap Digits</span>
                <ArrowRight size={17} />
              </button>
            </motion.div>
          )}

          {/* ========= LEARN STEP 2: SWAP THE DIGITS ========= */}
          {stage === 'learn-swap' && (
            <motion.div
              key="learn-swap"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="w-full max-w-2xl flex flex-col items-center text-center"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
                Step 2 of 3
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
                Now <span className="text-indigo-600">swap</span> the digits!
              </h1>
              <p className="text-sm sm:text-base text-slate-500 mb-7 tabular-nums">
                From {learnFirst.dLow} and {learnFirst.dHigh}, we get two 2-digit numbers:
              </p>

              <div className="flex flex-wrap items-center justify-center gap-6 mb-8">
                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="px-6 py-4 rounded-3xl bg-white border-2 border-slate-200 shadow-xs text-center"
                >
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Number 1</div>
                  <div className="text-5xl font-black tabular-nums flex items-center gap-1">
                    <span className="text-amber-600">{learnFirst.dLow}</span>
                    <span className="text-blue-600">{learnFirst.dHigh}</span>
                  </div>
                </motion.div>

                <motion.div
                  animate={{ rotate: [0, 180, 180] }}
                  transition={{ duration: 0.9, delay: 0.25 }}
                  className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center"
                >
                  <ArrowLeftRight size={22} />
                </motion.div>

                <motion.div
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="px-6 py-4 rounded-3xl bg-indigo-50/60 border-2 border-indigo-300 shadow-xs text-center"
                >
                  <div className="text-xs font-bold uppercase text-indigo-600 mb-1">
                    Swapped (Bigger)
                  </div>
                  <div className="text-5xl font-black tabular-nums flex items-center gap-1">
                    <span className="text-blue-600">{learnFirst.dHigh}</span>
                    <span className="text-amber-600">{learnFirst.dLow}</span>
                  </div>
                </motion.div>
              </div>

              <button
                type="button"
                onClick={() => setStage('learn-subtract')}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
              >
                <span>Next: Subtract Them</span>
                <ArrowRight size={17} />
              </button>
            </motion.div>
          )}

          {/* ========= LEARN STEP 3: SUBTRACT -> ALWAYS ENDS AT 9 ========= */}
          {stage === 'learn-subtract' && (
            <motion.div
              key="learn-subtract"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="w-full max-w-2xl flex flex-col items-center text-center"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
                Step 3 of 3
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
                Now <span className="text-emerald-600">subtract</span> them!
              </h1>
              <p className="text-sm sm:text-base text-slate-500 mb-6">
                {learnChain.length === 1
                  ? 'Bigger minus smaller gives 9 right away!'
                  : 'Keep swapping and subtracting the answer until you reach 1 digit:'}
              </p>

              <div className="w-full flex flex-wrap items-center justify-center gap-3 mb-7">
                {learnChain.map((st, idx) => {
                  const isNine = st.diff === 9;
                  return (
                    <React.Fragment key={idx}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.25 }}
                        className={`px-5 py-3.5 rounded-2xl border-2 text-center ${
                          isNine
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-100'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="text-lg font-bold text-slate-700 tabular-nums">
                          {st.big} − {st.small}
                        </div>
                        <div
                          className={`text-3xl font-black tabular-nums ${
                            isNine ? 'text-emerald-700' : 'text-blue-600'
                          }`}
                        >
                          = {st.diff}
                        </div>
                      </motion.div>
                      {idx < learnChain.length - 1 && (
                        <ArrowRight size={18} className="text-slate-300 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  handleRestartPlay();
                  setStage('play');
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
              >
                <Play size={17} />
                <span>Now Your Turn! Let&apos;s Play</span>
              </button>
            </motion.div>
          )}

          {/* ========= INTERACTIVE PLAY MODE (DRAG FROM TRAY -> SWAP ANIMATION -> SUBTRACT -> 9) ========= */}
          {stage === 'play' && (
            <motion.div
              key="play-mode"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="w-full h-full flex flex-col items-center justify-between py-2"
            >
              {/* PLAY HEADER */}
              <div className="text-center mt-1">
                <h1 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {playPhase === 'pick'
                    ? 'Drag any 2 different digits into the boxes!'
                    : playPhase === 'swapping'
                    ? 'Swapping your 2 digits...'
                    : playPhase === 'won'
                    ? 'Magic 9! Every pair ends at 9!'
                    : `Step ${playStepIdx + 1}: Now subtract them!`}
                </h1>
                {duplicateToast && (
                  <p className="text-xs font-bold text-rose-600 mt-1">
                    Pick two DIFFERENT digits!
                  </p>
                )}
              </div>

              {/* CENTER PLAY AREA */}
              <div className="flex-1 w-full flex flex-col items-center justify-center my-2">
                <AnimatePresence mode="wait">
                  {/* PHASE 1: TWO DROP BOXES */}
                  {playPhase === 'pick' && (
                    <motion.div
                      key="phase-pick"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="flex flex-col items-center gap-4"
                    >
                      <div className="flex items-center gap-5">
                        {[0, 1].map((idx) => {
                          const val = slots[idx as 0 | 1];
                          const isHover = hoverSlot === idx;
                          return (
                            <div
                              key={idx}
                              ref={slotRefs[idx as 0 | 1]}
                              onClick={() => {
                                if (val !== null) {
                                  setSlots((prev) => {
                                    const next: [number | null, number | null] = [...prev];
                                    next[idx as 0 | 1] = null;
                                    return next;
                                  });
                                }
                              }}
                              className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-2 flex flex-col items-center justify-center transition-all ${
                                val !== null
                                  ? 'bg-blue-600 border-blue-700 text-white shadow-md cursor-pointer'
                                  : isHover
                                  ? 'bg-blue-50 border-blue-500 scale-105 shadow-sm'
                                  : 'bg-white border-dashed border-slate-300 text-slate-300'
                              }`}
                            >
                              <span className="text-4xl sm:text-5xl font-black tabular-nums">
                                {val ?? '?'}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase mt-1 ${
                                  val !== null ? 'text-blue-100' : 'text-slate-400'
                                }`}
                              >
                                {val !== null ? 'Tap to clear' : `Digit ${idx + 1}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-xs font-medium text-slate-500">
                        Drag (or tap) any 2 digits from the tray below
                      </p>
                    </motion.div>
                  )}

                  {/* PHASE 2: ANIMATED SWAP */}
                  {playPhase === 'swapping' && currentPlayStep && (
                    <motion.div
                      key={`phase-swap-${playStepIdx}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-5"
                    >
                      <div className="flex items-center gap-6">
                        <div className="px-5 py-4 rounded-3xl bg-white border-2 border-slate-200 shadow-xs text-center">
                          <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">
                            Number 1
                          </div>
                          <div className="flex items-center gap-1.5">
                            <motion.span
                              initial={{ y: -8 }}
                              animate={{ y: 0 }}
                              className="w-12 h-14 rounded-xl bg-amber-100 text-amber-800 text-3xl font-black flex items-center justify-center tabular-nums"
                            >
                              {currentPlayStep.dLow}
                            </motion.span>
                            <motion.span
                              initial={{ y: 8 }}
                              animate={{ y: 0 }}
                              className="w-12 h-14 rounded-xl bg-blue-100 text-blue-800 text-3xl font-black flex items-center justify-center tabular-nums"
                            >
                              {currentPlayStep.dHigh}
                            </motion.span>
                          </div>
                        </div>

                        <motion.div
                          animate={{ rotate: [0, 180] }}
                          transition={{ duration: 0.65, ease: 'easeInOut' }}
                          className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm"
                        >
                          <ArrowLeftRight size={22} />
                        </motion.div>

                        <div className="px-5 py-4 rounded-3xl bg-indigo-50 border-2 border-indigo-300 shadow-xs text-center">
                          <div className="text-[11px] font-bold uppercase text-indigo-600 mb-1">
                            Swapped
                          </div>
                          <div className="flex items-center gap-1.5">
                            <motion.span
                              initial={{ x: 48, opacity: 0.4 }}
                              animate={{ x: 0, opacity: 1 }}
                              transition={{ duration: 0.55, ease: 'easeOut' }}
                              className="w-12 h-14 rounded-xl bg-blue-600 text-white text-3xl font-black flex items-center justify-center tabular-nums"
                            >
                              {currentPlayStep.dHigh}
                            </motion.span>
                            <motion.span
                              initial={{ x: -48, opacity: 0.4 }}
                              animate={{ x: 0, opacity: 1 }}
                              transition={{ duration: 0.55, ease: 'easeOut' }}
                              className="w-12 h-14 rounded-xl bg-amber-500 text-white text-3xl font-black flex items-center justify-center tabular-nums"
                            >
                              {currentPlayStep.dLow}
                            </motion.span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* PHASE 3 & 4: SUBTRACT -> 9 */}
                  {(playPhase === 'subtract' || playPhase === 'won') && currentPlayStep && (
                    <motion.div
                      key={`phase-sub-${playStepIdx}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center gap-4"
                    >
                      {/* Equation Card */}
                      <div className="flex flex-wrap items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200 shadow-xs px-6 py-5">
                        <div className="px-4 py-2.5 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                          <div className="text-[10px] font-bold uppercase text-blue-600">
                            Bigger
                          </div>
                          <div className="text-4xl font-black text-slate-900 tabular-nums">
                            {currentPlayStep.big}
                          </div>
                        </div>

                        <span className="text-3xl font-black text-slate-400">−</span>

                        <div className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                          <div className="text-[10px] font-bold uppercase text-amber-700">
                            Swapped
                          </div>
                          <div className="text-4xl font-black text-slate-900 tabular-nums">
                            {currentPlayStep.small}
                          </div>
                        </div>

                        <span className="text-3xl font-black text-slate-400">=</span>

                        <div
                          className={`min-w-[86px] px-4 py-2.5 rounded-2xl border-2 text-center ${
                            diffShown
                              ? currentPlayStep.diff === 9
                                ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-100'
                                : 'bg-indigo-50 border-indigo-400'
                              : 'bg-slate-50 border-dashed border-slate-300'
                          }`}
                        >
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            Answer
                          </div>
                          <div
                            className={`text-4xl font-black tabular-nums ${
                              diffShown
                                ? currentPlayStep.diff === 9
                                  ? 'text-emerald-700'
                                  : 'text-indigo-700'
                                : 'text-slate-300'
                            }`}
                          >
                            {diffShown ? currentPlayStep.diff : '?'}
                          </div>
                        </div>
                      </div>

                      {/* History chips if >1 step */}
                      {playStepIdx > 0 && (
                        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 tabular-nums">
                          {playChain.slice(0, playStepIdx).map((st, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold"
                            >
                              {st.big} − {st.small} = {st.diff}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Action Button */}
                      {!diffShown ? (
                        <button
                          type="button"
                          onClick={handlePlaySubtract}
                          className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-bold transition-colors cursor-pointer shadow-sm"
                        >
                          Subtract ({currentPlayStep.big} − {currentPlayStep.small})
                        </button>
                      ) : playPhase === 'won' ? (
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold">
                            <CheckCircle2 size={18} className="text-emerald-600" />
                            <span>
                              Answer is 9!{' '}
                              {playChain.length === 1 ? '(Got it in 1 step!)' : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleRestartPlay}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                          >
                            <RotateCcw size={14} />
                            <span>Try Another Pair</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handlePlayNextStep}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer shadow-sm"
                        >
                          <span>
                            Swap {Math.floor(currentPlayStep.diff / 10)} &amp;{' '}
                            {currentPlayStep.diff % 10} Next
                          </span>
                          <ArrowRight size={16} />
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* BOTTOM DRAGGABLE DIGIT TRAY */}
              <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-xs px-4 py-3 shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <GripHorizontal size={14} />
                    Digit Tray (Drag any 2 digits)
                  </span>
                  {playPhase !== 'pick' && (
                    <button
                      type="button"
                      onClick={handleRestartPlay}
                      className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      Pick New Digits
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-9 gap-2">
                  {DIGITS.map((d) => {
                    const used = slots[0] === d || slots[1] === d;
                    const disabled = playPhase !== 'pick' || used;
                    return (
                      <div
                        key={d}
                        data-no-tap="true"
                        onPointerDown={(e) => {
                          if (disabled) return;
                          e.preventDefault();
                          setActiveDrag({
                            digit: d,
                            startX: e.clientX,
                            startY: e.clientY,
                            currentX: e.clientX,
                            currentY: e.clientY,
                            hasMoved: false,
                          });
                        }}
                        className={`h-11 sm:h-12 rounded-xl border-2 flex items-center justify-center text-lg sm:text-xl font-extrabold tabular-nums touch-none transition-all ${
                          used
                            ? 'bg-blue-50 border-blue-200 text-blue-300 cursor-default'
                            : playPhase !== 'pick'
                            ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                            : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-grab active:cursor-grabbing shadow-2xs'
                        }`}
                      >
                        {d}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FLOATING DRAG GHOST */}
      {activeDrag && activeDrag.hasMoved && (
        <div
          style={{
            left: activeDrag.currentX,
            top: activeDrag.currentY,
            transform: 'translate(-50%, -50%) scale(1.1)',
          }}
          className="fixed z-50 pointer-events-none w-14 h-14 rounded-2xl bg-blue-600 border-2 border-blue-700 text-white text-2xl font-black flex items-center justify-center shadow-xl tabular-nums"
        >
          {activeDrag.digit}
        </div>
      )}

      {/* HOW IT WORKS MODAL */}
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowInfo(false)}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 text-left"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">How to Play Magic 9</h2>
                <button
                  type="button"
                  onClick={() => setShowInfo(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-700 mb-5 list-decimal list-inside">
                <li>Drag (or tap) any 2 different digits from the tray into the boxes.</li>
                <li>Watch the digits swap to form two numbers (Bigger &amp; Smaller).</li>
                <li>Subtract the smaller from the bigger — repeat until you hit 9!</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm cursor-pointer"
              >
                Got it!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
