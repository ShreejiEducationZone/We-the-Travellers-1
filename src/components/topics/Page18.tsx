import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page18Stage = 'intro' | 'play' | 'complete';
type Bank = 'left' | 'right';
type ItemId = 'lion' | 'sheep' | 'grass';

interface GameSnapshot {
  positions: Record<ItemId, Bank>;
  boatSide: Bank;
  passenger: ItemId | null;
  trips: number;
}

const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const ALL_ITEMS: ItemId[] = ['lion', 'sheep', 'grass'];

const ITEM_META: Record<ItemId, { label: string; badgeClass: string }> = {
  lion: { label: 'Lion', badgeClass: 'bg-amber-50 border-amber-300 text-amber-900' },
  sheep: { label: 'Sheep', badgeClass: 'bg-slate-50 border-slate-300 text-slate-900' },
  grass: { label: 'Grass', badgeClass: 'bg-emerald-50 border-emerald-300 text-emerald-900' },
};

const INITIAL_STATE: GameSnapshot = {
  positions: { lion: 'left', sheep: 'left', grass: 'left' },
  boatSide: 'left',
  passenger: null,
  trips: 0,
};

const SOLUTION_STEPS: Array<{ passenger: ItemId | null; to: Bank; label: string }> = [
  { passenger: 'sheep', to: 'right', label: '1. Take Sheep across (Lion & Grass stay safe).' },
  { passenger: null, to: 'left', label: '2. Boatman rows back alone.' },
  { passenger: 'lion', to: 'right', label: '3. Take Lion across.' },
  { passenger: 'sheep', to: 'left', label: '4. Bring Sheep back so Lion cannot eat it.' },
  { passenger: 'grass', to: 'right', label: '5. Take Grass across (Lion & Grass stay safe).' },
  { passenger: null, to: 'left', label: '6. Boatman rows back alone.' },
  { passenger: 'sheep', to: 'right', label: '7. Take Sheep across — everyone is safe in 7 trips!' },
];

// Check if the shore the boatman just left has an unsafe pair unattended
const checkHazard = (positions: Record<ItemId, Bank>, boatSide: Bank): string | null => {
  const unattendedBank: Bank = boatSide === 'left' ? 'right' : 'left';
  const leftAlone = ALL_ITEMS.filter((id) => positions[id] === unattendedBank);

  if (leftAlone.includes('lion') && leftAlone.includes('sheep')) {
    return 'Oh no! The Lion was left alone with the Sheep — the Lion ate the Sheep!';
  }
  if (leftAlone.includes('sheep') && leftAlone.includes('grass')) {
    return 'Oh no! The Sheep was left alone with the Grass — the Sheep ate the Grass!';
  }
  return null;
};

