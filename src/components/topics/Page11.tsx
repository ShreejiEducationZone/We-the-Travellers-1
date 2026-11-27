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

const START_NUM = 2346;

interface CarrotRound {
  id: 'tens' | 'hundreds' | 'thousands';
  unitSingular: string;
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
  blankOptions: number[];
  clueText: string;
  answerText: string;
}

const CARROT_ROUNDS: CarrotRound[] = [
  {
    id: 'tens',
    unitSingular: 'ten',
    badgeText: 'Challenge 1 of 3 · Nearest Tens (10s)',
    questionText: (
      <>
        Sezy is hungry at <span className="text-blue-600 tabular-nums">2,346</span>! Its food has
        been kept at its neighbouring tens{' '}
        <span className="text-amber-700 tabular-nums">2,340</span> and{' '}
        <span className="text-emerald-700 tabular-nums">2,350</span>. On which tens should Sezy go
        to get its food, with the least number of steps?
      </>
    ),
    leftVal: 2340,
    midVal: 2345,
    rightVal: 2350,
    minorStep: 1,
    correctSide: 'right',
    correctTarget: 2350,
    wrongTarget: 2340,
    correctJumps: 4,
    wrongJumps: 6,
    hopWaypointsLeft: [
      { from: 2346, to: 2345, label: '1' },
      { from: 2345, to: 2344, label: '2' },
      { from: 2344, to: 2343, label: '3' },
      { from: 2343, to: 2342, label: '4' },
      { from: 2342, to: 2341, label: '5' },
      { from: 2341, to: 2340, label: '6' },
    ],
    hopWaypointsRight: [
      { from: 2346, to: 2347, label: '1' },
      { from: 2347, to: 2348, label: '2' },
      { from: 2348, to: 2349, label: '3' },
      { from: 2349, to: 2350, label: '4' },
    ],
    blankOptions: [2350, 4, 2340, 6],
    clueText:
      '2,345 is halfway between 2,340 and 2,350. Since 2,346 is past 2,345, it only needs 4 jumps to reach 2,350 (vs 6 jumps to 2,340).',
    answerText: '2,350 is the nearest ten of 2,346. It will need 4 jumps to reach 2,350.',
  },
  {
    id: 'hundreds',
    unitSingular: 'hundred',
    badgeText: 'Challenge 2 of 3 · Nearest Hundreds (100s)',
    questionText: (
      <>
        Sezy is at <span className="text-blue-600 tabular-nums">2,346</span>. Its food has been kept
        at its neighbouring hundreds <span className="text-emerald-700 tabular-nums">2,300</span>{' '}
        and <span className="text-amber-700 tabular-nums">2,400</span>. Which of the two hundreds
        should Sezy go to?
      </>
    ),
    leftVal: 2300,
    midVal: 2350,
    rightVal: 2400,
    minorStep: 10,
    correctSide: 'left',
    correctTarget: 2300,
    wrongTarget: 2400,
    correctJumps: 46,
    wrongJumps: 54,
    hopWaypointsLeft: [
      { from: 2346, to: 2330, label: '16' },
      { from: 2330, to: 2315, label: '31' },
      { from: 2315, to: 2300, label: '46' },
    ],
    hopWaypointsRight: [
      { from: 2346, to: 2364, label: '18' },
      { from: 2364, to: 2382, label: '36' },
      { from: 2382, to: 2400, label: '54' },
    ],
    blankOptions: [2300, 46, 2400, 54],
    clueText:
      '2,350 is halfway between 2,300 and 2,400. Since 2,346 is before 2,350, it is only 46 jumps from 2,300 (vs 54 jumps to 2,400).',
    answerText: '2,300 is the nearest hundred of 2,346. It will need 46 jumps to reach 2,300.',
  },
  {
    id: 'thousands',
    unitSingular: 'thousand',
    badgeText: 'Challenge 3 of 3 · Nearest Thousands (1,000s)',
    questionText: (
      <>
        Sezy is at <span className="text-blue-600 tabular-nums">2,346</span>. Its food has been kept
        at its neighbouring thousands <span className="text-emerald-700 tabular-nums">2,000</span>{' '}
        and <span className="text-amber-700 tabular-nums">3,000</span>. Which number should Sezy go
        to?
      </>
    ),
    leftVal: 2000,
    midVal: 2500,
    rightVal: 3000,
    minorStep: 100,
    correctSide: 'left',
    correctTarget: 2000,
    wrongTarget: 3000,
    correctJumps: 346,
    wrongJumps: 654,
    hopWaypointsLeft: [
      { from: 2346, to: 2230, label: '116' },
      { from: 2230, to: 2115, label: '231' },
      { from: 2115, to: 2000, label: '346' },
    ],
    hopWaypointsRight: [
      { from: 2346, to: 2564, label: '218' },
      { from: 2564, to: 2782, label: '436' },
      { from: 2782, to: 3000, label: '654' },
    ],
    blankOptions: [2000, 346, 3000, 654],
    clueText:
      '2,500 is halfway between 2,000 and 3,000. Since 2,346 is well before 2,500, it needs 346 jumps to reach 2,000 (vs 654 jumps to 3,000).',
    answerText: '2,000 is the nearest thousand of 2,346. It will need 346 jumps to reach 2,000.',
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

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

  const [sezyPos, setSezyPos] = useState<number>(START_NUM);
  const [status, setStatus] = useState<RoundStatus>('idle');
  const [pickedSide, setPickedSide] = useState<'left' | 'right' | null>(null);
  const [hopTrail, setHopTrail] = useState<Array<{ from: number; to: number; label: string }>>([]);

  // 3 sentence blanks: [0] = nearest target, [1] = jumps count, [2] = reach target (tap directly to reveal)
  const [revealedBlanks, setRevealedBlanks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const hopTimersRef = useRef<number[]>([]);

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
    setSezyPos(START_NUM);
    setStatus('idle');
    setPickedSide(null);
    setHopTrail([]);
    setRevealedBlanks([false, false, false]);
    setShowClue(false);
    setShowAnswer(false);
  }, [clearHopTimers]);

  const handleSelectRound = (idx: number) => {
    clearHopTimers();
    setRoundIdx(idx);
    setSezyPos(START_NUM);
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
    setSezyPos(START_NUM);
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
            setStatus('won');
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
  // "___ is the nearest ten/hundred/thousand of 2,346. It will need ___ jumps to reach ___."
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
    if (roundIdx < CARROT_ROUNDS.length - 1) {
      handleSelectRound(roundIdx + 1);
    } else {
      setStage('complete');
    }
  };

  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play' && status === 'won') {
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
    if (stage === 'complete') {
      setStage('play');
    } else if (stage === 'play') {
      if (roundIdx > 0) {
        handleSelectRound(roundIdx - 1);
      } else {
        clearHopTimers();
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
                Nearest Tens (10s), Hundreds (100s), and Thousands (1,000s)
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
              <div className="flex items-start justify-between gap-4 shrink-0 z-30">
                <div className="max-w-[680px]">
                  <span className="text-xs font-bold text-blue-700">{currentRound.badgeText}</span>
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-snug mt-0.5">
                    {currentRound.questionText}
                  </h1>
                </div>

                {/* Top Right Floating Sky Controls: Clue + Answer + Reset */}
                <div
                  onClick={(e) => e.stopPropagation()}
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

              {/* CENTER NUMBER LINE & HUNGRY SEZY STAGE */}
              <div
                onClick={(e) => e.stopPropagation()}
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
                          x={midX - 15}
                          y={LINE_Y - 40}
                          width="30"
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

                  {/* Exact Tick & Pill Badge for 2,346 Placed Below Regular Tick Labels */}
                  <g>
                    <line
                      x1={numToX(START_NUM)}
                      y1={LINE_Y + 4}
                      x2={numToX(START_NUM)}
                      y2={LINE_Y + 60}
                      stroke="#2563EB"
                      strokeWidth="2.5"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={numToX(START_NUM)}
                      cy={LINE_Y + 4}
                      r="5.5"
                      fill="#2563EB"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <rect
                      x={numToX(START_NUM) - 32}
                      y={LINE_Y + 58}
                      width="64"
                      height="24"
                      rx="12"
                      fill="#EFF6FF"
                      stroke="#3B82F6"
                      strokeWidth="1.5"
                    />
                    <text
                      x={numToX(START_NUM)}
                      y={LINE_Y + 74}
                      textAnchor="middle"
                      fontSize="13.5"
                      fontWeight="800"
                      fill="#1D4ED8"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {fmt(START_NUM)}
                    </text>
                  </g>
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
                      ? `Yum! ${currentRound.correctJumps} jumps!`
                      : status === 'wrong'
                      ? `Phew! ${currentRound.wrongJumps} jumps is further!`
                      : status === 'jumping'
                      ? `${lastHopLabel} jumps...`
                      : 'At 2,346'}
                  </div>

                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={74} />
                </motion.div>
              </div>

              {/* BOTTOM DOCK: CARROT CHOICE -> FILL IN THE 3 NCERT BLANKS */}
              <div
                onClick={(e) => e.stopPropagation()}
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
                                {fmt(currentRound.wrongTarget)} took {currentRound.wrongJumps} jumps
                                from 2,346!
                              </p>
                              <p className="text-xs font-medium text-rose-700 mt-0.5 tabular-nums">
                                Try the carrot at {fmt(currentRound.correctTarget)} to reach food in
                                fewer steps.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              Which carrot is closer to 2,346?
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
                        <span>is the nearest {currentRound.unitSingular} of 2,346. It will need</span>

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
                            {roundIdx === 0
                              ? 'Next: Nearest Hundreds'
                              : roundIdx === 1
                              ? 'Next: Nearest Thousands'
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
              Sezy found all <span className="text-emerald-600">3 Nearest Carrots</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md tabular-nums">
              For <strong className="text-slate-900">2,346</strong>: Nearest Ten is{' '}
              <strong className="text-blue-700">2,350</strong> (4 jumps), Nearest Hundred is{' '}
              <strong className="text-blue-700">2,300</strong> (46 jumps), and Nearest Thousand is{' '}
              <strong className="text-blue-700">2,000</strong> (346 jumps).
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
