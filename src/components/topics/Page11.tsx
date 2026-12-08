import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  Eye,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page11Stage = 'intro' | 'play' | 'complete';
type RoundStatus = 'idle' | 'jumping' | 'wrong' | 'won';

// Canonical board dimensions that scale cleanly to fit any viewport
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

// Number line horizontal geometry inside the 992x296 scene
const LINE_LEFT_X = 112;
const LINE_RIGHT_X = 880;
const LINE_WIDTH = LINE_RIGHT_X - LINE_LEFT_X; // 768px
const LINE_Y = 186;
const SEZY_WIDTH = 68;

const fmt = (n: number) => n.toLocaleString('en-IN');

interface CarrotRound {
  id: string;
  unitSingular: 'ten' | 'hundred' | 'thousand' | 'ten thousand';
  unitPlural: string;
  startNum: number;
  badgeText: string;
  questionText: React.ReactNode;
  leftVal: number;
  midVal: number;
  rightVal: number;
  minorStep: number;
  correctSide: 'left' | 'right';
  correctTarget: number;
  wrongTarget: number;
  correctJumps: number;
  wrongJumps: number;
  hopWaypointsLeft: Array<{ from: number; to: number; label: string }>;
  hopWaypointsRight: Array<{ from: number; to: number; label: string }>;
  clueText: string;
  answerText: string;
}

const buildWaypoints = (
  startNum: number,
  target: number,
  unitByOne: boolean
): Array<{ from: number; to: number; label: string }> => {
  const dir = target >= startNum ? 1 : -1;
  const total = Math.abs(target - startNum);
  if (unitByOne) {
    return Array.from({ length: total }, (_, i) => ({
      from: startNum + dir * i,
      to: startNum + dir * (i + 1),
      label: fmt(i + 1),
    }));
  }
  const p1 = startNum + Math.round((target - startNum) / 3);
  const p2 = startNum + Math.round(((target - startNum) * 2) / 3);
  return [
    { from: startNum, to: p1, label: fmt(Math.abs(p1 - startNum)) },
    { from: p1, to: p2, label: fmt(Math.abs(p2 - startNum)) },
    { from: p2, to: target, label: fmt(total) },
  ];
};

const ROUND_SPECS: Array<{
  id: string;
  unitSingular: 'ten' | 'hundred' | 'thousand' | 'ten thousand';
  unitPlural: string;
  stepSize: number;
  startNum: number;
  introNote?: boolean;
}> = [
  // 1-3: NCERT opening examples (2,346)
  { id: 'tens-1', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 2346, introNote: true },
  { id: 'hundreds-1', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 2346 },
  { id: 'thousands-1', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 2346 },

  // 4-10: Nearest Tens (10s) from small 2-digit numbers up to 5-digit TTh numbers
  { id: 'tens-2', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 14 },
  { id: 'tens-3', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 27 },
  { id: 'tens-4', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 52 },
  { id: 'tens-5', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 89 },
  { id: 'tens-6', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 472 },
  { id: 'tens-7', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 6848 },
  { id: 'tens-8', unitSingular: 'ten', unitPlural: 'Tens (10s)', stepSize: 10, startNum: 14323 },

  // 11-17: Nearest Hundreds (100s) from 3-digit numbers up to 5-digit TTh numbers
  { id: 'hundreds-2', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 138 },
  { id: 'hundreds-3', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 583 },
  { id: 'hundreds-4', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 824 },
  { id: 'hundreds-5', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 1470 },
  { id: 'hundreds-6', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 4218 },
  { id: 'hundreds-7', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 9675 },
  { id: 'hundreds-8', unitSingular: 'hundred', unitPlural: 'Hundreds (100s)', stepSize: 100, startNum: 23140 },

  // 18-23: Nearest Thousands (1,000s) across 4-digit and 5-digit numbers
  { id: 'thousands-2', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 1240 },
  { id: 'thousands-3', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 3780 },
  { id: 'thousands-4', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 5190 },
  { id: 'thousands-5', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 7640 },
  { id: 'thousands-6', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 12380 },
  { id: 'thousands-7', unitSingular: 'thousand', unitPlural: 'Thousands (1,000s)', stepSize: 1000, startNum: 46820 },

  // 24-30: Nearest Ten Thousands (10,000s / TTh)
  { id: 'tth-1', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 12400 },
  { id: 'tth-2', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 18600 },
  { id: 'tth-3', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 23500 },
  { id: 'tth-4', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 37800 },
  { id: 'tth-5', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 54200 },
  { id: 'tth-6', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 66900 },
  { id: 'tth-7', unitSingular: 'ten thousand', unitPlural: 'Ten Thousands (10,000s)', stepSize: 10000, startNum: 82350 },
];