// Expressive custom SVG character artwork
const CharacterSprite: React.FC<{ id: ItemId; size?: number }> = ({ id, size = 72 }) => {
  if (id === 'lion') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {/* Tail */}
        <path d="M56 54 C68 50 72 38 66 32" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="66" cy="31" rx="4" ry="5" fill="#78350F" />
        {/* Body */}
        <ellipse cx="42" cy="54" rx="18" ry="13" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        {/* Paws */}
        <ellipse cx="32" cy="66" rx="5.5" ry="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" />
        <ellipse cx="50" cy="66" rx="5.5" ry="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" />
        {/* Mane */}
        <circle cx="36" cy="32" r="19" fill="#92400E" />
        <circle cx="36" cy="32" r="16" fill="#B45309" />
        {/* Ears */}
        <circle cx="24" cy="18" r="4.5" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        <circle cx="48" cy="18" r="4.5" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        {/* Face */}
        <circle cx="36" cy="33" r="12.5" fill="#FBBF24" />
        <circle cx="31.5" cy="30" r="2" fill="#0F172A" />
        <circle cx="40.5" cy="30" r="2" fill="#0F172A" />
        <path d="M33 35 L39 35 L36 39 Z" fill="#78350F" />
        <path d="M32 40 Q36 43 40 40" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'sheep') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {/* Legs */}
        <line x1="30" y1="54" x2="29" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="39" y1="55" x2="39" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="48" y1="55" x2="48" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="56" y2="67" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        {/* Fluffy Wool Body */}
        <circle cx="34" cy="43" r="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="46" cy="40" r="13" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="55" cy="45" r="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
        <circle cx="44" cy="48" r="12" fill="#FFFFFF" />
        <circle cx="33" cy="48" r="10" fill="#FFFFFF" />
        {/* Fluffy Head Wool */}
        <circle cx="27" cy="27" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Cute Black Face & Ears */}
        <ellipse cx="19" cy="32" rx="5.5" ry="3" transform="rotate(-20 19 32)" fill="#1E293B" />
        <ellipse cx="36" cy="32" rx="5.5" ry="3" transform="rotate(20 36 32)" fill="#1E293B" />
        <ellipse cx="27.5" cy="37" rx="9" ry="10.5" fill="#1E293B" />
        <circle cx="24" cy="35" r="2" fill="#FFFFFF" />
        <circle cx="31" cy="35" r="2" fill="#FFFFFF" />
        <circle cx="24.4" cy="35" r="1" fill="#0F172A" />
        <circle cx="31.4" cy="35" r="1" fill="#0F172A" />
        <path d="M25 41 Q27.5 43.5 30 41" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Bundle of Grass
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      {/* Grass blades fan */}
      <path d="M16 58 L24 22 L32 58 Z" fill="#16A34A" />
      <path d="M25 58 L35 16 L44 58 Z" fill="#22C55E" />
      <path d="M36 58 L46 18 L55 58 Z" fill="#15803D" />
      <path d="M46 58 L57 24 L64 58 Z" fill="#22C55E" />
      {/* Tied bundle base */}
      <path d="M15 48 Q40 42 65 48 L62 63 Q40 67 18 63 Z" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
      {/* Golden rope tie */}
      <rect x="17" y="47" width="46" height="6" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
      <circle cx="40" cy="50" r="3.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.4" />
    </svg>
  );
};

