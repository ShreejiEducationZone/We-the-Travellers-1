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
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page8Stage = 'intro' | 'play' | 'complete';
type OrderMode = 'asc' | 'desc';

// Canonical reference dimensions that scale proportionally to fit any viewport with zero scroll
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface OrderLevel {
  id: number;
  mode: OrderMode;
  numbers: number[];
  clue: string;
}

const ORDER_LEVELS: OrderLevel[] = [
  // 10 Ascending Order Challenges
  {
    id: 1,
    mode: 'asc',
    numbers: [40347, 34407, 40473, 34740, 73404, 74430, 47340, 18926],
    clue: 'Compare Ten Thousands first (18k → 34k → 40k → 47k → 73k → 74k), then check Hundreds!',
  },
  {
    id: 2,
    mode: 'asc',
    numbers: [5200, 1400, 8900, 3100, 7500, 2600, 9400, 4800],
    clue: 'Compare the Thousands digit from smallest (1,400) to largest (9,400)!',
  },
  {
    id: 3,
    mode: 'asc',
    numbers: [12500, 8400, 35000, 19200, 4200, 28700, 51000, 64000],
    clue: '4-digit numbers (4,200 & 8,400) come before 5-digit numbers!',
  },
  {
    id: 4,
    mode: 'asc',
    numbers: [21045, 21405, 21054, 21540, 21450, 21504, 20999, 22001],
    clue: 'Most start with 21 — check Hundreds (0, 4, 5) and Tens carefully!',
  },
  {
    id: 5,
    mode: 'asc',
    numbers: [65000, 15000, 45000, 25000, 75000, 35000, 55000, 5000],
    clue: 'Start from 5,000, then step up by 10,000 (15k → 25k → ... → 75k)!',
  },
  {
    id: 6,
    mode: 'asc',
    numbers: [38120, 38210, 38012, 38102, 38201, 38900, 38009, 39000],
    clue: 'All 38k numbers share the first two digits — compare Hundreds, Tens, and Ones!',
  },
  {
    id: 7,
    mode: 'asc',
    numbers: [10099, 9999, 10900, 10009, 11000, 10990, 9909, 10090],
    clue: 'Watch the 4-digit numbers (9,909 & 9,999), then compare 10,009 → 10,090 → 10,099!',
  },
  {
    id: 8,
    mode: 'asc',
    numbers: [56300, 53600, 65300, 35600, 36500, 63500, 50630, 60530],
    clue: 'Group by Ten Thousands first: 30k (35k, 36k) → 50k (50k, 53k, 56k) → 60k!',
  },
  {
    id: 9,
    mode: 'asc',
    numbers: [44100, 41400, 14400, 44010, 44001, 41040, 14040, 40440],
    clue: 'Compare 14k numbers first, then 40k, 41k, and 44k!',
  },
  {
    id: 10,
    mode: 'asc',
    numbers: [79005, 70905, 70095, 79500, 75900, 75090, 70590, 79050],
    clue: 'Order 70k (70,095 → 70,590 → 70,905), then 75k, then 79k!',
  },
  // 10 Descending Order Challenges
  {
    id: 11,
    mode: 'desc',
    numbers: [2500, 7800, 1200, 9500, 4300, 6100, 3400, 8600],
    clue: 'Descending means Largest first! Start at 9,500 and go down to 1,200.',
  },
  {
    id: 12,
    mode: 'desc',
    numbers: [62000, 14000, 78000, 31000, 54000, 9000, 43000, 71000],
    clue: 'Start with the largest 5-digit number (78,000) and end with 4-digit 9,000!',
  },
  {
    id: 13,
    mode: 'desc',
    numbers: [33450, 34350, 35430, 34530, 33540, 35340, 30540, 36000],
    clue: 'Start at 36,000, then compare 35k → 34k → 33k → 30k!',
  },
  {
    id: 14,
    mode: 'desc',
    numbers: [50090, 50900, 59000, 50009, 50909, 59090, 49999, 51000],
    clue: 'Largest is 59,090 → 59,000 → 51,000 → 50,909... down to 49,999!',
  },
  {
    id: 15,
    mode: 'desc',
    numbers: [66540, 65232, 56380, 53231, 51336, 45858, 71200, 68400],
    clue: 'Compare Ten Thousands from 71k down to 45k!',
  },
  {
    id: 16,
    mode: 'desc',
    numbers: [19876, 19678, 19786, 19867, 19687, 19768, 20001, 18999],
    clue: '20,001 is biggest! Then order 19,8xx → 19,7xx → 19,6xx down to 18,999.',
  },
  {
    id: 17,
    mode: 'desc',
    numbers: [72410, 27410, 74210, 47210, 74120, 71240, 42710, 24710],
    clue: '74k comes first (74,210 > 74,120), then 72k, 71k, 47k, 42k, 27k, 24k!',
  },
  {
    id: 18,
    mode: 'desc',
    numbers: [80000, 79999, 79099, 79909, 79990, 70999, 69999, 75000],
    clue: 'Start at 80,000, then check each 79k number by Hundreds, Tens, and Ones!',
  },
  {
    id: 19,
    mode: 'desc',
    numbers: [48247, 48427, 48724, 48274, 48742, 48472, 49000, 47999],
    clue: '49,000 is largest, then 48,7xx → 48,4xx → 48,2xx, ending at 47,999!',
  },
  {
    id: 20,
    mode: 'desc',
    numbers: [77007, 70770, 77700, 70077, 77070, 70707, 78000, 69900],
    clue: 'Start at 78,000, then 77,700 → 77,070 → 77,007 → 70,770 → 70,707 → 70,077 → 69,900!',
  },
];