const CARROT_ROUNDS: CarrotRound[] = ROUND_SPECS.map((spec, index) => {
  const { id, unitSingular, unitPlural, stepSize, startNum, introNote } = spec;
  const leftVal = Math.floor(startNum / stepSize) * stepSize;
  const rightVal = leftVal + stepSize;
  const midVal = leftVal + stepSize / 2;
  const minorStep = stepSize / 10;
  const leftDist = startNum - leftVal;
  const rightDist = rightVal - startNum;
  const correctSide: 'left' | 'right' = leftDist <= rightDist ? 'left' : 'right';
  const correctTarget = correctSide === 'left' ? leftVal : rightVal;
  const wrongTarget = correctSide === 'left' ? rightVal : leftVal;
  const correctJumps = Math.min(leftDist, rightDist);
  const wrongJumps = Math.max(leftDist, rightDist);
  const totalCount = ROUND_SPECS.length;
  const compareWord = startNum > midVal ? 'past' : 'before';

  return {
    id,
    unitSingular,
    unitPlural,
    startNum,
    badgeText: `Challenge ${index + 1} of ${totalCount} · Nearest ${unitPlural}`,
    questionText: (
      <>
        Sezy is {introNote ? 'hungry ' : ''}at{' '}
        <span className="text-blue-600 tabular-nums whitespace-nowrap">{fmt(startNum)}</span>! Its
        food has been kept at its neighbouring {unitSingular}s{' '}
        <span
          className={`${
            correctSide === 'left' ? 'text-emerald-700' : 'text-amber-700'
          } tabular-nums whitespace-nowrap`}
        >
          {fmt(leftVal)}
        </span>{' '}
        and{' '}
        <span
          className={`${
            correctSide === 'right' ? 'text-emerald-700' : 'text-amber-700'
          } tabular-nums whitespace-nowrap`}
        >
          {fmt(rightVal)}
        </span>
        . Which {unitSingular} should Sezy go to for the least number of steps?
      </>
    ),
    leftVal,
    midVal,
    rightVal,
    minorStep,
    correctSide,
    correctTarget,
    wrongTarget,
    correctJumps,
    wrongJumps,
    hopWaypointsLeft: buildWaypoints(startNum, leftVal, minorStep === 1),
    hopWaypointsRight: buildWaypoints(startNum, rightVal, minorStep === 1),
    clueText: `${fmt(midVal)} is halfway between ${fmt(leftVal)} and ${fmt(rightVal)}. Since ${fmt(
      startNum
    )} is ${compareWord} ${fmt(midVal)}, it only needs ${fmt(correctJumps)} jumps to reach ${fmt(
      correctTarget
    )} (vs ${fmt(wrongJumps)} jumps to ${fmt(wrongTarget)}).`,
    answerText: `${fmt(correctTarget)} is the nearest ${unitSingular} of ${fmt(
      startNum
    )}. It will need ${fmt(correctJumps)} jumps to reach ${fmt(correctTarget)}.`,
  };
});

