import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Lightbulb,
  Minus,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page24Stage =
  | 'intro'
  | 'teach-18'
  | 'ask-16'
  | 'play-16'
  | 'ask-12'
  | 'play-12'
  | 'ask-10'
  | 'play-10'
  | 'complete';

type WallName = 'top' | 'right' | 'bottom' | 'left';

const HORSE_PNG =
  'https://png.pngtree.com/png-vector/20240913/ourmid/pngtree-brown-horse-png-image_13243454.png';
const KING_PNG = 'https://www.pngall.com/wp-content/uploads/1/King-PNG.png';

const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

// 12 rooms clockwise around the square Chopat:
// 0:TL, 1:T1, 2:T2, 3:TR, 4:R1, 5:R2, 6:BR, 7:B2, 8:B1, 9:BL, 10:L2, 11:L1
const CORNER_INDICES = new Set([0, 3, 6, 9]);
const EMPTY_ROOMS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

// Clean 18-horse Chopat example (1 in TL & 1 in BR corner, 2 in each side room)
const DEMO_18_ROOMS = [1, 2, 2, 0, 2, 2, 1, 2, 2, 0, 2, 2];

const ROOM_WALLS: Record<number, WallName[]> = {
  0: ['top', 'left'],
  1: ['top'],
  2: ['top'],
  3: ['top', 'right'],
  4: ['right'],
  5: ['right'],
  6: ['bottom', 'right'],
  7: ['bottom'],
  8: ['bottom'],
  9: ['bottom', 'left'],
  10: ['left'],
  11: ['left'],
};

interface PlayLevelConfig {
  stage: 'play-16' | 'play-12' | 'play-10';
  askStage: 'ask-16' | 'ask-12' | 'ask-10';
  nextStage: 'ask-12' | 'ask-10' | 'complete';
  title: string;
  target: number;
  initialRooms: number[];
  solutionRooms: number[];
  hintRooms: number[];
  clueText: string;
  winText: string;
}

const PLAY_LEVELS: Record<'play-16' | 'play-12' | 'play-10', PlayLevelConfig> = {
  'play-16': {
    stage: 'play-16',
    askStage: 'ask-16',
    nextStage: 'ask-12',
    title: 'Challenge 1 · 16 Horses',
    target: 16,
    initialRooms: [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1],
    solutionRooms: [1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1],
    hintRooms: [0, 3, 6, 9],
    clueText:
      'Put 1 horse in EACH of the 4 Golden Corners (★)! Each wall goes from 3 up to 5!',
    winText:
      'Brilliant! With only 16 horses, every wall has 5 — so the King STILL counts 20!',
  },
  'play-12': {
    stage: 'play-12',
    askStage: 'ask-12',
    nextStage: 'ask-10',
    title: 'Challenge 2 · 12 Horses',
    target: 12,
    initialRooms: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    solutionRooms: [2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0],
    hintRooms: [0, 3, 6, 9],
    clueText:
      'Put 2 horses in each Golden Corner (★) (or 4 in Top-Left and 4 in Bottom-Right)!',
    winText:
      'Amazing! Only 12 horses inside, yet the King counts 5 + 5 + 5 + 5 = 20!',
  },
  'play-10': {
    stage: 'play-10',
    askStage: 'ask-10',
    nextStage: 'complete',
    title: 'Final Challenge · 10 Horses (Minimum)',
    target: 10,
    initialRooms: [...EMPTY_ROOMS],
    solutionRooms: [5, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0],
    hintRooms: [0, 6],
    clueText:
      'Put 5 horses in Top-Left Corner (★) and 5 horses in Bottom-Right Corner (★) — 0 anywhere else!',
    winText:
      'Incredible! 10 horses is the smallest possible number that still shows 5 on every wall!',
  },
};

const getSideSums = (r: number[]) => ({
  top: r[0] + r[1] + r[2] + r[3],
  right: r[3] + r[4] + r[5] + r[6],
  bottom: r[9] + r[8] + r[7] + r[6],
  left: r[0] + r[11] + r[10] + r[9],
  total: r.reduce((a, b) => a + b, 0),
});