const NUMBER_LINE_MAX = 80000;
const AXIS_LEFT = 48;
const AXIS_RIGHT = 944;
const AXIS_WIDTH = AXIS_RIGHT - AXIS_LEFT; // 896px
const MAJOR_TICKS = [0, 20000, 40000, 60000, 80000];
const MINOR_TICKS = [10000, 30000, 50000, 70000];

// 8 slot layout coordinates inside the 992×330 scene
const SLOT_COUNT = 8;
const SLOT_WIDTH = 96;
const TRAIL_LEFT = 46;
const TRAIL_WIDTH = 900;
const SLOT_CENTERS_X = Array.from({ length: SLOT_COUNT }, (_, i) =>
  TRAIL_LEFT + SLOT_WIDTH / 2 + i * ((TRAIL_WIDTH - SLOT_WIDTH) / (SLOT_COUNT - 1))
);
// Ascending climbs uphill; Descending walks downhill
const SLOT_TOP_Y_ASC = [154, 148, 142, 136, 130, 124, 118, 112];
const SLOT_TOP_Y_DESC = [112, 118, 124, 130, 136, 142, 148, 154];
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

  const [levelIdx, setLevelIdx] = useState<number>(0);
  const [completedIds, setCompletedIds] = useState<number[]>([]);

  // Map of slotIndex (0..7) -> placed number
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

  const currentLevel = ORDER_LEVELS[levelIdx];
  const isAsc = currentLevel.mode === 'asc';
  const slotTopY = isAsc ? SLOT_TOP_Y_ASC : SLOT_TOP_Y_DESC;
  const expectedSorted = [...currentLevel.numbers].sort((a, b) =>
    isAsc ? a - b : b - a
  );

  const placedValuesSet = new Set(Object.values(placed));
  const availableTrayNumbers = currentLevel.numbers.filter((n) => !placedValuesSet.has(n));
  const allFilled = Object.keys(placed).length === SLOT_COUNT;
  const answerRibbonText = expectedSorted.map(formatNumber).join(isAsc ? ' < ' : ' > ');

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

  // Validate order & animate Sezy walking the trail!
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
      if (placed[i] !== expectedSorted[i]) {
        wrongIndices.push(i);
      }
    }

    if (wrongIndices.length === 0) {
      const stepDelay = 190;
      for (let step = 0; step < SLOT_COUNT; step++) {
        const id = window.setTimeout(() => {
          setSezyStep(step);
          if (step === SLOT_COUNT - 1) {
            setClimbState('won');
            setCompletedIds((prev) =>
              prev.includes(currentLevel.id) ? prev : [...prev, currentLevel.id]
            );
            setFeedbackMsg(
              isAsc
                ? 'Awesome! Every number is arranged in ascending order!'
                : 'Awesome! Every number is arranged in descending order!'
            );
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

  const selectLevel = useCallback(
    (targetIdx: number) => {
      clearClimbTimers();
      setLevelIdx(targetIdx);
      setPlaced({});
      setSelectedOrigin(null);
      setWrongSlotIndices([]);
      setFeedbackMsg('');
      setShowClue(false);
      setShowAnswer(false);
      setClimbState('idle');
      setSezyStep(-1);
    },
    [clearClimbTimers]
  );

  const handleNextLevel = useCallback(() => {
    if (levelIdx < ORDER_LEVELS.length - 1) {
      selectLevel(levelIdx + 1);
    } else {
      clearClimbTimers();
      setStage('complete');
    }
  }, [levelIdx, selectLevel, clearClimbTimers]);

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
    setCompletedIds([]);
    selectLevel(0);
    setStage('intro');
  };

  const handleStageTap = () => {
    if (stage === 'intro') {
      selectLevel(0);
      setStage('play');
    } else if (stage === 'play') {
      handleNextLevel();
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      selectLevel(ORDER_LEVELS.length - 1);
      setStage('play');
    } else if (stage === 'play') {
      if (levelIdx > 0) {
        selectLevel(levelIdx - 1);
      } else {
        clearClimbTimers();
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  // Sezy position follows the trail along the 8 slots
  const sezyX =
    sezyStep < 0 ? 4 : SLOT_CENTERS_X[sezyStep] - SEZY_WIDTH / 2;
  const sezyTopY =
    sezyStep < 0 ? (isAsc ? 96 : 64) : slotTopY[sezyStep] - 66;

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
        {/* STAGE 1: ASCENDING & DESCENDING EXPLANATION INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="order-intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center px-6"
          >
            <div className="mb-2">
              <Mascot3D mood="wave" width={120} height={128} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-2 text-balance">
              Learn <span className="text-blue-600">Ascending</span> &amp;{' '}
              <span className="text-indigo-600">Descending</span> Order
            </h1>

            <p className="text-sm sm:text-base text-slate-700 max-w-2xl mb-5">
              We can arrange numbers from <strong className="text-slate-900">smallest to largest</strong> or from{' '}
              <strong className="text-slate-900">largest to smallest</strong> using the{' '}
              <strong className="text-slate-900 tabular-nums whitespace-nowrap">0 – 80,000</strong> number line!
            </p>

            {/* Clear Side-by-Side Concept Cards */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-left">
              <div className="rounded-2xl bg-white/95 border-2 border-blue-200 p-4 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                    <TrendingUp size={14} />
                    Ascending (Increasing)
                  </span>
                  <span className="text-xs font-bold text-blue-600">Smallest → Largest</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mb-3">
                  Like climbing <strong className="text-slate-900">UP</strong> stairs — numbers grow bigger at every step (<strong className="text-blue-700">&lt;</strong>).
                </p>
                <div className="flex items-end justify-center gap-2 pt-1 tabular-nums">
                  {[
                    { v: '120', h: 'h-7' },
                    { v: '450', h: 'h-9' },
                    { v: '1,200', h: 'h-11' },
                    { v: '5,000', h: 'h-14' },
                  ].map((item, i) => (
                    <React.Fragment key={item.v}>
                      {i > 0 && <span className="text-blue-500 font-extrabold text-sm self-center">&lt;</span>}
                      <div className={`${item.h} px-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-bold text-xs flex items-center justify-center`}>
                        {item.v}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white/95 border-2 border-indigo-200 p-4 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                    <TrendingDown size={14} />
                    Descending (Decreasing)
                  </span>
                  <span className="text-xs font-bold text-indigo-600">Largest → Smallest</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mb-3">
                  Like walking <strong className="text-slate-900">DOWN</strong> stairs — numbers get smaller at every step (<strong className="text-indigo-700">&gt;</strong>).
                </p>
                <div className="flex items-end justify-center gap-2 pt-1 tabular-nums">
                  {[
                    { v: '5,000', h: 'h-14' },
                    { v: '1,200', h: 'h-11' },
                    { v: '450', h: 'h-9' },
                    { v: '120', h: 'h-7' },
                  ].map((item, i) => (
                    <React.Fragment key={item.v}>
                      {i > 0 && <span className="text-indigo-500 font-extrabold text-sm self-center">&gt;</span>}
                      <div className={`${item.h} px-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold text-xs flex items-center justify-center`}>
                        {item.v}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                selectLevel(0);
                setStage('play');
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-xs"
            >
              <Play size={16} />
              <span>Start 20 Challenges (10 Asc + 10 Desc)</span>
            </button>
          </motion.div>
        )}

        {/* STAGE 2: OPEN-WORLD ASCENDING / DESCENDING TRAIL & LIVE NUMBER LINE GAME */}
        {stage === 'play' && (
          <motion.div
            key={`order-play-${currentLevel.id}`}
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
              <div className="relative z-30 flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        isAsc
                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      }`}
                    >
                      {isAsc ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {isAsc ? 'Ascending' : 'Descending'} · {levelIdx + 1}/{ORDER_LEVELS.length}
                    </span>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-wrap items-center gap-1 cursor-default"
                    >
                      {ORDER_LEVELS.map((lvl, idx) => {
                        const isDone = completedIds.includes(lvl.id);
                        const isCurrent = idx === levelIdx;
                        const isLvlAsc = lvl.mode === 'asc';
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectLevel(idx);
                            }}
                            title={`Challenge ${lvl.id} (${isLvlAsc ? 'Ascending' : 'Descending'})`}
                            className={`w-5 h-5 rounded-md text-[10px] font-bold tabular-nums transition-colors cursor-pointer ${
                              isCurrent
                                ? isLvlAsc
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-indigo-600 text-white'
                                : isDone
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : isLvlAsc
                                ? 'bg-white/85 hover:bg-white text-slate-600 border border-sky-200'
                                : 'bg-indigo-50/80 hover:bg-white text-indigo-700 border border-indigo-200'
                            }`}
                          >
                            {lvl.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                    {isAsc
                      ? 'Arrange the numbers in ascending order (Smallest → Largest)'
                      : 'Arrange the numbers in descending order (Largest → Smallest)'}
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
                      Clue: {currentLevel.clue}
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

                  {/* Gentle Stone Path Ribbon Behind the 8 Slots */}
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${slotTopY[0] + 30} L ${SLOT_CENTERS_X[7]} ${slotTopY[7] + 30}`}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="12"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <path
                    d={`M ${SLOT_CENTERS_X[0]} ${slotTopY[0] + 30} L ${SLOT_CENTERS_X[7]} ${slotTopY[7] + 30}`}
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
                        <g key={`pin-${slotIdx}-${val}`}>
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

                {/* Smallest / Largest Subtle Trail Markers */}
                <span
                  className={`pointer-events-none absolute left-[48px] text-[11px] font-semibold text-emerald-900/75 ${
                    isAsc ? 'top-[218px]' : 'top-[180px]'
                  }`}
                >
                  {isAsc ? 'Smallest' : 'Largest'}
                </span>
                <span
                  className={`pointer-events-none absolute right-[48px] text-[11px] font-semibold text-emerald-900/75 ${
                    isAsc ? 'top-[180px]' : 'top-[218px]'
                  }`}
                >
                  {isAsc ? 'Largest' : 'Smallest'}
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
                          top: slotTopY[idx],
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

                      {/* Crisp "<" or ">" Connector Between Adjacent Slots */}
                      {idx < SLOT_COUNT - 1 && (
                        <div
                          style={{
                            left: (cx + SLOT_CENTERS_X[idx + 1]) / 2 - 9,
                            top: (slotTopY[idx] + slotTopY[idx + 1]) / 2 + 20,
                          }}
                          className={`pointer-events-none absolute z-10 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                            isStepped
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white/95 text-slate-600 border border-slate-300'
                          }`}
                        >
                          {isAsc ? '<' : '>'}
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
                          handleNextLevel();
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>
                          {levelIdx < ORDER_LEVELS.length - 1 ? 'Next Challenge' : 'Finish'}
                        </span>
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
                        <span>{isAsc ? 'Let Sezy Climb' : 'Let Sezy Walk'}</span>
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
              <span className="text-blue-600">Ascending &amp; Descending</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md">
              You completed all <strong className="text-slate-900 tabular-nums whitespace-nowrap">20</strong> challenges (<strong className="text-blue-700 whitespace-nowrap">10 Ascending</strong> + <strong className="text-indigo-700 whitespace-nowrap">10 Descending</strong>) on the{' '}
              <strong className="text-slate-900 tabular-nums whitespace-nowrap">0 – 80,000</strong> number line!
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