// Clean crisp SVG Carrot illustration at each neighbouring end
const CarrotIcon: React.FC<{ size?: number; eaten?: boolean }> = ({
  size = 54,
  eaten = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    className={`transition-opacity duration-300 ${eaten ? 'opacity-25' : 'opacity-100'}`}
  >
    <path d="M44 18C46 10 53 7 57 9C55 14 50 18 45 20Z" fill="#16A34A" />
    <path d="M42 16C39 9 43 4 47 4C48 9 46 14 43 18Z" fill="#22C55E" />
    <path d="M46 21C52 17 58 18 60 22C55 24 49 24 45 22Z" fill="#15803D" />
    <path
      d="M43 17C47 21 46 27 41 33L18 54C14 57 9 56 8 53C7 50 9 45 13 41L34 19C37 15 40 14 43 17Z"
      fill="#F97316"
      stroke="#C2410C"
      strokeWidth="2.4"
    />
    <path d="M33 23C35 25 37 27 38 30" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M25 31C27 33 29 35 30 38" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M17 40C19 41 20 43 21 45" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const Page11: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page11Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [roundIdx, setRoundIdx] = useState<number>(0);
  const currentRound = CARROT_ROUNDS[roundIdx];

  const [sezyPos, setSezyPos] = useState<number>(CARROT_ROUNDS[0].startNum);
  const [status, setStatus] = useState<RoundStatus>('idle');
  const [pickedSide, setPickedSide] = useState<'left' | 'right' | null>(null);
  const [hopTrail, setHopTrail] = useState<Array<{ from: number; to: number; label: string }>>([]);
  const [wonMap, setWonMap] = useState<Record<string, boolean>>({});

  // 3 sentence blanks: [0] = nearest target, [1] = jumps count, [2] = reach target (tap directly to reveal)
  const [revealedBlanks, setRevealedBlanks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const hopTimersRef = useRef<number[]>([]);
  const wonAtRef = useRef<number>(0);

  const clearHopTimers = useCallback(() => {
    hopTimersRef.current.forEach((id) => window.clearTimeout(id));
    hopTimersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearHopTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearHopTimers]);

  // Proportionally scale canonical 1040x590 board to fit viewport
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

  // Teacher mode reveal toggles Answer sky ribbon without auto-filling
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-11');
    }
  }, [stage, markCompleted]);

  const numToX = useCallback(
    (val: number) =>
      LINE_LEFT_X +
      ((val - currentRound.leftVal) / (currentRound.rightVal - currentRound.leftVal)) * LINE_WIDTH,
    [currentRound]
  );

  const handleResetRound = useCallback(() => {
    clearHopTimers();
    setSezyPos(currentRound.startNum);
    setStatus('idle');
    setPickedSide(null);
    setHopTrail([]);
    setRevealedBlanks([false, false, false]);
    setShowClue(false);
    setShowAnswer(false);
  }, [clearHopTimers, currentRound.startNum]);

  const handleSelectRound = (idx: number) => {
    clearHopTimers();
    setRoundIdx(idx);
    setSezyPos(CARROT_ROUNDS[idx].startNum);
    setStatus('idle');
    setPickedSide(null);
    setHopTrail([]);
    setRevealedBlanks([false, false, false]);
    setShowClue(false);
    setShowAnswer(false);
  };

  // Animate Sezy hopping along the number line toward the chosen carrot
  const handlePickCarrot = (side: 'left' | 'right') => {
    if (status === 'jumping' || status === 'won') return;
    clearHopTimers();

    setPickedSide(side);
    setSezyPos(currentRound.startNum);
    setHopTrail([]);
    setStatus('jumping');

    const waypoints =
      side === 'left' ? currentRound.hopWaypointsLeft : currentRound.hopWaypointsRight;

    waypoints.forEach((wp, idx) => {
      const timerId = window.setTimeout(() => {
        setSezyPos(wp.to);
        setHopTrail((prev) => [...prev, wp]);

        if (idx === waypoints.length - 1) {
          if (side === currentRound.correctSide) {
            wonAtRef.current = Date.now();
            setStatus('won');
            setWonMap((prev) => ({ ...prev, [currentRound.id]: true }));
            setRevealedBlanks([false, false, false]);
          } else {
            setStatus('wrong');
          }
        }
      }, (idx + 1) * 280);
      hopTimersRef.current.push(timerId);
    });
  };

  // Tap any of the 3 '?' blank boxes to directly reveal its answer:
  // "___ is the nearest ten/hundred/thousand of X. It will need ___ jumps to reach ___."
  const expectedBlankValues: [number, number, number] = [
    currentRound.correctTarget,
    currentRound.correctJumps,
    currentRound.correctTarget,
  ];

  const allBlanksSolved =
    revealedBlanks[0] && revealedBlanks[1] && revealedBlanks[2];

  const handleRevealBlank = (idx: 0 | 1 | 2) => {
    setRevealedBlanks((prev) => {
      const next: [boolean, boolean, boolean] = [...prev];
      next[idx] = true;
      return next;
    });
  };

  const handleAdvanceRound = () => {
    clearHopTimers();
    if (roundIdx < CARROT_ROUNDS.length - 1) {
      handleSelectRound(roundIdx + 1);
    } else {
      setStage('complete');
    }
  };

  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play') {
      if (Date.now() - wonAtRef.current < 800) return;
      clearHopTimers();
      if (roundIdx < CARROT_ROUNDS.length - 1) {
        handleSelectRound(roundIdx + 1);
      } else {
        setStage('complete');
      }
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    clearHopTimers();
    if (stage === 'complete') {
      setStage('play');
    } else if (stage === 'play') {
      if (roundIdx > 0) {
        handleSelectRound(roundIdx - 1);
      } else {
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  const sezyMood: MascotMood =
    status === 'won'
      ? 'dance'
      : status === 'wrong'
      ? 'sad'
      : status === 'jumping'
      ? 'happy'
      : 'curious';

  const sezyX = numToX(sezyPos) - SEZY_WIDTH / 2;
  const lastHopLabel = hopTrail.length > 0 ? hopTrail[hopTrail.length - 1].label : '';

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden bg-gradient-to-b from-slate-50 via-white to-sky-50/40 ${
        stage === 'intro' ? 'cursor-pointer px-4' : 'px-4'
      }`}
    >

      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY INVITATION — modeled after Page 5 */}
        {stage === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={152} height={162} />
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Let&apos;s learn{' '}
              <span className="text-blue-600">
                <span className="whitespace-nowrap">Nearest Tens (10s)</span>,{' '}
                <span className="whitespace-nowrap">Hundreds (100s)</span>,{' '}
                <span className="whitespace-nowrap">Thousands (1,000s)</span>, and{' '}
                <span className="whitespace-nowrap">Ten Thousands (10,000s)</span>
              </span>
            </h1>

            <p className="text-base sm:text-xl text-slate-700">
              Tap anywhere to help hungry Sezy reach the nearest carrot!
            </p>
          </motion.div>
        )}

        {/* STAGE 2: HUNGRY SEZY — TENS, HUNDREDS & THOUSANDS CARROT GAME */}
        {stage === 'play' && (
          <motion.div
            key={`carrot-round-${currentRound.id}`}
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
              {/* TOP SKY HUD */}
              <div className="flex flex-col gap-2 shrink-0 z-30">
                {/* Compact 1..30 Quick Challenge Switcher */}
                <div
                  data-no-tap="true"
                  className="flex flex-wrap items-center gap-1 cursor-default"
                >
                  {CARROT_ROUNDS.map((round, idx) => {
                    const isActive = idx === roundIdx;
                    const isSolved = !!wonMap[round.id];
                    return (
                      <button
                        key={round.id}
                        type="button"
                        onClick={() => handleSelectRound(idx)}
                        title={`Challenge ${idx + 1}: ${fmt(round.startNum)} (${round.unitPlural})`}
                        className={`w-[22px] h-5 rounded-md text-[10px] font-bold transition-colors cursor-pointer border ${
                          isActive
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : isSolved
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-[680px]">
                    <span className="text-xs font-bold text-blue-700 whitespace-nowrap">
                      {currentRound.badgeText}
                    </span>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-snug mt-0.5">
                      {currentRound.questionText}
                    </h1>
                  </div>

                  {/* Top Right Floating Sky Controls: Clue + Answer + Reset */}
                  <div
                    data-no-tap="true"
                    className="flex flex-col items-end gap-1.5 cursor-default shrink-0"
                  >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowClue((v) => !v);
                        setShowAnswer(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                        showClue
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Lightbulb size={13} className="text-amber-500" />
                      <span>Clue</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAnswer((v) => !v);
                        setShowClue(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                        showAnswer
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Eye size={13} className="text-emerald-600" />
                      <span>Answer</span>
                    </button>

                    {status !== 'idle' && status !== 'jumping' && (
                      <button
                        type="button"
                        onClick={handleResetRound}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs"
                      >
                        <RotateCcw size={13} />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  {/* Clue / Answer Sky Ribbons (never auto-fills) */}
                  <AnimatePresence mode="wait">
                    {showClue && (
                      <motion.div
                        key={`clue-${currentRound.id}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs font-semibold shadow-xs max-w-[440px] text-right"
                      >
                        {currentRound.clueText}
                      </motion.div>
                    )}

                    {showAnswer && (
                      <motion.div
                        key={`answer-${currentRound.id}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-50/95 border border-emerald-300 text-emerald-950 text-xs font-bold shadow-xs tabular-nums"
                      >
                        Answer: {currentRound.answerText}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                </div>
              </div>

              {/* CENTER NUMBER LINE & HUNGRY SEZY STAGE */}
              <div
                className="relative w-full h-[300px] shrink-0 rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden cursor-default"
              >
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 992 300"
                >
                  {/* Subtle Ground Strip Below the Line */}
                  <rect x="0" y={LINE_Y + 4} width="992" height={300 - (LINE_Y + 4)} fill="#F8FAFC" />

                  {/* Animated Hop Arcs Drawn Above Track as Sezy Jumps */}
                  {hopTrail.map((hop) => {
                    const x1 = numToX(hop.from);
                    const x2 = numToX(hop.to);
                    const midX = (x1 + x2) / 2;
                    const badgeW = Math.max(28, hop.label.length * 7 + 12);
                    const isCorrectDir = pickedSide === currentRound.correctSide;
                    const arcColor = isCorrectDir ? '#059669' : '#E11D48';
                    return (
                      <g key={`${hop.from}-${hop.to}`}>
                        <path
                          d={`M ${x1} ${LINE_Y - 2} Q ${midX} ${LINE_Y - 46} ${x2} ${LINE_Y - 2}`}
                          fill="none"
                          stroke={arcColor}
                          strokeWidth="2.8"
                          strokeDasharray="5 4"
                          strokeLinecap="round"
                        />
                        <rect
                          x={midX - badgeW / 2}
                          y={LINE_Y - 40}
                          width={badgeW}
                          height="18"
                          rx="9"
                          fill={arcColor}
                        />
                        <text
                          x={midX}
                          y={LINE_Y - 27}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="#FFFFFF"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {hop.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Main Number Line Track */}
                  <rect
                    x={LINE_LEFT_X - 4}
                    y={LINE_Y}
                    width={LINE_WIDTH + 8}
                    height="8"
                    rx="4"
                    fill="#334155"
                  />

                  {/* 11 Evenly-Spaced Ticks & Labels Placed Cleanly BELOW the Line (Zero Overlap with Sezy) */}
                  {Array.from({ length: 11 }, (_, i) => currentRound.leftVal + i * currentRound.minorStep).map(
                    (val) => {
                      const tx = numToX(val);
                      const isMajor =
                        val === currentRound.leftVal ||
                        val === currentRound.midVal ||
                        val === currentRound.rightVal;
                      const tickBottom = isMajor ? LINE_Y + 24 : LINE_Y + 16;

                      return (
                        <g key={`minor-${val}`}>
                          <line
                            x1={tx}
                            y1={LINE_Y + 4}
                            x2={tx}
                            y2={tickBottom}
                            stroke={isMajor ? '#1E293B' : '#94A3B8'}
                            strokeWidth={isMajor ? '3.5' : '1.8'}
                            strokeLinecap="round"
                          />

                          <text
                            x={tx}
                            y={isMajor ? LINE_Y + 44 : LINE_Y + 36}
                            textAnchor="middle"
                            fontSize={isMajor ? '15.5' : '11.5'}
                            fontWeight={isMajor ? '800' : '500'}
                            fill={isMajor ? '#0F172A' : '#64748B'}
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {fmt(val)}
                          </text>
                        </g>
                      );
                    }
                  )}

                  {/* Exact Tick & Pill Badge for Start Number Placed Below Regular Tick Labels */}
                  {(() => {
                    const startText = fmt(currentRound.startNum);
                    const pillW = Math.max(54, startText.length * 10 + 18);
                    const startX = numToX(currentRound.startNum);
                    return (
                      <g>
                        <line
                          x1={startX}
                          y1={LINE_Y + 4}
                          x2={startX}
                          y2={LINE_Y + 60}
                          stroke="#2563EB"
                          strokeWidth="2.5"
                          strokeDasharray="3 3"
                        />
                        <circle
                          cx={startX}
                          cy={LINE_Y + 4}
                          r="5.5"
                          fill="#2563EB"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <rect
                          x={startX - pillW / 2}
                          y={LINE_Y + 58}
                          width={pillW}
                          height="24"
                          rx="12"
                          fill="#EFF6FF"
                          stroke="#3B82F6"
                          strokeWidth="1.5"
                        />
                        <text
                          x={startX}
                          y={LINE_Y + 74}
                          textAnchor="middle"
                          fontSize="13.5"
                          fontWeight="800"
                          fill="#1D4ED8"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {startText}
                        </text>
                      </g>
                    );
                  })()}
                </svg>

                {/* LEFT CARROT TARGET BUTTON */}
                <button
                  type="button"
                  disabled={status === 'jumping' || status === 'won'}
                  onClick={() => handlePickCarrot('left')}
                  style={{ left: LINE_LEFT_X - 38, top: LINE_Y - 72 }}
                  title={`Send Sezy to ${fmt(currentRound.leftVal)}`}
                  className={`absolute z-20 w-[76px] h-[70px] rounded-2xl flex flex-col items-center justify-center transition-colors ${
                    status === 'jumping' || status === 'won'
                      ? 'cursor-default'
                      : 'cursor-pointer hover:bg-slate-100/80'
                  }`}
                >
                  <CarrotIcon
                    size={50}
                    eaten={status === 'won' && currentRound.correctSide === 'left'}
                  />
                </button>

                {/* RIGHT CARROT TARGET BUTTON */}
                <button
                  type="button"
                  disabled={status === 'jumping' || status === 'won'}
                  onClick={() => handlePickCarrot('right')}
                  style={{ left: LINE_RIGHT_X - 38, top: LINE_Y - 72 }}
                  title={`Send Sezy to ${fmt(currentRound.rightVal)}`}
                  className={`absolute z-20 w-[76px] h-[70px] rounded-2xl flex flex-col items-center justify-center transition-colors ${
                    status === 'jumping' || status === 'won'
                      ? 'cursor-default'
                      : 'cursor-pointer hover:bg-slate-100/80'
                  }`}
                >
                  <CarrotIcon
                    size={50}
                    eaten={status === 'won' && currentRound.correctSide === 'right'}
                  />
                </button>

                {/* ANIMATED HUNGRY SEZY STANDING & HOPPING CLEANLY ABOVE THE NUMBER LINE */}
                <motion.div
                  key={`${currentRound.id}-${sezyPos}`}
                  initial={false}
                  animate={{
                    x: sezyX,
                    y:
                      status === 'jumping'
                        ? [LINE_Y - 104, LINE_Y - 138, LINE_Y - 104]
                        : LINE_Y - 104,
                  }}
                  transition={{
                    x: { type: 'spring', stiffness: 240, damping: 24 },
                    y: { duration: 0.24, ease: 'easeOut' },
                  }}
                  className="pointer-events-none absolute top-0 left-0 z-30 flex flex-col items-center"
                >
                  <div
                    className={`mb-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap border shadow-2xs tabular-nums ${
                      status === 'won'
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : status === 'wrong'
                        ? 'bg-rose-600 border-rose-700 text-white'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    {status === 'won'
                      ? `Yum! ${fmt(currentRound.correctJumps)} jumps!`
                      : status === 'wrong'
                      ? `Phew! ${fmt(currentRound.wrongJumps)} jumps is further!`
                      : status === 'jumping'
                      ? `${lastHopLabel} jumps...`
                      : `At ${fmt(currentRound.startNum)}`}
                  </div>

                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={74} />
                </motion.div>
              </div>

              {/* BOTTOM DOCK: CARROT CHOICE -> FILL IN THE 3 NCERT BLANKS */}
              <div
                className="relative z-30 shrink-0 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-4 cursor-default min-h-[82px]"
              >
                <AnimatePresence mode="wait">
                  {status !== 'won' ? (
                    <motion.div
                      key="pick-carrot-dock"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-full flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-[260px]">
                        {status === 'wrong' ? (
                          <div className="flex items-start gap-2.5 text-rose-700">
                            <XCircle size={20} className="text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm sm:text-base font-bold text-rose-900 tabular-nums">
                                <span className="whitespace-nowrap">{fmt(currentRound.wrongTarget)}</span> took{' '}
                                <span className="whitespace-nowrap">{fmt(currentRound.wrongJumps)} jumps</span> from{' '}
                                <span className="whitespace-nowrap">{fmt(currentRound.startNum)}</span>!
                              </p>
                              <p className="text-xs font-medium text-rose-700 mt-0.5 tabular-nums">
                                Try the carrot at{' '}
                                <span className="whitespace-nowrap">{fmt(currentRound.correctTarget)}</span> to reach food in fewer steps.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              Which carrot is closer to{' '}
                              <span className="whitespace-nowrap">{fmt(currentRound.startNum)}</span>?
                            </p>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">
                              Tap a carrot on the number line or pick a neighbouring{' '}
                              {currentRound.unitSingular} below!
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          disabled={status === 'jumping'}
                          onClick={() => handlePickCarrot('left')}
                          className={`px-5 py-2.5 rounded-xl border text-sm font-semibold tabular-nums transition-colors cursor-pointer disabled:cursor-default ${
                            pickedSide === 'left' && status === 'wrong'
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : 'bg-white hover:bg-slate-50 active:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        >
                          Go to {fmt(currentRound.leftVal)}
                        </button>

                        <button
                          type="button"
                          disabled={status === 'jumping'}
                          onClick={() => handlePickCarrot('right')}
                          className={`px-5 py-2.5 rounded-xl border text-sm font-semibold tabular-nums transition-colors cursor-pointer disabled:cursor-default ${
                            pickedSide === 'right' && status === 'wrong'
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : 'bg-white hover:bg-slate-50 active:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        >
                          Go to {fmt(currentRound.rightVal)}
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    /* INTERACTIVE NCERT TAP-TO-REVEAL BLANKS SENTENCE */
                    <motion.div
                      key="fill-blanks-dock"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="w-full flex flex-wrap items-center justify-between gap-4"
                    >
                      {/* Sentence with 3 Tap-to-Reveal '?' Blanks */}
                      <div className="flex flex-wrap items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                        {/* Blank 1 */}
                        <button
                          type="button"
                          onClick={() => handleRevealBlank(0)}
                          title="Tap to reveal answer"
                          className={`min-w-[74px] h-9 px-2.5 rounded-xl border-2 inline-flex items-center justify-center tabular-nums transition-colors ${
                            revealedBlanks[0]
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                              : 'bg-amber-50/70 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                          }`}
                        >
                          {revealedBlanks[0] ? fmt(expectedBlankValues[0]) : '?'}
                        </button>
                        <span>
                          is the nearest {currentRound.unitSingular} of{' '}
                          <span className="whitespace-nowrap">{fmt(currentRound.startNum)}</span>. It will need
                        </span>

                        {/* Blank 2 */}
                        <button
                          type="button"
                          onClick={() => handleRevealBlank(1)}
                          title="Tap to reveal answer"
                          className={`min-w-[58px] h-9 px-2.5 rounded-xl border-2 inline-flex items-center justify-center tabular-nums transition-colors ${
                            revealedBlanks[1]
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                              : 'bg-amber-50/70 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                          }`}
                        >
                          {revealedBlanks[1] ? fmt(expectedBlankValues[1]) : '?'}
                        </button>
                        <span>jumps to reach</span>

                        {/* Blank 3 */}
                        <button
                          type="button"
                          onClick={() => handleRevealBlank(2)}
                          title="Tap to reveal answer"
                          className={`min-w-[74px] h-9 px-2.5 rounded-xl border-2 inline-flex items-center justify-center tabular-nums transition-colors ${
                            revealedBlanks[2]
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 cursor-default'
                              : 'bg-amber-50/70 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer'
                          }`}
                        >
                          {revealedBlanks[2] ? fmt(expectedBlankValues[2]) : '?'}
                        </button>
                        <span>.</span>
                      </div>

                      {/* Subtle prompt or Next Challenge Button once all 3 '?' are tapped */}
                      {!allBlanksSolved ? (
                        <span className="text-xs font-semibold text-slate-500 shrink-0">
                          Tap each <strong className="text-amber-700">?</strong> box to reveal the
                          answer
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAdvanceRound}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
                        >
                          <span>
                            {roundIdx < CARROT_ROUNDS.length - 1
                              ? `Next: ${CARROT_ROUNDS[roundIdx + 1].unitPlural}`
                              : 'Finish'}
                          </span>
                          <ArrowRight size={16} />
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: VICTORY SUMMARY SCREEN */}
        {stage === 'complete' && (
          <motion.div
            key="carrot-complete"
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
              Sezy found all{' '}
              <span className="text-emerald-600 whitespace-nowrap">
                {CARROT_ROUNDS.length} Nearest Carrots
              </span>
              !
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-lg">
              Great job finding the nearest{' '}
              <span className="whitespace-nowrap font-semibold text-blue-700">Tens (10s)</span>,{' '}
              <span className="whitespace-nowrap font-semibold text-blue-700">Hundreds (100s)</span>
              ,{' '}
              <span className="whitespace-nowrap font-semibold text-blue-700">
                Thousands (1,000s)
              </span>
              , and{' '}
              <span className="whitespace-nowrap font-semibold text-blue-700">
                Ten Thousands (10,000s)
              </span>{' '}
              across all{' '}
              <span className="whitespace-nowrap font-semibold text-slate-900">
                {CARROT_ROUNDS.length} challenges
              </span>
              !
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={nextTopic}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setWonMap({});
                  handleSelectRound(0);
                  setStage('intro');
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-sky-200 hover:border-sky-300 font-medium text-sm transition-colors cursor-pointer"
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