interface CountingStep {
  wall: WallName;
  roomIdx: number;
  horseIdx: number;
  wallCount: number;
  kingTotal: number;
  isCornerTwice: boolean;
}

const WALL_ROOM_ORDER: Array<{ wall: WallName; rooms: number[] }> = [
  { wall: 'top', rooms: [0, 1, 2, 3] },
  { wall: 'right', rooms: [3, 4, 5, 6] },
  { wall: 'bottom', rooms: [6, 7, 8, 9] },
  { wall: 'left', rooms: [9, 10, 11, 0] },
];

const buildCountingSteps = (boardRooms: number[]): CountingStep[] => {
  const steps: CountingStep[] = [];
  const seenCorners = new Set<number>();
  let kingTotal = 0;

  for (const { wall, rooms } of WALL_ROOM_ORDER) {
    let wallCount = 0;
    for (const roomIdx of rooms) {
      const cnt = boardRooms[roomIdx] ?? 0;
      const isCorner = CORNER_INDICES.has(roomIdx);
      const isCornerTwice = isCorner && seenCorners.has(roomIdx) && cnt > 0;
      for (let h = 0; h < cnt; h++) {
        wallCount += 1;
        kingTotal += 1;
        steps.push({
          wall,
          roomIdx,
          horseIdx: h,
          wallCount,
          kingTotal,
          isCornerTwice,
        });
      }
      if (isCorner && cnt > 0) {
        seenCorners.add(roomIdx);
      }
    }
  }
  return steps;
};

const DEMO_18_STEPS = buildCountingSteps(DEMO_18_ROOMS);

// King Image with crisp SVG fallback
const KingImage: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`${className} rounded-full bg-amber-100 border-2 border-amber-400 flex items-center justify-center text-2xl`}>
        👑
      </div>
    );
  }
  return (
    <img
      src={KING_PNG}
      alt="The King"
      onError={() => setFailed(true)}
      className={`${className} object-contain drop-shadow-sm select-none pointer-events-none`}
    />
  );
};

// Horse Image with crisp SVG fallback
const HorseImage: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={`${className} inline-flex items-center justify-center text-sm`}>
        🐎
      </span>
    );
  }
  return (
    <img
      src={HORSE_PNG}
      alt="Horse"
      onError={() => setFailed(true)}
      className={`${className} object-contain drop-shadow-2xs select-none pointer-events-none`}
    />
  );
};

