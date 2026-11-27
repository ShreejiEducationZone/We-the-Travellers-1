import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  GripHorizontal,
  X,
  Play,
  Lightbulb,
  Eye,
  ChevronRight,
  Flag,
  ArrowRight,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page8Stage = 'intro' | 'play' | 'complete';

// Canonical reference dimensions that scale proportionally to fit any viewport with zero scroll
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

// Exact 8 numbers from NCERT Class 5 Q3 ("Arrange the numbers below in increasing order")
const ORIGINAL_NUMBERS = [40347, 34407, 40473, 34740, 73404, 74430, 47340, 18926];
const EXPECTED_SORTED = [...ORIGINAL_NUMBERS].sort((a, b) => a - b);
// [18926, 34407, 34740, 40347, 40473, 47340, 73404, 74430]

const NUMBER_LINE_MAX = 80000;
const AXIS_LEFT = 48;
const AXIS_RIGHT = 944;
const AXIS_WIDTH = AXIS_RIGHT - AXIS_LEFT; // 896px
const MAJOR_TICKS = [0, 20000, 40000, 60000, 80000];
const MINOR_TICKS = [10000, 30000, 50000, 70000];

// 8 ascending slot layout coordinates inside the 992×330 scene
const SLOT_COUNT = 8;
const SLOT_WIDTH = 96;
const TRAIL_LEFT = 46;
const TRAIL_WIDTH = 900;
const SLOT_CENTERS_X = Array.from({ length: SLOT_COUNT }, (_, i) =>
  TRAIL_LEFT + SLOT_WIDTH / 2 + i * ((TRAIL_WIDTH - SLOT_WIDTH) / (SLOT_COUNT - 1))
);
// Subtle uphill climb from left (smallest) to right (largest)
const SLOT_TOP_Y = [154, 148, 142, 136, 130, 124, 118, 112];
const SEZY_WIDTH = 62;

const valueToAxisX = (val: number) =>
  AXIS_LEFT + (Math.max(0, Math.min(NUMBER_LINE_MAX, val)) / NUMBER_LINE_MAX) * AXIS_WIDTH;

interface DragOrigin {
  source: 'tray' | 'slot';
  slotIndex?: number;
  value: number;
}