export const Page18: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page18Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [game, setGame] = useState<GameSnapshot>(INITIAL_STATE);
  const [history, setHistory] = useState<GameSnapshot[]>([]);
  const [isRowing, setIsRowing] = useState<boolean>(false);
  const [hazardMsg, setHazardMsg] = useState<string | null>(null);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [isAutoSolving, setIsAutoSolving] = useState<boolean>(false);
  const [autoStepLabel, setAutoStepLabel] = useState<string | null>(null);

  const rowTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    if (rowTimerRef.current) {
      window.clearTimeout(rowTimerRef.current);
      rowTimerRef.current = null;
    }
    autoTimersRef.current.forEach((t) => window.clearTimeout(t));
    autoTimersRef.current = [];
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

  useEffect(() => {
    if (revealAnswers && stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  const handleReset = useCallback(() => {
    clearTimers();
    setIsAutoSolving(false);
    setAutoStepLabel(null);
    setIsRowing(false);
    setHazardMsg(null);
    setHistory([]);
    setGame(INITIAL_STATE);
    setShowClue(false);
    setShowAnswer(false);
  }, [clearTimers]);

  const handleUndo = () => {
    if (isRowing || isAutoSolving || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    setHazardMsg(null);
  };

  // Load or unload passenger on the boat's current bank
  const handleToggleItem = (item: ItemId) => {
    if (isRowing || isAutoSolving || hazardMsg) return;

    // Clicking passenger inside the boat unloads it onto current bank
    if (game.passenger === item) {
      setGame((prev) => ({
        ...prev,
        passenger: null,
        positions: { ...prev.positions, [item]: prev.boatSide },
      }));
      return;
    }

    // Must be on the same bank where boat is docked
    if (game.positions[item] !== game.boatSide) return;

    setGame((prev) => {
      const nextPositions = { ...prev.positions };
      if (prev.passenger) {
        nextPositions[prev.passenger] = prev.boatSide;
      }
      return {
        ...prev,
        passenger: item,
        positions: nextPositions,
      };
    });
  };

  // Row boat across to opposite shore
  const handleCrossRiver = () => {
    if (isRowing || isAutoSolving || hazardMsg) return;

    const snapshot = {
      ...game,
      positions: { ...game.positions },
    };
    const nextSide: Bank = game.boatSide === 'left' ? 'right' : 'left';

    setHistory((h) => [...h, snapshot]);
    setIsRowing(true);
    setShowClue(false);

    // Move passenger immediately with the boat visually, then land on arrival
    rowTimerRef.current = window.setTimeout(() => {
      const nextPositions = { ...snapshot.positions };
      if (snapshot.passenger) {
        nextPositions[snapshot.passenger] = nextSide;
      }

      const nextTrips = snapshot.trips + 1;
      const hazard = checkHazard(nextPositions, nextSide);

      setGame({
        positions: nextPositions,
        boatSide: nextSide,
        passenger: null,
        trips: nextTrips,
      });
      setIsRowing(false);

      if (hazard) {
        setHazardMsg(hazard);
      } else if (
        nextPositions.lion === 'right' &&
        nextPositions.sheep === 'right' &&
        nextPositions.grass === 'right'
      ) {
        markCompleted('page-18');
        rowTimerRef.current = window.setTimeout(() => {
          setStage('complete');
        }, 550);
      }
    }, 760);
  };

  // Animated 7-step slow auto-solution demo
  const handlePlayAutoSolution = () => {
    if (isAutoSolving) {
      handleReset();
      return;
    }
    handleReset();
    setShowAnswer(false);
    setShowClue(false);
    setIsAutoSolving(true);

    let currentPos: Record<ItemId, Bank> = { lion: 'left', sheep: 'left', grass: 'left' };
    let currentSide: Bank = 'left';

    SOLUTION_STEPS.forEach((step, idx) => {
      const stepBase = idx * 2000;
      const loadTime = stepBase + 350;
      const rowStartTime = stepBase + 850;
      const arriveTime = stepBase + 1700;

      const t1 = window.setTimeout(() => {
        setAutoStepLabel(step.label);
        if (step.passenger) {
          setGame((g) => ({ ...g, passenger: step.passenger }));
        }
      }, loadTime);

      const t2 = window.setTimeout(() => {
        setIsRowing(true);
      }, rowStartTime);

      const t3 = window.setTimeout(() => {
        if (step.passenger) {
          currentPos = { ...currentPos, [step.passenger]: step.to };
        }
        currentSide = step.to;
        setIsRowing(false);
        setGame({
          positions: { ...currentPos },
          boatSide: currentSide,
          passenger: null,
          trips: idx + 1,
        });
        if (idx === SOLUTION_STEPS.length - 1) {
          setIsAutoSolving(false);
          setAutoStepLabel(null);
          markCompleted('page-18');
          const t4 = window.setTimeout(() => setStage('complete'), 850);
          autoTimersRef.current.push(t4);
        }
      }, arriveTime);

      autoTimersRef.current.push(t1, t2, t3);
    });
  };

  // Context-aware smart clue based on current game state
  const dynamicClue = (() => {
    const { positions, boatSide } = game;
    if (
      positions.lion === 'left' &&
      positions.sheep === 'left' &&
      positions.grass === 'left'
    ) {
      return 'Take the Sheep across first! That leaves the Lion and Grass together — and Lions do not eat Grass.';
    }
    if (boatSide === 'right' && positions.sheep === 'right' && positions.lion === 'left' && positions.grass === 'left') {
      return 'Row back alone to the left shore to fetch either the Lion or the Grass.';
    }
    if (boatSide === 'right' && positions.sheep === 'right' && (positions.lion === 'right' || positions.grass === 'right')) {
      return 'Be careful! Do not leave the Sheep on the right shore with the Lion or Grass — bring the Sheep back with you!';
    }
    if (boatSide === 'left' && positions.sheep === 'left' && (positions.lion === 'right' || positions.grass === 'right')) {
      return 'Take the remaining item (Grass or Lion) to the right shore so it stays safely with the other!';
    }
    if (positions.lion === 'right' && positions.grass === 'right' && positions.sheep === 'left') {
      return boatSide === 'right'
        ? 'Almost done! Row back alone to bring the Sheep across.'
        : 'Last trip! Take the Sheep across to complete the puzzle in 7 trips!';
    }
    return 'Remember: The Sheep is the only one that cannot be left alone with either the Lion or the Grass!';
  })();

  const leftShoreItems = ALL_ITEMS.filter(
    (id) => game.positions[id] === 'left' && game.passenger !== id
  );
  const rightShoreItems = ALL_ITEMS.filter(
    (id) => game.positions[id] === 'right' && game.passenger !== id
  );

  // Boat horizontal coordinate inside 980px scene
  const boatTargetX = isRowing
    ? game.boatSide === 'left'
      ? 590
      : 210
    : game.boatSide === 'left'
    ? 210
    : 590;

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('play');
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        clearTimers();
        setStage('intro');
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden bg-gradient-to-b from-sky-200 via-sky-100 to-cyan-100 px-4 ${
        stage === 'intro' ? 'cursor-pointer' : ''
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="p18-intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={154} height={164} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Are you ready to play the{' '}
              <span className="text-blue-600">River Crossing Puzzle</span>?
            </h1>

            <p className="text-base sm:text-lg text-slate-700 max-w-xl mb-7">
              Help the boatman carry the Lion, the Sheep, and the Grass across the river safely in
              the fewest trips!
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStage('play');
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
            >
              <Play size={17} />
              <span>Let&apos;s Play</span>
            </button>
          </motion.div>
        )}

        {/* STAGE 2: GRAPHICAL RIVER CROSSING GAME */}
        {stage === 'play' && (
          <motion.div
            key="p18-play"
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
              onClick={(e) => e.stopPropagation()}
              style={{
                width: BOARD_WIDTH,
                height: BOARD_HEIGHT,
                transform: `scale(${boardScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3 cursor-default"
            >
              {/* TOP HUD */}
              <div className="flex items-start justify-between gap-4 shrink-0 z-30">
                <div className="max-w-[610px]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/90 border border-sky-200 text-blue-700">
                      River Crossing Puzzle
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/90 border border-sky-200 text-slate-700 tabular-nums">
                      Trips: {game.trips} (Best: 7)
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 leading-snug">
                    Carry the <strong>Lion</strong>, <strong>Sheep</strong> &amp;{' '}
                    <strong>Grass</strong> across — 1 at a time! Don&apos;t leave{' '}
                    <span className="text-rose-700">Lion + Sheep</span> or{' '}
                    <span className="text-rose-700">Sheep + Grass</span> alone.
                  </p>
                </div>

                {/* Controls: Clue + Answer + Undo + Reset */}
                <div className="flex items-center gap-2 relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClue((v) => !v);
                      setShowAnswer(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-xs ${
                      showClue
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Lightbulb size={13} className="text-amber-500" />
                    <span>Clue</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePlayAutoSolution}
                    title={isAutoSolving ? 'Stop Auto Play' : 'Auto Solve Slowly'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-xs ${
                      isAutoSolving
                        ? 'bg-blue-600 border-blue-700 text-white'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Play size={12} className={isAutoSolving ? 'fill-white' : 'text-blue-600'} />
                    <span>{isAutoSolving ? 'Stop' : 'Auto'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer((v) => !v);
                      setShowClue(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-xs ${
                      showAnswer
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Eye size={13} className="text-emerald-600" />
                    <span>Answer</span>
                  </button>

                  <button
                    type="button"
                    disabled={history.length === 0 || isRowing || isAutoSolving}
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-sky-200 text-xs font-semibold text-slate-700 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default shadow-xs"
                  >
                    <Undo2 size={13} />
                    <span>Undo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-sky-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-xs"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>

                  {/* CLUE POPOVER */}
                  <AnimatePresence>
                    {showClue && (
                      <motion.div
                        key="p18-clue"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-10 right-0 z-40 w-[380px] p-3.5 rounded-2xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs font-semibold shadow-lg text-left"
                      >
                        <div className="font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                          <Lightbulb size={13} className="text-amber-600" />
                          <span>Hint for your next move:</span>
                        </div>
                        {dynamicClue}
                      </motion.div>
                    )}

                    {showAnswer && (
                      <motion.div
                        key="p18-answer"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-10 right-0 z-40 w-[410px] p-4 rounded-2xl bg-white border border-emerald-300 text-slate-800 text-xs shadow-xl text-left"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-bold text-emerald-800 text-sm">
                            7-Trip Solution
                          </span>
                          <button
                            type="button"
                            onClick={handlePlayAutoSolution}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <Sparkles size={12} />
                            <span>Watch Demo</span>
                          </button>
                        </div>
                        <ul className="space-y-1 font-medium text-slate-700">
                          {SOLUTION_STEPS.map((s) => (
                            <li key={s.label}>{s.label}</li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* MAIN GRAPHICAL RIVER STAGE */}
              <div className="relative w-full h-[396px] rounded-3xl overflow-hidden border-2 border-sky-300/80 bg-gradient-to-b from-sky-200 via-sky-100 to-cyan-100 shadow-sm shrink-0">
                {/* Painted Mountain, Cloud, Banks & Water Background */}
                <svg
                  viewBox="0 0 980 396"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <defs>
                    <linearGradient id="p18Water" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="55%" stopColor="#0284C7" />
                      <stop offset="100%" stopColor="#0369A1" />
                    </linearGradient>
                    <linearGradient id="p18Mountain" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2DD4BF" />
                      <stop offset="100%" stopColor="#0F766E" />
                    </linearGradient>
                  </defs>

                  {/* Soft Clouds */}
                  <g fill="#FFFFFF" fillOpacity="0.88">
                    <ellipse cx="170" cy="68" rx="52" ry="18" />
                    <ellipse cx="195" cy="56" rx="34" ry="20" />
                    <ellipse cx="780" cy="76" rx="58" ry="18" />
                    <ellipse cx="752" cy="62" rx="36" ry="20" />
                  </g>

                  {/* Distant Mountain Peaks (NCERT Style) */}
                  <path
                    d="M 80 236 L 235 126 L 355 210 L 495 92 L 665 236 Z"
                    fill="url(#p18Mountain)"
                    fillOpacity="0.82"
                  />
                  <path
                    d="M 380 236 L 560 118 L 760 236 Z"
                    fill="#14B8A6"
                    fillOpacity="0.65"
                  />
                  <path
                    d="M 0 236 Q 150 185 320 225 T 700 220 T 980 205 L 980 250 L 0 250 Z"
                    fill="#99F6E4"
                    fillOpacity="0.55"
                  />

                  {/* Flowing River */}
                  <rect x="0" y="232" width="980" height="164" fill="url(#p18Water)" />

                  {/* Animated Water Shimmers */}
                  {[
                    [270, 266, 70],
                    [440, 294, 90],
                    [620, 272, 65],
                    [340, 336, 85],
                    [560, 348, 95],
                    [450, 370, 75],
                  ].map(([wx, wy, ww], i) => (
                    <motion.line
                      key={i}
                      x1={wx}
                      y1={wy}
                      x2={wx + ww}
                      y2={wy}
                      stroke="#E0F2FE"
                      strokeOpacity="0.48"
                      strokeWidth="3"
                      strokeLinecap="round"
                      animate={{ x: [-12, 12, -12] }}
                      transition={{ duration: 3.5 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  ))}

                  {/* Left Sandy & Grassy Riverbank */}
                  <path
                    d="M 0 224 L 222 232 C 236 234 236 250 218 256 L 178 396 L 0 396 Z"
                    fill="#D97706"
                  />
                  <path
                    d="M 0 220 L 214 230 C 228 232 225 244 206 246 L 0 246 Z"
                    fill="#4ADE80"
                  />

                  {/* Right Sandy & Grassy Riverbank */}
                  <path
                    d="M 980 224 L 758 232 C 744 234 744 250 762 256 L 802 396 L 980 396 Z"
                    fill="#D97706"
                  />
                  <path
                    d="M 980 220 L 766 230 C 752 232 755 244 774 246 L 980 246 Z"
                    fill="#4ADE80"
                  />
                </svg>

                {/* LEFT SHORE CHARACTERS */}
                <div className="absolute left-3 top-[130px] w-[205px] flex items-end justify-start gap-1 z-20">
                  {leftShoreItems.map((id) => {
                    const canBoard = game.boatSide === 'left' && !isRowing && !hazardMsg && !isAutoSolving;
                    return (
                      <motion.button
                        key={`left-${id}`}
                        layout
                        type="button"
                        onClick={() => handleToggleItem(id)}
                        disabled={!canBoard}
                        whileHover={canBoard ? { y: -5, scale: 1.05 } : undefined}
                        title={canBoard ? `Tap to put ${ITEM_META[id].label} in boat` : ITEM_META[id].label}
                        className={`flex flex-col items-center p-1 rounded-2xl transition-colors ${
                          canBoard ? 'cursor-pointer hover:bg-white/40' : 'cursor-default'
                        }`}
                      >
                        <CharacterSprite id={id} size={62} />
                        <span className="px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-slate-800 shadow-2xs -mt-1">
                          {ITEM_META[id].label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* RIGHT SHORE CHARACTERS */}
                <div className="absolute right-3 top-[130px] w-[205px] flex items-end justify-end gap-1 z-20">
                  {rightShoreItems.map((id) => {
                    const canBoard = game.boatSide === 'right' && !isRowing && !hazardMsg && !isAutoSolving;
                    return (
                      <motion.button
                        key={`right-${id}`}
                        layout
                        type="button"
                        onClick={() => handleToggleItem(id)}
                        disabled={!canBoard}
                        whileHover={canBoard ? { y: -5, scale: 1.05 } : undefined}
                        title={canBoard ? `Tap to put ${ITEM_META[id].label} in boat` : ITEM_META[id].label}
                        className={`flex flex-col items-center p-1 rounded-2xl transition-colors ${
                          canBoard ? 'cursor-pointer hover:bg-white/40' : 'cursor-default'
                        }`}
                      >
                        <CharacterSprite id={id} size={62} />
                        <span className="px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-slate-800 shadow-2xs -mt-1">
                          {ITEM_META[id].label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* ANIMATED BOAT + BOATMAN + PASSENGER */}
                <motion.div
                  animate={{
                    x: boatTargetX,
                    y: isRowing ? [210, 204, 212, 206, 210] : 210,
                  }}
                  transition={{
                    x: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
                    y: { duration: 0.72, ease: 'easeInOut' },
                  }}
                  className="absolute top-0 left-0 w-[190px] h-[110px] z-20"
                >
                  {/* Passenger sitting inside boat */}
                  {game.passenger && (
                    <button
                      type="button"
                      disabled={isRowing || isAutoSolving}
                      onClick={() => handleToggleItem(game.passenger!)}
                      title={`Tap to unload ${ITEM_META[game.passenger].label}`}
                      className={`absolute left-5 top-0 z-30 flex flex-col items-center ${
                        isRowing || isAutoSolving ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1'
                      } transition-transform`}
                    >
                      <CharacterSprite id={game.passenger} size={58} />
                    </button>
                  )}

                  {/* Wooden Boat & Boatman SVG */}
                  <svg viewBox="0 0 190 110" className="w-full h-full pointer-events-none">
                    {/* Boatman (red shirt + turban like NCERT art) */}
                    <g transform="translate(104, 14)">
                      {/* Torso */}
                      <path d="M 10 24 C 10 17 24 17 25 24 L 27 42 L 8 42 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
                      {/* Head + Turban */}
                      <circle cx="17" cy="12" r="6" fill="#FDBA74" />
                      <path d="M 10 10 C 10 3 24 3 24 10 C 24 12 10 12 10 10 Z" fill="#DC2626" />
                      {/* Arm holding oar */}
                      <path d="M 13 26 L 2 35" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
                    </g>

                    {/* Wooden Rowboat Hull */}
                    <path
                      d="M 14 52 L 176 52 L 154 80 C 130 84 60 84 36 80 Z"
                      fill="#92400E"
                      stroke="#451A03"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <path d="M 22 52 L 168 52 L 160 60 L 30 60 Z" fill="#B45309" />

                    {/* Animated Oar */}
                    <motion.g
                      animate={isRowing ? { rotate: [-14, 16, -14] } : { rotate: 0 }}
                      transition={{ duration: 0.36, repeat: isRowing ? Infinity : 0 }}
                      style={{ originX: '106px', originY: '48px' }}
                    >
                      <line x1="106" y1="48" x2="72" y2="96" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
                      <ellipse cx="70" cy="96" rx="7" ry="3.5" transform="rotate(-55 70 96)" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
                    </motion.g>
                  </svg>
                </motion.div>

                {/* HAZARD OVERLAY ALERT */}
                <AnimatePresence>
                  {hazardMsg && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs z-40 flex items-center justify-center p-4"
                    >
                      <div className="bg-white rounded-2xl border-2 border-rose-300 p-5 max-w-md text-center shadow-xl">
                        <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
                          <AlertTriangle size={22} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-1">Watch Out!</h3>
                        <p className="text-sm font-medium text-rose-700 mb-4">{hazardMsg}</p>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={handleUndo}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <Undo2 size={14} />
                            <span>Undo Last Trip</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            <RotateCcw size={14} />
                            <span>Restart</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* BOTTOM ACTION DOCK */}
              <div className="rounded-2xl bg-white/95 border border-sky-200 px-5 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0 shadow-xs">
                <div className="text-sm font-semibold text-slate-700">
                  {isAutoSolving ? (
                    <span className="text-blue-700">
                      {autoStepLabel ?? 'Auto mode: watching step-by-step solution...'}
                    </span>
                  ) : game.passenger ? (
                    <span>
                      <strong className="text-blue-700">
                        {ITEM_META[game.passenger].label}
                      </strong>{' '}
                      is in the boat — ready to row across!
                    </span>
                  ) : (
                    <span>
                      Tap an item on the{' '}
                      <strong className="text-slate-900">
                        {game.boatSide === 'left' ? 'left' : 'right'} bank
                      </strong>{' '}
                      to load it, or row across empty.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isRowing || Boolean(hazardMsg) || isAutoSolving}
                  onClick={handleCrossRiver}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold transition-colors cursor-pointer disabled:cursor-default shadow-xs"
                >
                  {game.boatSide === 'right' && <ArrowLeft size={16} />}
                  <span>
                    {game.boatSide === 'left' ? 'Row Across River' : 'Row Back'}
                  </span>
                  {game.boatSide === 'left' && <ArrowRight size={16} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: VICTORY */}
        {stage === 'complete' && (
          <motion.div
            key="p18-complete"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={144} height={152} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-2">
              Everyone Crossed <span className="text-emerald-600">Safely</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-6 max-w-md tabular-nums">
              {game.trips <= 7 ? (
                <>
                  Amazing! You solved the river crossing in{' '}
                  <strong className="text-emerald-700">{game.trips} trips</strong> — the minimum
                  possible!
                </>
              ) : (
                <>
                  You crossed safely in <strong>{game.trips} trips</strong>! Try playing again to
                  solve it in the minimum <strong>7 trips</strong>.
                </>
              )}
            </p>

            <button
              type="button"
              onClick={() => {
                handleReset();
                setStage('play');
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-sky-200 hover:border-sky-300 font-semibold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw size={15} />
              <span>Play Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