export const Page24: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page24Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  // Teach-18 horse-by-horse counting state
  const [demoStepIdx, setDemoStepIdx] = useState<number | null>(null);
  const [demoDone, setDemoDone] = useState<boolean>(false);
  const demoTimersRef = useRef<number[]>([]);

  // Active interactive level rooms (for play-16 / play-12 / play-10)
  const [rooms, setRooms] = useState<number[]>([...EMPTY_ROOMS]);
  const [hoverRoom, setHoverRoom] = useState<number | null>(null);
  const [showClue, setShowClue] = useState<boolean>(false);
  const [playCountStep, setPlayCountStep] = useState<CountingStep | null>(null);
  const playTimersRef = useRef<number[]>([]);

  const isPlayStage = stage === 'play-16' || stage === 'play-12' || stage === 'play-10';
  const activeLevel = isPlayStage ? PLAY_LEVELS[stage] : null;
  const playSums = getSideSums(rooms);
  const waitingCount = activeLevel ? activeLevel.target - playSums.total : 0;
  const isPlayWon =
    !!activeLevel &&
    waitingCount === 0 &&
    playSums.top === 5 &&
    playSums.right === 5 &&
    playSums.bottom === 5 &&
    playSums.left === 5;

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
  }, []);

  const clearPlayTimers = useCallback(() => {
    playTimersRef.current.forEach((id) => window.clearTimeout(id));
    playTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearDemoTimers();
      clearPlayTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearDemoTimers, clearPlayTimers]);

  // Viewport scaling for 1040x590 full-screen canvas
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      setBoardScale(Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15));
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

  // Trigger animated horse-by-horse counting in teach-18 stage
  const runDemoSweep = useCallback(() => {
    clearDemoTimers();
    setDemoDone(false);
    setDemoStepIdx(0);
    DEMO_18_STEPS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setDemoStepIdx(idx);
      }, idx * 290);
      demoTimersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDemoStepIdx(null);
      setDemoDone(true);
    }, DEMO_18_STEPS.length * 290 + 250);
    demoTimersRef.current.push(endId);
  }, [clearDemoTimers]);

  useEffect(() => {
    if (stage === 'teach-18') {
      const initTimer = window.setTimeout(() => runDemoSweep(), 350);
      demoTimersRef.current.push(initTimer);
    } else {
      clearDemoTimers();
      setDemoStepIdx(null);
      setDemoDone(false);
    }
  }, [stage, runDemoSweep, clearDemoTimers]);

  // Start a specific playable level cleanly
  const startPlayStage = (targetStage: 'play-16' | 'play-12' | 'play-10') => {
    clearPlayTimers();
    setRooms([...PLAY_LEVELS[targetStage].initialRooms]);
    setHoverRoom(null);
    setShowClue(false);
    setPlayCountStep(null);
    setStage(targetStage);
  };

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'teach-18') {
      clearDemoTimers();
      setDemoStepIdx(null);
      setDemoDone(true);
    } else if (activeLevel) {
      setRooms([...activeLevel.solutionRooms]);
      setShowClue(false);
    }
  }, [revealAnswers, stage, activeLevel, clearDemoTimers]);

  // Animated horse-by-horse King inspection when a level is solved
  useEffect(() => {
    clearPlayTimers();
    setPlayCountStep(null);
    if (!isPlayStage || !isPlayWon) return;

    const steps = buildCountingSteps(rooms);
    steps.forEach((step, idx) => {
      const id = window.setTimeout(() => setPlayCountStep(step), idx * 210);
      playTimersRef.current.push(id);
    });
    const doneId = window.setTimeout(() => setPlayCountStep(null), steps.length * 210 + 300);
    playTimersRef.current.push(doneId);

    if (stage === 'play-10') {
      markCompleted('page-24');
    }
  }, [isPlayStage, isPlayWon, stage, rooms, clearPlayTimers, markCompleted]);

  const handleAddHorse = (roomIdx: number) => {
    if (!activeLevel || isPlayWon) return;
    setRooms((prev) => {
      const total = prev.reduce((a, b) => a + b, 0);
      if (total >= activeLevel.target || prev[roomIdx] >= 5) return prev;
      const next = [...prev];
      next[roomIdx] += 1;
      return next;
    });
  };

  const handleRemoveHorse = (roomIdx: number) => {
    if (!activeLevel || isPlayWon) return;
    setRooms((prev) => {
      if (prev[roomIdx] <= 0) return prev;
      const next = [...prev];
      next[roomIdx] -= 1;
      return next;
    });
  };

  const activeDemoStep = demoStepIdx !== null ? DEMO_18_STEPS[demoStepIdx] ?? null : null;
  const demoKingTotal = demoDone ? 20 : activeDemoStep ? activeDemoStep.kingTotal : 0;

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('teach-18');
      } else if (stage === 'teach-18' && demoDone) {
        setStage('ask-16');
      } else if (stage === 'ask-16') {
        startPlayStage('play-16');
      } else if (stage === 'play-16' && isPlayWon) {
        setStage('ask-12');
      } else if (stage === 'ask-12') {
        startPlayStage('play-12');
      } else if (stage === 'play-12' && isPlayWon) {
        setStage('ask-10');
      } else if (stage === 'ask-10') {
        startPlayStage('play-10');
      } else if (stage === 'play-10' && isPlayWon) {
        markCompleted('page-24');
        setStage('complete');
      }
    },
    () => {
      if (stage === 'complete') {
        startPlayStage('play-10');
      } else if (stage === 'play-10') {
        setStage('ask-10');
      } else if (stage === 'ask-10') {
        startPlayStage('play-12');
      } else if (stage === 'play-12') {
        setStage('ask-12');
      } else if (stage === 'ask-12') {
        startPlayStage('play-16');
      } else if (stage === 'play-16') {
        setStage('ask-16');
      } else if (stage === 'ask-16') {
        setStage('teach-18');
      } else if (stage === 'teach-18') {
        setStage('intro');
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  // Render Chopat Board (used in both teach-18 with DEMO_18_ROOMS and play-16/12/10)
  const renderChopatBoard = (
    boardRooms: number[],
    mode: 'demo' | 'play',
    activeStep: CountingStep | null,
    clueRooms: number[] = []
  ) => {
    const sums = getSideSums(boardRooms);
    const waiting = activeLevel ? activeLevel.target - sums.total : 0;
    const isInteractive = mode === 'play' && !isPlayWon;
    const hoveredWalls = hoverRoom !== null && isInteractive ? ROOM_WALLS[hoverRoom] : [];
    const activeWall = activeStep?.wall ?? null;

    const wallPill = (
      wall: WallName,
      label: string,
      val: number,
      arrowIcon: React.ReactNode
    ) => {
      const isActive = activeWall === wall || hoveredWalls.includes(wall);
      const isFive = val === 5;
      const isOver = val > 5;
      return (
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-xs font-extrabold tabular-nums transition-all shadow-2xs ${
            isActive
              ? 'bg-blue-600 border-blue-700 text-white scale-105'
              : isFive
              ? 'bg-emerald-500 border-emerald-600 text-white'
              : isOver
              ? 'bg-rose-500 border-rose-600 text-white'
              : 'bg-white border-amber-300 text-amber-950'
          }`}
        >
          {arrowIcon}
          <span>{label}:</span>
          <span>{val}/5</span>
        </div>
      );
    };

    const renderRoom = (idx: number) => {
      const count = boardRooms[idx];
      const isCorner = CORNER_INDICES.has(idx);
      const isRoomWithActiveHorse = activeStep !== null && activeStep.roomIdx === idx;
      const isCornerPointed =
        isCorner &&
        (isRoomWithActiveHorse ||
          (mode === 'demo' && demoDone && (idx === 0 || idx === 6)));
      const isHint = showClue && clueRooms.includes(idx) && isInteractive;
      const canAdd = isInteractive && waiting > 0 && count < 5;
      const canRemove = isInteractive && count > 0;

      // Adapt horse size smoothly so even 5 horses fit inside the stall with zero clipping
      const horseSizeClass =
        count === 1
          ? 'w-10 h-10'
          : count === 2
          ? 'w-7 h-7'
          : count <= 4
          ? 'w-6 h-6'
          : 'w-[20px] h-[20px]';

      return (
        <div
          key={idx}
          data-no-tap="true"
          onMouseEnter={() => isInteractive && setHoverRoom(idx)}
          onMouseLeave={() => isInteractive && setHoverRoom(null)}
          className={`relative rounded-xl border-2 p-1 flex flex-col items-center justify-between overflow-visible transition-all ${
            isHint
              ? 'bg-amber-200 border-amber-500 ring-4 ring-amber-300 animate-pulse'
              : isCorner
              ? 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] border-amber-500/80'
              : 'bg-[#FFFDF7] border-amber-300/80'
          }`}
        >
          {/* Decorative diagonal Chopat cross-lines inside Corner tiles */}
          {isCorner && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-25 rounded-xl overflow-hidden"
              aria-hidden="true"
            >
              <line x1="0" y1="0" x2="100" y2="100" stroke="#B45309" strokeWidth="2.5" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#B45309" strokeWidth="2.5" />
            </svg>
          )}

          {/* Pointer Arrow on Active Corner during counting or completion */}
          {isCornerPointed && (
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full text-[9px] font-black whitespace-nowrap shadow-xs border ${
                activeStep?.isCornerTwice || (mode === 'demo' && demoDone)
                  ? 'bg-amber-500 border-amber-700 text-white'
                  : 'bg-blue-600 border-blue-800 text-white'
              }`}
            >
              {activeStep?.isCornerTwice || (mode === 'demo' && demoDone) ? '★ 2× Count!' : '↘ Corner'}
            </motion.div>
          )}

          {/* Subtle Top Strip: Star/Count on Left, Remove button on Right */}
          <div className="relative z-10 w-full flex items-center justify-between px-0.5 min-h-[18px]">
            <div className="flex items-center gap-1">
              {isCorner && <Star size={10} className="fill-amber-600 text-amber-700 shrink-0" />}
              {count > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-900/10 text-[10px] font-black text-amber-950 tabular-nums leading-tight">
                  {count}
                </span>
              )}
            </div>

            {canRemove && (
              <button
                type="button"
                onClick={() => handleRemoveHorse(idx)}
                title="Remove 1 horse"
                className="w-5 h-5 rounded-full bg-white/90 hover:bg-rose-100 border border-rose-300 text-rose-600 flex items-center justify-center cursor-pointer shadow-2xs"
              >
                <Minus size={11} />
              </button>
            )}
          </div>

          {/* Room Body (Individual Horse PNG highlights one by one during counting!) */}
          <button
            type="button"
            disabled={!canAdd}
            onClick={() => handleAddHorse(idx)}
            className={`relative z-10 w-full flex-1 flex items-center justify-center rounded-lg transition-colors ${
              canAdd ? 'hover:bg-amber-400/20 active:scale-95 cursor-pointer' : 'cursor-default'
            }`}
          >
            {count === 0 ? (
              canAdd ? (
                <span className="text-[11px] font-extrabold text-amber-800/80">+ Drop</span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300/70" />
              )
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-[78px] px-0.5">
                {Array.from({ length: count }, (_, i) => {
                  const isThisHorseActive =
                    isRoomWithActiveHorse && activeStep?.horseIdx === i;
                  return (
                    <div
                      key={i}
                      className={`relative inline-flex items-center justify-center transition-all duration-150 ${
                        isThisHorseActive
                          ? 'scale-125 z-30 rounded-full bg-yellow-200 ring-2 ring-blue-600 p-0.5 shadow-md'
                          : ''
                      }`}
                    >
                      <HorseImage className={horseSizeClass} />
                      {isThisHorseActive && activeStep && (
                        <span className="absolute -top-2.5 -right-2 px-1 min-w-[16px] h-[16px] rounded-full bg-blue-600 text-white text-[9px] font-black flex items-center justify-center shadow-xs tabular-nums">
                          {activeStep.kingTotal}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </button>
        </div>
      );
    };

    return (
      <div data-no-tap="true" className="flex flex-col items-center gap-1.5">
        {/* Top Arrow + Wall Counter */}
        <div>{wallPill('top', 'Top', sums.top, <ArrowRight size={13} />)}</div>

        <div className="flex items-center gap-2.5">
          {/* Left Arrow + Wall Counter */}
          <div>{wallPill('left', 'Left', sums.left, <ArrowUp size={13} />)}</div>

          {/* Authentic Carved Rosewood & Sandstone 4x4 Royal Chopat Board + Wall Directional Arrow */}
          <div className="relative w-[444px] h-[444px]">
            {/* Directional SVG Arrow Along the Active Wall During Horse-by-Horse Counting */}
            {activeWall && (
              <svg
                viewBox="0 0 444 444"
                className="pointer-events-none absolute -inset-2.5 w-[464px] h-[464px] z-30 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="king-wall-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="5"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 Z" fill="#2563EB" />
                  </marker>
                </defs>
                {activeWall === 'top' && (
                  <motion.line
                    key="arr-top"
                    x1="34"
                    y1="-4"
                    x2="404"
                    y2="-4"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'right' && (
                  <motion.line
                    key="arr-right"
                    x1="448"
                    y1="34"
                    x2="448"
                    y2="404"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'bottom' && (
                  <motion.line
                    key="arr-bottom"
                    x1="404"
                    y1="448"
                    x2="34"
                    y2="448"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                  />
                )}
                {activeWall === 'left' && (
                  <motion.line
                    key="arr-left"
                    x1="-4"
                    y1="404"
                    x2="-4"
                    y2="34"
                    stroke="#2563EB"
                    strokeWidth="4"
                    strokeLinecap="round"
                    markerEnd="url(#king-wall-arrow)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                  />
                )}
              </svg>
            )}

            <div className="w-full h-full rounded-3xl bg-gradient-to-br from-[#9A3412] via-[#78350F] to-[#451A03] border-4 border-amber-400/90 shadow-xl p-3 grid grid-cols-4 grid-rows-4 gap-2">
            {renderRoom(0)}
            {renderRoom(1)}
            {renderRoom(2)}
            {renderRoom(3)}

            {renderRoom(11)}
            {/* Center Royal Darbar Courtyard with King PNG */}
            <div className="relative col-span-2 row-span-2 rounded-2xl bg-gradient-to-b from-[#FFFBEB] to-[#FFFDF7] border-2 border-amber-500/80 p-2 flex flex-col items-center justify-center text-center shadow-inner overflow-hidden">
              {/* Subtle Royal Courtyard Border Flourish */}
              <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-amber-400/60" />

              <KingImage className="w-24 h-24 relative z-10" />
              {mode === 'demo' ? (
                <div className="relative z-10 mt-0.5">
                  <div className="text-xs font-extrabold text-amber-950 tabular-nums">
                    King counts: <span className="text-blue-700 text-base">{demoKingTotal}</span>
                  </div>
                  <div className="text-[11px] font-bold text-amber-800/75 tabular-nums">
                    Real horses: 18
                  </div>
                </div>
              ) : isPlayWon ? (
                <div className="relative z-10 mt-0.5">
                  <div className="text-sm font-black text-emerald-700">
                    King counts 20!
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 tabular-nums">
                    Real horses: {sums.total}
                  </div>
                </div>
              ) : (
                <div className="relative z-10 mt-0.5">
                  <div className="text-xs font-extrabold text-amber-950 tabular-nums">
                    Inside Chopat: {sums.total} / {activeLevel?.target}
                  </div>
                  <div className="text-[10px] font-bold text-amber-700">
                    ★ Golden Corners count 2×
                  </div>
                </div>
              )}
            </div>
            {renderRoom(4)}

            {renderRoom(10)}
            {renderRoom(5)}

            {renderRoom(9)}
            {renderRoom(8)}
            {renderRoom(7)}
            {renderRoom(6)}
            </div>
          </div>

          {/* Right Arrow + Wall Counter */}
          <div>{wallPill('right', 'Right', sums.right, <ArrowDown size={13} />)}</div>
        </div>

        {/* Bottom Arrow + Wall Counter */}
        <div>{wallPill('bottom', 'Bottom', sums.bottom, <ArrowLeft size={13} />)}</div>
      </div>
    );
  };

  // Clean Full-Screen Question Prompt Helper for 16 -> 12 -> 10 transitions
  const renderAskScreen = (
    count: 16 | 12 | 10,
    nextPlay: 'play-16' | 'play-12' | 'play-10',
    subtitle: string
  ) => (
    <motion.div
      key={`ask-${count}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="w-full max-w-3xl mx-auto my-auto flex flex-col items-center text-center px-6"
    >
      <div className="flex items-center justify-center gap-5 mb-4">
        <KingImage className="w-28 h-28" />
        <div className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200">
          <HorseImage className="w-10 h-10" />
          <span className="text-2xl font-black text-amber-900 tabular-nums">× {count}</span>
        </div>
      </div>

      <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-snug mb-3 text-balance">
        Can you do the same with only{' '}
        <span className="text-blue-600 whitespace-nowrap">{count} horses</span> — and the King STILL counts{' '}
        <span className="text-emerald-600 whitespace-nowrap">20</span>?
      </h1>

      <p className="text-base sm:text-xl text-slate-600 mb-7 max-w-xl">{subtitle}</p>

      <button
        type="button"
        onClick={() => startPlayStage(nextPlay)}
        className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg cursor-pointer shadow-sm"
      >
        <Play size={19} />
        <span>Try with {count} Horses</span>
      </button>
    </motion.div>
  );

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden bg-gradient-to-b from-amber-50/40 via-white to-sky-50/40 px-4"
    >
      <AnimatePresence mode="wait">
        {/* ================= STAGE 1: INTRO ("LET'S PLAY KING & HORSE GAME!") ================= */}
        {stage === 'intro' && (
          <motion.div
            key="p24-intro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-3xl mx-auto my-auto flex flex-col items-center text-center px-6"
          >
            <div className="flex items-center justify-center gap-6 mb-4">
              <KingImage className="w-32 h-32 sm:w-36 sm:h-36" />
              <HorseImage className="w-28 h-28 sm:w-32 sm:h-32" />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Let&apos;s Play the <span className="text-amber-600">King</span> &amp;{' '}
              <span className="text-blue-600">Horses</span> Game!
            </h1>

            <p className="text-base sm:text-xl text-slate-600 max-w-xl mb-7">
              Watch how a clever caretaker tricks the King into counting <strong className="whitespace-nowrap">20 horses</strong>{' '}
              even when horses are missing!
            </p>

            <button
              type="button"
              onClick={() => setStage('teach-18')}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg transition-colors cursor-pointer shadow-sm"
            >
              <Play size={19} />
              <span>Start Game</span>
            </button>
          </motion.div>
        )}

        {/* ================= STAGE 2: TEACH 18 HORSES CHOPAT WITH ANIMATED ARROWS ================= */}
        {stage === 'teach-18' && (
          <motion.div
            key="p24-teach-18"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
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
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3"
            >
              {/* TOP BAR */}
              <div className="flex items-center justify-between gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setStage('intro')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Back</span>
                </button>

                <span className="px-4 py-1 rounded-full text-xs font-extrabold bg-amber-100 border border-amber-300 text-amber-900">
                  Secret Trick · Only 18 Horses, Looks Like 20!
                </span>

                <button
                  type="button"
                  onClick={runDemoSweep}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-blue-700 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Count Again</span>
                </button>
              </div>

              {/* MAIN SPLIT: BIG CHOPAT BOARD LEFT + EXPLANATION RIGHT */}
              <div className="flex-1 grid grid-cols-[1.2fr_0.95fr] gap-6 items-center my-2 min-h-0">
                <div className="flex items-center justify-center">
                  {renderChopatBoard(DEMO_18_ROOMS, 'demo', activeDemoStep)}
                </div>

                <div className="flex flex-col items-start text-left pr-2 gap-4">
                  <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
                    The King has ONLY <span className="text-blue-600 whitespace-nowrap">18 horses</span> — why does he
                    count <span className="text-emerald-600 whitespace-nowrap">20</span>?
                  </h2>

                  <div className="w-full rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 text-sm font-semibold text-amber-950 space-y-2">
                    <div className="flex items-center gap-2">
                      <Star size={16} className="fill-amber-500 text-amber-600 shrink-0" />
                      <span>
                        <strong>Corner horses are counted TWICE!</strong>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                      Every horse in a Golden Corner sits on TWO walls at once! Watch each horse get
                      counted one by one — Top-Left (<strong>1</strong>) and Bottom-Right (
                      <strong>1</strong>) are counted twice, making 18 look like <strong>20</strong>!
                    </p>
                  </div>

                  {activeDemoStep && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm font-bold tabular-nums">
                      <span>
                        Counting {activeDemoStep.wall.toUpperCase()} wall: Horse #{activeDemoStep.kingTotal}
                        {activeDemoStep.isCornerTwice ? ' (Corner counted a 2nd time!)' : ''}
                      </span>
                    </div>
                  )}

                  {demoDone && (
                    <motion.button
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      type="button"
                      onClick={() => setStage('ask-16')}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base cursor-pointer shadow-sm"
                    >
                      <span>Got It! Next Challenge</span>
                      <ArrowRight size={18} />
                    </motion.button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ================= QUESTION BRIDGES (16 -> 12 -> 10) ================= */}
        {stage === 'ask-16' &&
          renderAskScreen(
            16,
            'play-16',
            'Each wall still needs 5 horses — use the Golden Corners to fool the King!'
          )}

        {stage === 'ask-12' &&
          renderAskScreen(
            12,
            'play-12',
            'Put more horses inside Golden Corners (★) so all 4 walls still count 5!'
          )}

        {stage === 'ask-10' &&
          renderAskScreen(
            10,
            'play-10',
            'Final Challenge! Can you fool the King with ONLY 10 horses left?'
          )}

        {/* ================= INTERACTIVE PLAY STAGES (16, 12, 10) ================= */}
        {isPlayStage && activeLevel && (
          <motion.div
            key={activeLevel.stage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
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
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3"
            >
              {/* TOP HUD */}
              <div className="flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStage(activeLevel.askStage)}
                    className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-4 py-1.5 rounded-full text-xs font-extrabold bg-blue-50 border border-blue-200 text-blue-700">
                    {activeLevel.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClue((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      showClue
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Lightbulb size={14} className="text-amber-500" />
                    <span>Hint</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRooms([...activeLevel.solutionRooms])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-emerald-700 cursor-pointer"
                  >
                    <Sparkles size={14} />
                    <span>Solve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startPlayStage(activeLevel.stage)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* MAIN ARENA: BIG CHOPAT LEFT + MINI 18-CHOPAT & BARN TRAY RIGHT */}
              <div className="flex-1 grid grid-cols-[1.22fr_0.95fr] gap-6 items-center my-2 min-h-0">
                <div className="flex items-center justify-center">
                  {renderChopatBoard(rooms, 'play', playCountStep, activeLevel.hintRooms)}
                </div>

                <div className="flex flex-col items-start text-left pr-2 gap-4">
                  <div>
                    <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
                      Use <span className="text-blue-600 whitespace-nowrap">{activeLevel.target} horses</span> so every
                      wall has <span className="text-emerald-600 whitespace-nowrap">5</span>!
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Tap any room inside the Chopat to place a horse — use{' '}
                      <strong className="text-amber-700">★ Golden Corners</strong> to count twice!
                    </p>
                  </div>

                  {/* Barn Tray */}
                  <div className="w-full rounded-2xl bg-white border border-slate-200 p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
                      <span>Horses Outside (Tap room to drop 1):</span>
                      <span className={waitingCount === 0 ? 'text-emerald-600' : 'text-blue-600'}>
                        {waitingCount === 0 ? 'All Placed ✓' : `${waitingCount} left`}
                      </span>
                    </div>
                    {waitingCount === 0 ? (
                      <div className="min-h-[42px] flex items-center">
                        <span className="text-xs font-bold text-emerald-700">
                          All {activeLevel.target} horses are inside the Chopat!
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-5 gap-2">
                        {Array.from({ length: waitingCount }, (_, i) => (
                          <div
                            key={i}
                            className="h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center"
                          >
                            <HorseImage className="w-7 h-7" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {showClue && !isPlayWon && (
                    <div className="w-full p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
                      {activeLevel.clueText}
                    </div>
                  )}

                  {isPlayWon && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="w-full p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300"
                    >
                      <div className="flex items-start gap-2 text-emerald-900 font-bold text-xs sm:text-sm mb-3">
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>{activeLevel.winText}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeLevel.nextStage === 'complete') {
                            markCompleted('page-24');
                            setStage('complete');
                          } else {
                            setStage(activeLevel.nextStage);
                          }
                        }}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                      >
                        <span>
                          {activeLevel.nextStage === 'complete'
                            ? 'Finish First Chapter!'
                            : 'Next Challenge'}
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ================= FINAL STAGE: FIRST CHAPTER DONE CONGRATULATIONS ================= */}
        {stage === 'complete' && (
          <motion.div
            key="p24-complete"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-2xl mx-auto my-auto flex flex-col items-center text-center px-6"
          >
            <div className="flex items-center justify-center gap-4 mb-3">
              <KingImage className="w-24 h-24" />
              <Mascot3D mood="dance" width={128} height={136} />
              <HorseImage className="w-24 h-24" />
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold mb-3">
              <Trophy size={15} className="text-amber-600" />
              <span>Chapter 1 Complete!</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Congratulations! Your{' '}
              <span className="text-emerald-600">First Chapter is Done</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl mb-6">
              You mastered the King&apos;s Horses puzzle — proving how{' '}
              <strong>18, 16, 12, and even <span className="whitespace-nowrap">10 horses</span></strong> can still look like <strong>20</strong>{' '}
              using double-counted corners!
            </p>

            <button
              type="button"
              onClick={() => setStage('intro')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 hover:border-slate-300 font-bold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw size={16} />
              <span>Play Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