interface ActiveDrag extends DragOrigin {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

export const Page8: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page8Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  // Map of ascending slotIndex (0..7) -> placed number
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selectedOrigin, setSelectedOrigin] = useState<DragOrigin | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'tray' | number | null>(null);
  // Live number-line preview when hovering, selecting, or dragging a number
  const [previewNumber, setPreviewNumber] = useState<number | null>(null);

  // Climb & feedback state
  const [climbState, setClimbState] = useState<'idle' | 'climbing' | 'failed' | 'won'>('idle');
  // -1 = start left, 0..7 = standing over slot i
  const [sezyStep, setSezyStep] = useState<number>(-1);
  const [wrongSlotIndices, setWrongSlotIndices] = useState<number[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const slotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const trayRef = useRef<HTMLDivElement | null>(null);
  const climbTimersRef = useRef<number[]>([]);

  const clearClimbTimers = useCallback(() => {
    climbTimersRef.current.forEach((id) => window.clearTimeout(id));
    climbTimersRef.current = [];
  }, []);

  // Hide corner MascotCompanion so only Page 8's trail Sezy renders
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearClimbTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearClimbTimers]);

  // Auto-scale canonical board cleanly to viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 500 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      const nextScale = Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.18);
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

  // Teacher Mode "Reveal Answers" toggle shows the Answer sky ribbon without auto-filling
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-8');
    }
  }, [stage, markCompleted]);

  const placedValuesSet = new Set(Object.values(placed));
  const availableTrayNumbers = ORIGINAL_NUMBERS.filter((n) => !placedValuesSet.has(n));
  const allFilled = Object.keys(placed).length === SLOT_COUNT;
  const answerRibbonText = EXPECTED_SORTED.map(formatNumber).join(' < ');

  // Active number highlighted on the 0–80,000 Number Line
  const activeAxisNumber = activeDrag?.value ?? selectedOrigin?.value ?? previewNumber;

  const applyMove = useCallback(
    (origin: DragOrigin, destination: 'tray' | number) => {
      if (climbState === 'climbing' || climbState === 'won') return;

      setWrongSlotIndices([]);
      setFeedbackMsg('');
      if (climbState === 'failed') {
        setClimbState('idle');
        setSezyStep(-1);
      }

      if (destination === 'tray') {
        if (origin.source === 'slot' && origin.slotIndex !== undefined) {
          setPlaced((prev) => {
            const next = { ...prev };
            delete next[origin.slotIndex!];
            return next;
          });
        }
        return;
      }

      if (destination < 0 || destination >= SLOT_COUNT) return;

      if (origin.source === 'tray') {
        setPlaced((prev) => ({
          ...prev,
          [destination]: origin.value,
        }));
      } else if (origin.source === 'slot' && origin.slotIndex !== undefined) {
        if (origin.slotIndex === destination) return;
        setPlaced((prev) => {
          const next = { ...prev };
          const existingAtTarget = prev[destination];
          next[destination] = origin.value;
          if (existingAtTarget !== undefined) {
            next[origin.slotIndex!] = existingAtTarget;
          } else {
            delete next[origin.slotIndex!];
          }
          return next;
        });
      }
    },
    [climbState]
  );

  const hitTestTarget = useCallback((clientX: number, clientY: number): 'tray' | number | null => {
    const pad = 10;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return i;
      }
    }

    const trayEl = trayRef.current;
    if (trayEl) {
      const rect = trayEl.getBoundingClientRect();
      if (
        clientX >= rect.left - 8 &&
        clientX <= rect.right + 8 &&
        clientY >= rect.top - 8 &&
        clientY <= rect.bottom + 8
      ) {
        return 'tray';
      }
    }

    return null;
  }, []);

  // Global pointer drag listeners
  useEffect(() => {
    if (!activeDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      const moved = activeDrag.hasMoved || Math.hypot(dx, dy) > 6;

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
        setHoverTarget(hitTestTarget(e.clientX, e.clientY));
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (activeDrag.hasMoved) {
        const target = hitTestTarget(e.clientX, e.clientY);
        if (typeof target === 'number') {
          applyMove(activeDrag, target);
        } else if (target === 'tray' || activeDrag.source === 'slot') {
          applyMove(activeDrag, 'tray');
        }
        setSelectedOrigin(null);
      } else {
        // Short tap -> tap-to-select / tap-to-swap fallback
        if (!selectedOrigin) {
          setSelectedOrigin({
            source: activeDrag.source,
            slotIndex: activeDrag.slotIndex,
            value: activeDrag.value,
          });
        } else if (
          selectedOrigin.source === activeDrag.source &&
          selectedOrigin.slotIndex === activeDrag.slotIndex &&
          selectedOrigin.value === activeDrag.value
        ) {
          setSelectedOrigin(null);
        } else if (activeDrag.source === 'slot' && activeDrag.slotIndex !== undefined) {
          applyMove(selectedOrigin, activeDrag.slotIndex);
          setSelectedOrigin(null);
        } else {
          setSelectedOrigin({
            source: activeDrag.source,
            slotIndex: activeDrag.slotIndex,
            value: activeDrag.value,
          });
        }
      }

      setActiveDrag(null);
      setHoverTarget(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeDrag, hitTestTarget, applyMove, selectedOrigin]);

  const startDrag = (e: React.PointerEvent, origin: DragOrigin) => {
    if (climbState === 'climbing' || climbState === 'won') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    setActiveDrag({
      ...origin,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
  };

  const handleEmptySlotClick = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (climbState === 'climbing' || climbState === 'won') return;
    if (!selectedOrigin) return;
    applyMove(selectedOrigin, slotIndex);
    setSelectedOrigin(null);
  };

  const handleTrayAreaClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (climbState === 'climbing' || climbState === 'won') return;
    if (selectedOrigin && selectedOrigin.source === 'slot') {
      applyMove(selectedOrigin, 'tray');
      setSelectedOrigin(null);
    }
  };

  const handleRemoveFromSlot = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (climbState === 'climbing' || climbState === 'won') return;
    setSelectedOrigin(null);
    applyMove({ source: 'slot', slotIndex, value: placed[slotIndex] }, 'tray');
  };

  // Validate increasing order & animate Sezy climbing the trail!
  const handleCheckOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!allFilled || climbState === 'climbing' || climbState === 'won') return;

    clearClimbTimers();
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setClimbState('climbing');

    const wrongIndices: number[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      if (placed[i] !== EXPECTED_SORTED[i]) {
        wrongIndices.push(i);
      }
    }

    if (wrongIndices.length === 0) {
      const stepDelay = 200;
      for (let step = 0; step < SLOT_COUNT; step++) {
        const id = window.setTimeout(() => {
          setSezyStep(step);
          if (step === SLOT_COUNT - 1) {
            setClimbState('won');
            setFeedbackMsg('Awesome! Every number is arranged in perfect increasing order!');
          }
        }, step * stepDelay + 60);
        climbTimersRef.current.push(id);
      }
    } else {
      const firstWrong = wrongIndices[0];
      const stepDelay = 180;
      for (let step = 0; step <= firstWrong; step++) {
        const id = window.setTimeout(() => {
          setSezyStep(step);
          if (step === firstWrong) {
            setWrongSlotIndices(wrongIndices);
            setClimbState('failed');
            setFeedbackMsg(
              'Some red tiles are out of order — hover any number to see its spot on the number line, then drag to swap!'
            );
            const resetStepTimer = window.setTimeout(() => {
              setSezyStep(-1);
            }, 680);
            climbTimersRef.current.push(resetStepTimer);
          }
        }, step * stepDelay + 60);
        climbTimersRef.current.push(id);
      }
    }
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearClimbTimers();
    setPlaced({});
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setClimbState('idle');
    setSezyStep(-1);
  };

  const handleReplayAll = () => {
    clearClimbTimers();
    setPlaced({});
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setShowClue(false);
    setShowAnswer(false);
    setClimbState('idle');
    setSezyStep(-1);
    setStage('intro');
  };

  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play') {
      clearClimbTimers();
      setStage('complete');
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      setStage('play');
    } else if (stage === 'play') {
      clearClimbTimers();
      setStage('intro');
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  // Sezy position follows the uphill climb along the 8 ascending slots
  const sezyX =
    sezyStep < 0 ? 4 : SLOT_CENTERS_X[sezyStep] - SEZY_WIDTH / 2;
  const sezyTopY =
    sezyStep < 0 ? 96 : SLOT_TOP_Y[sezyStep] - 66;

  const sezyMood: MascotMood =
    climbState === 'won'
      ? 'dance'
      : climbState === 'failed'
      ? 'sad'
      : climbState === 'climbing' || allFilled
      ? 'happy'
      : 'curious';

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#F4FAFF] ${
        stage !== 'complete' ? 'cursor-pointer' : ''
      }`}
    >
      {/* FULL-BLEED OPEN-SKY & RISING MOUNTAIN TRAIL WORLD BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-12 right-20 w-48 h-48 rounded-full bg-amber-100/75 blur-2xl" />

        {/* Daylight Clouds */}
        <svg
          viewBox="0 0 1440 300"
          preserveAspectRatio="xMidYMin slice"
          className="absolute top-0 left-0 w-full h-[44%]"
        >
          <g fill="#FFFFFF" fillOpacity="0.88">
            <rect x="85" y="48" width="114" height="28" rx="14" />
            <circle cx="122" cy="48" r="22" />
            <circle cx="156" cy="42" r="26" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.72">
            <rect x="520" y="30" width="92" height="22" rx="11" />
            <circle cx="552" cy="30" r="18" />
            <circle cx="578" cy="26" r="20" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.86">
            <rect x="1150" y="56" width="128" height="30" rx="15" />
            <circle cx="1188" cy="54" r="24" />
            <circle cx="1226" cy="48" r="28" />
          </g>
        </svg>

        {/* Rising Mountain Silhouettes (Low on Left -> High on Right for Increasing Order!) */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-[62%]"
        >
          <path
            d="M 0 215 L 260 158 L 520 185 L 860 102 L 1160 124 L 1440 48 L 1440 420 L 0 420 Z"
            fill="#BAE6FD"
            fillOpacity="0.42"
          />
          <path
            d="M 0 232 Q 360 188 760 170 T 1440 112 L 1440 420 L 0 420 Z"
            fill="#BBF7D0"
            fillOpacity="0.62"
          />
          <path
            d="M 0 264 Q 420 236 860 214 T 1440 176 L 1440 420 L 0 420 Z"
            fill="#86EFAC"
            fillOpacity="0.52"
          />
        </svg>
      </div>

      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="order-intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-6"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={156} height={166} />
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Climb in{' '}
              <span className="text-blue-600">Increasing Order</span>!
            </h1>

            <p className="text-base sm:text-xl text-slate-700 max-w-xl">
              Arrange all <strong className="text-slate-900 tabular-nums">8</strong> numbers from smallest to largest using the live{' '}
              <strong className="text-slate-900 tabular-nums">0 – 80,000</strong> number line!
            </p>
          </motion.div>
        )}

        {/* STAGE 2: OPEN-WORLD ASCENDING TRAIL & LIVE NUMBER LINE GAME */}
        {stage === 'play' && (
          <motion.div
            key="order-play"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative z-10 overflow-visible shrink-0"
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
              className="absolute top-0 left-0 flex flex-col justify-between px-6 py-3"
            >
              {/* TOP FLOATING SKY HUD */}
              <div className="relative z-30 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <p className="text-sm font-semibold text-blue-700 mb-0.5">
                    Number Line Trail · Smallest to Largest
                  </p>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                    Arrange the numbers in increasing order
                  </h1>
                </div>

                {/* Clue, Answer (ribbon only!) & Clear Actions */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 cursor-default pt-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowClue((prev) => {
                        const next = !prev;
                        if (next) setShowAnswer(false);
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showClue
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Lightbulb size={14} />
                    <span>{showClue ? 'Hide Clue' : 'Clue'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAnswer((prev) => {
                        const next = !prev;
                        if (next) setShowClue(false);
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showAnswer
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Eye size={14} />
                    <span>{showAnswer ? 'Hide Answer' : 'Answer'}</span>
                  </button>

                  {Object.keys(placed).length > 0 && climbState !== 'won' && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-sky-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* MIDDLE OPEN-AIR ASCENDING TRAIL + INTERACTIVE 0–80,000 NUMBER LINE (EXACT 992×330) */}
              <div className="relative h-[330px] shrink-0 w-full">
                {/* Floating Sky Clue / Answer Ribbon */}
                <AnimatePresence mode="wait">
                  {showClue && (
                    <motion.div
                      key="order-clue"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-0 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs font-semibold whitespace-nowrap cursor-default"
                    >
                      Clue: Compare Ten Thousands first (18k → 34k → 40k → 47k → 73k → 74k), then check Hundreds!
                    </motion.div>
                  )}

                  {showAnswer && (
                    <motion.div
                      key="order-answer"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-0 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-emerald-50/95 border border-emerald-300 text-emerald-950 text-xs font-semibold whitespace-nowrap tabular-nums cursor-default"
                    >
                      Answer:{' '}
                      <span className="font-bold text-emerald-800">{answerRibbonText}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Full-Bleed Meadow Floor + Crisp 0–80,000 Number Line + Live Locator Pins SVG */}
                <svg
                  viewBox="0 0 992 330"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  {/* Full-Width Rising Meadow Slope Connecting Seamlessly Edge-to-Edge */}
                  <path
                    d="M -1800 226 L 0 226 L 992 184 L 2800 184 L 2800 900 L -1800 900 Z"
                    fill="#4ADE80"
                    fillOpacity="0.42"
                  />
                  <path
                    d="M -1800 246 L 2800 246 L 2800 900 L -1800 900 Z"
                    fill="#DCFCE7"
                    fillOpacity="0.88"
                  />
                  <line
                    x1="-1800"
                    y1="246"
                    x2="2800"
                    y2="246"
                    stroke="#86EFAC"
                    strokeWidth="2"
                  />

                  {/* Gentle Rising Stone Path Ribbon Behind the 8 Ascending Slots */}
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${SLOT_TOP_Y[0] + 30} L ${SLOT_CENTERS_X[7]} ${SLOT_TOP_Y[7] + 30}`}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="12"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${SLOT_TOP_Y[0] + 30} L ${SLOT_CENTERS_X[7]} ${SLOT_TOP_Y[7] + 30}`}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    strokeDasharray="8 8"
                    strokeLinecap="round"
                    opacity="0.85"
                  />

                  {/* Crisp Interactive Number Line (0 -> 20,000 -> 40,000 -> 60,000 -> 80,000) */}
                  <g>
                    {/* Main Horizontal Axis Line */}
                    <line
                      x1={AXIS_LEFT}
                      y1="274"
                      x2={AXIS_RIGHT}
                      y2="274"
                      stroke="#1E293B"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />

                    {/* Subtle 10,000 Halfway Ticks */}
                    {MINOR_TICKS.map((tick) => {
                      const tx = valueToAxisX(tick);
                      return (
                        <line
                          key={tick}
                          x1={tx}
                          y1="266"
                          x2={tx}
                          y2="282"
                          stroke="#64748B"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      );
                    })}

                    {/* Major 20,000 Ticks + Bold Labels (Matching NCERT Screenshot) */}
                    {MAJOR_TICKS.map((tick) => {
                      const tx = valueToAxisX(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={tx}
                            y1="258"
                            x2={tx}
                            y2="290"
                            stroke="#0F172A"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          <text
                            x={tx}
                            y="314"
                            textAnchor="middle"
                            fontSize="16"
                            fontWeight="700"
                            fill="#0F172A"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {formatNumber(tick)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Placed Numbers Plotted as Live Dots on the Number Line */}
                    {Object.entries(placed).map(([slotKey, rawVal]) => {
                      const slotIdx = Number(slotKey);
                      const val = Number(rawVal);
                      const px = valueToAxisX(val);
                      const isWrong = wrongSlotIndices.includes(slotIdx);
                      const isWon = climbState === 'won';
                      return (
                        <g key={`pin-${val}`}>
                          <line
                            x1={px}
                            y1="252"
                            x2={px}
                            y2="274"
                            stroke={isWon ? '#059669' : isWrong ? '#E11D48' : '#4F46E5'}
                            strokeWidth="2"
                            strokeOpacity="0.6"
                          />
                          <circle
                            cx={px}
                            cy="274"
                            r="6"
                            fill={isWon ? '#10B981' : isWrong ? '#F43F5E' : '#4F46E5'}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                        </g>
                      );
                    })}

                    {/* Live Hovered / Dragged / Selected Number Locator Pin on the Number Line */}
                    {activeAxisNumber !== null && (
                      <g>
                        <line
                          x1={valueToAxisX(activeAxisNumber)}
                          y1="236"
                          x2={valueToAxisX(activeAxisNumber)}
                          y2="274"
                          stroke="#2563EB"
                          strokeWidth="2.5"
                          strokeDasharray="3 3"
                        />
                        <circle
                          cx={valueToAxisX(activeAxisNumber)}
                          cy="274"
                          r="7.5"
                          fill="#2563EB"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <rect
                          x={valueToAxisX(activeAxisNumber) - 34}
                          y="214"
                          width="68"
                          height="22"
                          rx="7"
                          fill="#2563EB"
                        />
                        <text
                          x={valueToAxisX(activeAxisNumber)}
                          y="229"
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="700"
                          fill="#FFFFFF"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {formatNumber(activeAxisNumber)}
                        </text>
                      </g>
                    )}
                  </g>
                </svg>

                {/* Summit Victory Flag at the Highest Slot */}
                <div className="pointer-events-none absolute right-[8px] top-[72px] z-10 flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shadow-xs transition-colors ${
                      climbState === 'won'
                        ? 'bg-amber-300 border-amber-500 text-amber-950'
                        : 'bg-white border-emerald-500 text-emerald-700'
                    }`}
                  >
                    <Flag size={14} />
                  </div>
                  <div className="w-1 h-4 bg-emerald-800 rounded-b-sm" />
                </div>

                {/* Smallest -> Largest Subtle Trail Markers */}
                <span className="pointer-events-none absolute left-[48px] top-[218px] text-[11px] font-semibold text-emerald-900/75">
                  Smallest
                </span>
                <span className="pointer-events-none absolute right-[48px] top-[180px] text-[11px] font-semibold text-emerald-900/75">
                  Largest
                </span>

                {/* Animated Sezy Climbing the Increasing-Order Trail */}
                <motion.div
                  animate={{
                    x: sezyX,
                    y: climbState === 'climbing' ? [sezyTopY, sezyTopY - 14, sezyTopY] : sezyTopY,
                  }}
                  transition={{
                    x: { type: 'spring', stiffness: 210, damping: 23 },
                    y: { duration: 0.2, ease: 'easeOut' },
                  }}
                  className="pointer-events-none absolute top-0 left-0 z-20"
                >
                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={68} />
                </motion.div>

                {/* 8 UPHILL ASCENDING SLOTS (SMALLEST < ... < LARGEST) */}
                {SLOT_CENTERS_X.map((cx, idx) => {
                  const placedVal = placed[idx];
                  const isOccupied = placedVal !== undefined;
                  const isWrong = wrongSlotIndices.includes(idx);
                  const isStepped =
                    climbState === 'won' || (climbState === 'climbing' && sezyStep >= idx);
                  const isHoveredDrop = hoverTarget === idx && activeDrag?.hasMoved;
                  const isBeingDragged =
                    activeDrag?.hasMoved &&
                    activeDrag.source === 'slot' &&
                    activeDrag.slotIndex === idx;
                  const isSelected =
                    selectedOrigin?.source === 'slot' && selectedOrigin.slotIndex === idx;

                  return (
                    <React.Fragment key={idx}>
                      <motion.div
                        ref={(el) => {
                          slotRefs.current[idx] = el;
                        }}
                        animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.34 }}
                        onMouseEnter={() => {
                          if (isOccupied) setPreviewNumber(placedVal);
                        }}
                        onMouseLeave={() => setPreviewNumber(null)}
                        onClick={(e) => {
                          if (!isOccupied) {
                            handleEmptySlotClick(e, idx);
                          }
                        }}
                        style={{
                          left: cx - SLOT_WIDTH / 2,
                          top: SLOT_TOP_Y[idx],
                          width: SLOT_WIDTH,
                        }}
                        className={`absolute h-[58px] z-20 rounded-xl flex items-center justify-center transition-colors ${
                          isWrong
                            ? 'bg-rose-50 border-2 border-rose-500 border-b-4 border-b-rose-600 text-rose-700 shadow-xs'
                            : isStepped
                            ? 'bg-emerald-50 border-2 border-emerald-500 border-b-4 border-b-emerald-600 text-emerald-900 shadow-xs'
                            : isHoveredDrop
                            ? 'bg-blue-100/95 border-2 border-dashed border-blue-600 ring-2 ring-blue-300'
                            : isOccupied
                            ? isSelected
                              ? 'bg-indigo-50 border-2 border-indigo-500 border-b-4 border-b-indigo-600 ring-2 ring-indigo-300 text-indigo-900 shadow-xs'
                              : 'bg-white border-2 border-purple-400 border-b-4 border-b-purple-500 hover:border-blue-500 hover:bg-blue-50/40 text-slate-900 shadow-xs'
                            : selectedOrigin
                            ? 'bg-white/85 border-2 border-dashed border-blue-500 cursor-pointer'
                            : 'bg-white/75 hover:bg-white/95 border-2 border-dashed border-slate-400/70 hover:border-blue-500'
                        }`}
                      >
                        {isOccupied ? (
                          <div
                            onPointerDown={(e) =>
                              startDrag(e, {
                                source: 'slot',
                                slotIndex: idx,
                                value: placedVal,
                              })
                            }
                            style={{ touchAction: 'none' }}
                            className={`w-full h-full flex flex-col items-center justify-center rounded-lg ${
                              climbState === 'climbing' || climbState === 'won'
                                ? 'cursor-default'
                                : 'cursor-grab active:cursor-grabbing'
                            } ${isBeingDragged ? 'opacity-25' : 'opacity-100'}`}
                          >
                            <span className="text-lg font-bold tabular-nums leading-none tracking-tight">
                              {formatNumber(placedVal)}
                            </span>
                            {climbState !== 'climbing' && climbState !== 'won' && (
                              <GripHorizontal
                                size={12}
                                className="text-purple-400/80 mt-1"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              isHoveredDrop ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          >
                            {isHoveredDrop ? 'Drop' : `#${idx + 1}`}
                          </span>
                        )}

                        {/* Quick Return-to-Tray Corner Button */}
                        {isOccupied &&
                          climbState !== 'climbing' &&
                          climbState !== 'won' &&
                          !isBeingDragged && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => handleRemoveFromSlot(e, idx)}
                              aria-label={`Remove ${formatNumber(placedVal)}`}
                              title="Return to tray"
                              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-400 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <X size={10} />
                            </button>
                          )}
                      </motion.div>

                      {/* Crisp "<" Less-Than Connector Between Adjacent Ascending Slots */}
                      {idx < SLOT_COUNT - 1 && (
                        <div
                          style={{
                            left: (cx + SLOT_CENTERS_X[idx + 1]) / 2 - 9,
                            top: (SLOT_TOP_Y[idx] + SLOT_TOP_Y[idx + 1]) / 2 + 20,
                          }}
                          className={`pointer-events-none absolute z-10 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                            isStepped
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white/95 text-slate-600 border border-slate-300'
                          }`}
                        >
                          &lt;
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* BOTTOM FLOATING NUMBER TRAY DOCK */}
              <div
                ref={trayRef}
                onClick={handleTrayAreaClick}
                className={`relative z-30 shrink-0 rounded-2xl border-2 px-5 py-3.5 shadow-sm transition-colors cursor-default ${
                  hoverTarget === 'tray' && activeDrag?.source === 'slot'
                    ? 'bg-blue-50/95 border-blue-400 border-dashed'
                    : 'bg-white/95 border-sky-200/90'
                }`}
              >
                {/* Tray Header + Feedback + Let Sezy Climb CTA */}
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <AnimatePresence mode="wait">
                      {climbState === 'failed' && feedbackMsg ? (
                        <motion.div
                          key="order-fail"
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="inline-flex items-center gap-2 text-rose-700 font-semibold text-sm"
                        >
                          <XCircle size={17} className="shrink-0" />
                          <span>{feedbackMsg}</span>
                        </motion.div>
                      ) : climbState === 'won' ? (
                        <motion.div
                          key="order-win"
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="inline-flex items-center gap-2 text-emerald-700 font-bold text-sm"
                        >
                          <CheckCircle2 size={17} className="shrink-0" />
                          <span>{feedbackMsg}</span>
                        </motion.div>
                      ) : climbState === 'climbing' ? (
                        <motion.p
                          key="order-climbing"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-semibold text-blue-700"
                        >
                          Sezy is climbing your number trail...
                        </motion.p>
                      ) : (
                        <motion.div
                          key="order-tip"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3"
                        >
                          <span className="text-sm font-semibold text-slate-800">
                            Number Tray
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            Hover or drag any number to spot it on the 0–80,000 line · drag to place, swap, or remove ({Object.keys(placed).length}/{SLOT_COUNT} placed)
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Primary Action Button */}
                  <div className="shrink-0">
                    {climbState === 'won' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStage('complete');
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>Finish</span>
                        <ChevronRight size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!allFilled || climbState === 'climbing'}
                        onClick={handleCheckOrder}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Play size={14} />
                        <span>Let Sezy Climb</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Draggable Number Tiles (Exact 8 NCERT Numbers in Original Order) */}
                <div className="min-h-[56px] flex flex-wrap items-center justify-center gap-2.5">
                  {availableTrayNumbers.map((num) => {
                    const isDraggingThis =
                      activeDrag?.hasMoved &&
                      activeDrag.source === 'tray' &&
                      activeDrag.value === num;
                    const isSelectedThis =
                      selectedOrigin?.source === 'tray' &&
                      selectedOrigin.value === num;

                    return (
                      <div
                        key={num}
                        onMouseEnter={() => setPreviewNumber(num)}
                        onMouseLeave={() => setPreviewNumber(null)}
                        onPointerDown={(e) =>
                          startDrag(e, { source: 'tray', value: num })
                        }
                        style={{ touchAction: 'none' }}
                        className={`min-w-[100px] px-3 py-2.5 rounded-xl border-2 border-b-4 flex items-center justify-center gap-1.5 font-bold text-base tabular-nums transition-colors ${
                          climbState === 'climbing' || climbState === 'won'
                            ? 'bg-slate-100 border-slate-200 border-b-slate-300 text-slate-400 cursor-default'
                            : isSelectedThis
                            ? 'bg-indigo-50 border-indigo-500 border-b-indigo-600 text-indigo-900 ring-2 ring-indigo-300 cursor-grab'
                            : 'bg-purple-50/75 hover:bg-purple-100/80 border-purple-300 border-b-purple-400 hover:border-blue-400 hover:border-b-blue-500 text-slate-900 cursor-grab active:cursor-grabbing'
                        } ${isDraggingThis ? 'opacity-25' : 'opacity-100'}`}
                      >
                        <GripHorizontal size={13} className="text-purple-400 shrink-0" />
                        <span>{formatNumber(num)}</span>
                      </div>
                    );
                  })}

                  {availableTrayNumbers.length === 0 && (
                    <span className="text-xs font-medium text-slate-400">
                      Drop any tile here to return it to the tray
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: CLEAN MINIMAL VICTORY SCREEN */}
        {stage === 'complete' && (
          <motion.div
            key="order-complete"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center px-6"
          >
            <div className="mb-4">
              <Mascot3D mood="dance" width={144} height={152} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Great! You mastered{' '}
              <span className="text-blue-600">Increasing Order</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md">
              Sezy climbed all the way from{' '}
              <strong className="text-slate-900 tabular-nums">18,926</strong> up to{' '}
              <strong className="text-slate-900 tabular-nums">74,430</strong>!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReplayAll}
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
                <span>Next: Compare by Place Value</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING DRAG TILE OVERLAY */}
      {activeDrag && activeDrag.hasMoved && (
        <div
          style={{
            position: 'fixed',
            left: activeDrag.currentX,
            top: activeDrag.currentY,
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
          }}
          className="pointer-events-none px-4 py-2.5 rounded-xl border-2 border-blue-500 border-b-4 border-b-blue-600 bg-white text-blue-950 font-bold text-lg tabular-nums shadow-lg flex items-center gap-1.5"
        >
          <GripHorizontal size={14} className="text-blue-400" />
          <span>{formatNumber(activeDrag.value)}</span>
        </div>
      )}
    </div>
  );
};
