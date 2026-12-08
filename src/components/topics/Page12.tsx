import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page12Stage = 'intro' | 'play' | 'complete';
type RoundUnit = 'tens' | 'hundreds' | 'thousands';
type Side = 'left' | 'right';
type HillStatus = 'idle' | 'rolling' | 'wrong' | 'won';

interface RoundingQuestion {
  id: string;
  questionNumber: number;
  num: number;
  unit: RoundUnit;
  unitSingular: string;
  unitLabel: string;
  questionText: string;
  targetPlaceIndex: number; // 0: Th, 1: H, 2: T, 3: O
  decidingPlaceIndex: number;
  decidingPlaceName: string;
  decidingDigit: number;
  low: number;
  mid: number;
  high: number;
  answer: number;
  correctSide: Side;
  startU: number;
}

const BOARD_WIDTH = 780;
const BOARD_HEIGHT = 590;

// SVG hill geometry inside 680x290 viewBox
const HILL_VIEW_W = 680;
const HILL_VIEW_H = 290;
const HILL_LEFT_X = 76;
const HILL_SPAN_X = 528; // 76 -> 604
const HILL_BASE_Y = 232;
const HILL_HEIGHT = 112; // Peak y = 120

const TABLE_NUMBERS = [3176, 4017, 5789, 8203] as const;

const UNIT_CONFIG: Record<
  RoundUnit,
  {
    step: number;
    singular: string;
    label: string;
    targetPlaceIndex: number;
    decidingPlaceIndex: number;
    decidingPlaceName: string;
    badgeClass: string;
  }
> = {
  tens: {
    step: 10,
    singular: 'Ten',
    label: 'Nearest Tens',
    targetPlaceIndex: 2,
    decidingPlaceIndex: 3,
    decidingPlaceName: 'Ones',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  hundreds: {
    step: 100,
    singular: 'Hundred',
    label: 'Nearest Hundreds',
    targetPlaceIndex: 1,
    decidingPlaceIndex: 2,
    decidingPlaceName: 'Tens',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  thousands: {
    step: 1000,
    singular: 'Thousand',
    label: 'Nearest Thousands',
    targetPlaceIndex: 0,
    decidingPlaceIndex: 1,
    decidingPlaceName: 'Hundreds',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

const UNIT_ORDER: RoundUnit[] = ['tens', 'hundreds', 'thousands'];

const fmt = (n: number) => n.toLocaleString('en-IN');
const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

const buildQuestion = (
  num: number,
  unit: RoundUnit,
  rowIndex: number,
  colIndex: number
): RoundingQuestion => {
  const cfg = UNIT_CONFIG[unit];
  const low = Math.floor(num / cfg.step) * cfg.step;
  const high = low + cfg.step;
  const mid = low + cfg.step / 2;
  const digits = String(num).padStart(4, '0').split('').map(Number);
  const decidingDigit = digits[cfg.decidingPlaceIndex];
  const correctSide: Side = decidingDigit >= 5 ? 'right' : 'left';
  const answer = correctSide === 'right' ? high : low;
  const rawFraction = (num - low) / cfg.step;

  const startU =
    rawFraction < 0.5 ? clamp(rawFraction, 0.12, 0.45) : clamp(rawFraction, 0.55, 0.88);

  return {
    id: `${num}-${unit}`,
    questionNumber: rowIndex * 3 + colIndex + 1,
    num,
    unit,
    unitSingular: cfg.singular,
    unitLabel: cfg.label,
    questionText: `What is the nearest ${cfg.singular} of ${fmt(num)}?`,
    targetPlaceIndex: cfg.targetPlaceIndex,
    decidingPlaceIndex: cfg.decidingPlaceIndex,
    decidingPlaceName: cfg.decidingPlaceName,
    decidingDigit,
    low,
    mid,
    high,
    answer,
    correctSide,
    startU,
  };
};

const ALL_QUESTIONS: RoundingQuestion[] = TABLE_NUMBERS.flatMap((num, rowIndex) =>
  UNIT_ORDER.map((unit, colIndex) => buildQuestion(num, unit, rowIndex, colIndex))
);

// Smooth raised-cosine hill curve: level at valleys (u=0, u=1) and peak (u=0.5)
const getHillPoint = (u: number) => {
  const clamped = clamp(u, 0, 1);
  const s = Math.sin(Math.PI * clamped);
  return {
    x: HILL_LEFT_X + HILL_SPAN_X * clamped,
    y: HILL_BASE_Y - HILL_HEIGHT * s * s,
  };
};

const getHillAngleDeg = (u: number) => {
  const clamped = clamp(u, 0, 1);
  const dydx = (-HILL_HEIGHT * Math.PI * Math.sin(2 * Math.PI * clamped)) / HILL_SPAN_X;
  return (Math.atan(dydx) * 180) / Math.PI;
};

const buildHillRoadPath = () => {
  const pts: string[] = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const p = getHillPoint(i / steps);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  }
  return pts.join(' ');
};

const buildHillFillPath = () => {
  return `${buildHillRoadPath()} L ${HILL_LEFT_X + HILL_SPAN_X} ${HILL_BASE_Y} L ${HILL_LEFT_X} ${HILL_BASE_Y} Z`;
};

const HILL_ROAD_PATH = buildHillRoadPath();
const HILL_FILL_PATH = buildHillFillPath();

export const Page12: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page12Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const activeQ = ALL_QUESTIONS[activeIndex];

  const [typedQuestion, setTypedQuestion] = useState<string>('');
  const [isTypingDone, setIsTypingDone] = useState<boolean>(false);

  const [solvedMap, setSolvedMap] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<HillStatus>('idle');
  const [wrongSide, setWrongSide] = useState<Side | null>(null);

  const [carU, setCarU] = useState<number>(ALL_QUESTIONS[0].startU);
  const [wheelDeg, setWheelDeg] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragMetaRef = useRef<{ startU: number; lastU: number; moved: boolean }>({
    startU: 0,
    lastU: 0,
    moved: false,
  });

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopAnim();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, stopAnim]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 16 : 32;
      const padY = rect.height < 420 ? 12 : 24;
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

  // Typing animation for the active question
  useEffect(() => {
    if (stage !== 'play') return;
    const target = activeQ.questionText;
    setTypedQuestion('');
    setIsTypingDone(false);

    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setTypedQuestion(target.slice(0, i));
      if (i >= target.length) {
        window.clearInterval(timer);
        setIsTypingDone(true);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [stage, activeQ.id, activeQ.questionText]);

  useEffect(() => {
    if (revealAnswers && stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  const solvedCount = Object.keys(solvedMap).length;

  useEffect(() => {
    if (solvedCount === ALL_QUESTIONS.length) {
      markCompleted('page-12');
    }
  }, [solvedCount, markCompleted]);

  const animateCarTo = useCallback(
    (fromU: number, toU: number, durationMs: number, onDone?: () => void) => {
      stopAnim();
      const startTime = performance.now();
      const baseWheel = wheelDeg;

      const tick = (now: number) => {
        const t = clamp((now - startTime) / durationMs, 0, 1);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const nextU = fromU + (toU - fromU) * eased;
        setCarU(nextU);
        setWheelDeg(baseWheel + (nextU - fromU) * 720);

        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          onDone?.();
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [stopAnim, wheelDeg]
  );

  const selectQuestion = useCallback(
    (index: number) => {
      stopAnim();
      const q = ALL_QUESTIONS[index];
      const alreadySolved = solvedMap[q.id] !== undefined;
      setActiveIndex(index);
      setShowClue(false);
      setShowAnswer(false);
      setWrongSide(null);
      setIsDragging(false);
      if (alreadySolved) {
        setStatus('won');
        setCarU(q.correctSide === 'left' ? 0.03 : 0.97);
      } else {
        setStatus('idle');
        setCarU(q.startU);
      }
    },
    [solvedMap, stopAnim]
  );

  const handleChooseSide = useCallback(
    (side: Side, startFromU?: number) => {
      if (status === 'rolling') return;
      const originU = startFromU ?? carU;

      if (side === activeQ.correctSide) {
        const targetU = side === 'left' ? 0.03 : 0.97;
        setStatus('rolling');
        setWrongSide(null);
        animateCarTo(originU, targetU, 540, () => {
          setStatus('won');
          setSolvedMap((prev) => ({
            ...prev,
            [activeQ.id]: activeQ.answer,
          }));
        });
      } else {
        const nudgeU = side === 'left' ? 0.24 : 0.76;
        setStatus('rolling');
        setWrongSide(side);
        animateCarTo(originU, nudgeU, 260, () => {
          animateCarTo(nudgeU, activeQ.startU, 420, () => {
            setStatus('wrong');
          });
        });
      }
    },
    [activeQ, animateCarTo, carU, status]
  );

  const handleReplayCurrent = () => {
    stopAnim();
    setStatus('idle');
    setWrongSide(null);
    setCarU(activeQ.startU);
  };

  const handleResetAll = () => {
    stopAnim();
    setSolvedMap({});
    setActiveIndex(0);
    setStatus('idle');
    setWrongSide(null);
    setShowClue(false);
    setShowAnswer(false);
    setCarU(ALL_QUESTIONS[0].startU);
  };

  const handleAdvanceNext = () => {
    if (activeIndex < ALL_QUESTIONS.length - 1) {
      selectQuestion(activeIndex + 1);
    } else {
      setStage('complete');
    }
  };

  const pointerToU = (clientX: number) => {
    if (!svgRef.current) return carU;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * HILL_VIEW_W;
    return clamp((svgX - HILL_LEFT_X) / HILL_SPAN_X, 0.03, 0.97);
  };

  const handleCarPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    if (status === 'rolling' || status === 'won') return;
    stopAnim();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setWrongSide(null);
    setStatus('idle');
    dragMetaRef.current = { startU: carU, lastU: carU, moved: false };
  };

  const handleCarPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!isDragging) return;
    const nextU = pointerToU(e.clientX);
    const delta = nextU - dragMetaRef.current.lastU;
    if (Math.abs(nextU - dragMetaRef.current.startU) > 0.025) {
      dragMetaRef.current.moved = true;
    }
    dragMetaRef.current.lastU = nextU;
    setCarU(nextU);
    setWheelDeg((d) => d + delta * 720);
  };

  const handleCarPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);

    const releasedU = dragMetaRef.current.lastU;
    const movedEnough =
      Math.abs(releasedU - activeQ.startU) >= 0.08 || releasedU <= 0.25 || releasedU >= 0.75;

    if (!dragMetaRef.current.moved || !movedEnough) {
      animateCarTo(releasedU, activeQ.startU, 260);
      return;
    }

    const chosenSide: Side = releasedU < 0.5 ? 'left' : 'right';
    handleChooseSide(chosenSide, releasedU);
  };

  const carPoint = getHillPoint(carU);
  const carAngle = getHillAngleDeg(carU);
  const startPoint = getHillPoint(activeQ.startU);
  const peakPoint = getHillPoint(0.5);

  const isCurrentSolved = solvedMap[activeQ.id] !== undefined;
  const activeDragSide: Side | null = isDragging ? (carU < 0.5 ? 'left' : 'right') : null;

  const sezyMood: MascotMood =
    status === 'won'
      ? 'dance'
      : status === 'wrong'
      ? 'sad'
      : isDragging || status === 'rolling'
      ? 'happy'
      : 'curious';

  const sezyTip = useMemo(() => {
    if (status === 'won') {
      return `Great job! ${activeQ.decidingDigit} is ${
        activeQ.decidingDigit >= 5 ? '5 or more' : 'less than 5'
      }, so the nearest ${activeQ.unitSingular} of ${fmt(activeQ.num)} is ${fmt(activeQ.answer)}.`;
    }
    if (status === 'wrong') {
      return `Look at the ${activeQ.decidingPlaceName} digit (${activeQ.decidingDigit}): ${
        activeQ.decidingDigit >= 5
          ? `${activeQ.decidingDigit} ≥ 5 rolls forward to ${fmt(activeQ.high)}.`
          : `${activeQ.decidingDigit} < 5 rolls back to ${fmt(activeQ.low)}.`
      }`;
    }
    return `Check the ${activeQ.decidingPlaceName} digit (${activeQ.decidingDigit}): less than 5 rolls left, 5 or more rolls right.`;
  }, [activeQ, status]);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('play');
      } else if (stage === 'play' && isCurrentSolved) {
        handleAdvanceNext();
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        if (activeIndex > 0) {
          selectQuestion(activeIndex - 1);
        } else {
          stopAnim();
          setStage('intro');
        }
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden px-4"
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: CLEAN INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="p12-intro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Practice{' '}
              <span className="text-blue-600">
                <span className="whitespace-nowrap">Nearest 10s</span>,{' '}
                <span className="whitespace-nowrap">100s &amp; 1,000s</span>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl mb-7">
              Let&apos;s solve each number one by one on the Rounding Hill — super easy and fun!
            </p>

            <button
              type="button"
              onClick={() => setStage('play')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
            >
              <Play size={17} />
              <span>Let&apos;s Start</span>
            </button>
          </motion.div>
        )}

        {/* STAGE 2: CLEAN SINGLE-QUESTION FOCUSED PLAY */}
        {stage === 'play' && (
          <motion.div
            key="p12-play"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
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
              className="absolute top-0 left-0 flex flex-col justify-between px-3 py-2"
            >
              {/* TOP STEP BAR + CONTROLS */}
              <div className="flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    Question {activeQ.questionNumber} of {ALL_QUESTIONS.length}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      UNIT_CONFIG[activeQ.unit].badgeClass
                    }`}
                  >
                    {activeQ.unitLabel}
                  </span>
                </div>

                {/* Progress Bar + Clue / Answer / Reset */}
                <div className="flex items-center gap-2 relative">
                  <div className="hidden sm:flex items-center gap-1 mr-2">
                    {ALL_QUESTIONS.map((q, idx) => {
                      const done = solvedMap[q.id] !== undefined;
                      const current = idx === activeIndex;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => selectQuestion(idx)}
                          title={`Question ${idx + 1}: ${fmt(q.num)} (${q.unitLabel})`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            current
                              ? 'w-5 bg-blue-600'
                              : done
                              ? 'w-2 bg-emerald-500'
                              : 'w-2 bg-slate-300 hover:bg-slate-400'
                          }`}
                        />
                      );
                    })}
                  </div>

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
                    <Lightbulb size={13} className="text-amber-500" />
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
                    <Eye size={13} className="text-emerald-600" />
                    <span>Answer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>

                  <AnimatePresence mode="wait">
                    {showClue && (
                      <motion.div
                        key={`clue-${activeQ.id}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-10 right-0 z-40 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium shadow-md w-[360px] text-right tabular-nums"
                      >
                        Check the <strong className="font-bold">{activeQ.decidingPlaceName}</strong>{' '}
                        digit ({activeQ.decidingDigit}). Midpoint is {fmt(activeQ.mid)}.
                      </motion.div>
                    )}

                    {showAnswer && (
                      <motion.div
                        key={`ans-${activeQ.id}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-10 right-0 z-40 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold shadow-md w-[360px] text-right tabular-nums"
                      >
                        Answer: {fmt(activeQ.answer)} — {activeQ.decidingPlaceName} digit{' '}
                        {activeQ.decidingDigit}{' '}
                        {activeQ.decidingDigit >= 5 ? '≥ 5 (Round Up)' : '< 5 (Round Down)'}.
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* TYPED QUESTION HEADLINE */}
              <div className="text-center py-1 shrink-0 min-h-[42px] flex items-center justify-center">
                <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight tabular-nums">
                  {typedQuestion}
                  {!isTypingDone && (
                    <span className="inline-block w-0.5 h-6 bg-blue-600 ml-1 align-middle animate-pulse" />
                  )}
                </h1>
              </div>

              {/* SINGLE CLEAN SIMULATION CARD */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-3.5">
                {/* CLEAN INTERACTIVE ROUNDING HILL */}
                <div className="relative w-full h-[304px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50/70">
                  <div className="pointer-events-none absolute top-2.5 inset-x-0 flex justify-center z-10">
                    <span className="px-3 py-1 rounded-full bg-white/95 border border-slate-200 text-[11px] font-medium text-slate-500">
                      {isCurrentSolved
                        ? `Nearest ${activeQ.unitSingular}: ${fmt(activeQ.answer)}`
                        : 'Drag the car down the hill or tap a number below'}
                    </span>
                  </div>

                  <svg
                    ref={svgRef}
                    viewBox={`0 0 ${HILL_VIEW_W} ${HILL_VIEW_H}`}
                    className="w-full h-full touch-none select-none"
                  >
                    <defs>
                      <linearGradient id="p12CleanHill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#D1FAE5" />
                        <stop offset="100%" stopColor="#A7F3D0" />
                      </linearGradient>
                    </defs>

                    <path d={HILL_FILL_PATH} fill="url(#p12CleanHill)" />

                    <rect x="0" y={HILL_BASE_Y} width={HILL_VIEW_W} height="58" fill="#F1F5F9" />
                    <line
                      x1="0"
                      y1={HILL_BASE_Y}
                      x2={HILL_VIEW_W}
                      y2={HILL_BASE_Y}
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                    />

                    {/* Road Track */}
                    <path
                      d={HILL_ROAD_PATH}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="15"
                      strokeLinecap="round"
                    />
                    <path
                      d={HILL_ROAD_PATH}
                      fill="none"
                      stroke="#F8FAFC"
                      strokeWidth="1.8"
                      strokeDasharray="6 7"
                      strokeLinecap="round"
                      strokeOpacity="0.85"
                    />

                    {/* 10 Interval Tick Dots */}
                    {Array.from({ length: 11 }, (_, i) => {
                      const pt = getHillPoint(i / 10);
                      const isCenter = i === 5;
                      return (
                        <circle
                          key={`tick-${i}`}
                          cx={pt.x}
                          cy={pt.y}
                          r={isCenter ? 4.2 : 2}
                          fill={isCenter ? '#F59E0B' : '#94A3B8'}
                          stroke={isCenter ? '#FFFFFF' : 'none'}
                          strokeWidth={isCenter ? 1.5 : 0}
                        />
                      );
                    })}

                    {/* Peak Midpoint Flag */}
                    <g>
                      <line
                        x1={peakPoint.x}
                        y1={peakPoint.y - 4}
                        x2={peakPoint.x}
                        y2={peakPoint.y - 38}
                        stroke="#D97706"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <rect
                        x={peakPoint.x - 48}
                        y={peakPoint.y - 61}
                        width="96"
                        height="24"
                        rx="8"
                        fill="#FFFBEB"
                        stroke="#F59E0B"
                        strokeWidth="1.5"
                      />
                      <text
                        x={peakPoint.x}
                        y={peakPoint.y - 44.5}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#92400E"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        Peak {fmt(activeQ.mid)}
                      </text>
                    </g>

                    {/* Start Pin when Car Moves */}
                    {Math.abs(carU - activeQ.startU) > 0.04 && (
                      <circle
                        cx={startPoint.x}
                        cy={startPoint.y}
                        r="4.5"
                        fill="#2563EB"
                        stroke="#FFFFFF"
                        strokeWidth="1.8"
                      />
                    )}

                    {/* Left Target Pill */}
                    <g
                      onClick={() => !isCurrentSolved && handleChooseSide('left')}
                      className={isCurrentSolved ? 'cursor-default' : 'cursor-pointer'}
                    >
                      <rect
                        x={HILL_LEFT_X - 44}
                        y={HILL_BASE_Y + 13}
                        width="88"
                        height="30"
                        rx="9"
                        fill={
                          activeDragSide === 'left' ||
                          (isCurrentSolved && activeQ.correctSide === 'left')
                            ? '#EFF6FF'
                            : '#FFFFFF'
                        }
                        stroke={
                          activeDragSide === 'left' ||
                          (isCurrentSolved && activeQ.correctSide === 'left')
                            ? '#2563EB'
                            : wrongSide === 'left'
                            ? '#E11D48'
                            : '#CBD5E1'
                        }
                        strokeWidth="1.8"
                      />
                      <text
                        x={HILL_LEFT_X}
                        y={HILL_BASE_Y + 33}
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="700"
                        fill="#1E293B"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {fmt(activeQ.low)}
                      </text>
                    </g>

                    {/* Right Target Pill */}
                    <g
                      onClick={() => !isCurrentSolved && handleChooseSide('right')}
                      className={isCurrentSolved ? 'cursor-default' : 'cursor-pointer'}
                    >
                      <rect
                        x={HILL_LEFT_X + HILL_SPAN_X - 44}
                        y={HILL_BASE_Y + 13}
                        width="88"
                        height="30"
                        rx="9"
                        fill={
                          activeDragSide === 'right' ||
                          (isCurrentSolved && activeQ.correctSide === 'right')
                            ? '#ECFDF5'
                            : '#FFFFFF'
                        }
                        stroke={
                          activeDragSide === 'right' ||
                          (isCurrentSolved && activeQ.correctSide === 'right')
                            ? '#059669'
                            : wrongSide === 'right'
                            ? '#E11D48'
                            : '#CBD5E1'
                        }
                        strokeWidth="1.8"
                      />
                      <text
                        x={HILL_LEFT_X + HILL_SPAN_X}
                        y={HILL_BASE_Y + 33}
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="700"
                        fill="#1E293B"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {fmt(activeQ.high)}
                      </text>
                    </g>

                    {/* SLEEK DRAGGABLE NUMBER CAR */}
                    <g
                      transform={`translate(${carPoint.x}, ${carPoint.y}) rotate(${carAngle})`}
                      onPointerDown={handleCarPointerDown}
                      onPointerMove={handleCarPointerMove}
                      onPointerUp={handleCarPointerUp}
                      onPointerCancel={handleCarPointerUp}
                      className={
                        isCurrentSolved
                          ? 'cursor-default'
                          : isDragging
                          ? 'cursor-grabbing'
                          : 'cursor-grab'
                      }
                    >
                      <rect x="-56" y="-68" width="112" height="72" fill="transparent" />
                      <ellipse cx="0" cy="-1" rx="41" ry="4" fill="#0F172A" fillOpacity="0.16" />

                      {/* Car Roof & Cabin */}
                      <path
                        d="M -29 -31 C -25 -47 -15 -52 2 -52 C 17 -52 26 -46 31 -31 Z"
                        fill="#3B82F6"
                        stroke="#1D4ED8"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      {/* Front & Rear Windows */}
                      <path
                        d="M -22 -32 C -19 -43 -12 -46 -2 -46 L -2 -32 Z"
                        fill="#E0F2FE"
                      />
                      <path
                        d="M 3 -46 C 13 -46 20 -42 24 -32 L 3 -32 Z"
                        fill="#E0F2FE"
                      />

                      {/* Sleek Lower Car Body */}
                      <path
                        d="M -45 -16 C -45 -26 -39 -32 -28 -32 L 30 -32 C 40 -32 46 -26 46 -17 L 46 -11 C 46 -8 43 -6 39 -6 L -39 -6 C -43 -6 -45 -8 -45 -11 Z"
                        fill="#2563EB"
                        stroke="#1D4ED8"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />

                      {/* Headlight & Tail Light */}
                      <rect x="41" y="-22" width="5" height="7" rx="2.5" fill="#FEF08A" />
                      <rect x="-45.5" y="-22" width="4.5" height="7" rx="2" fill="#FCA5A5" />

                      {/* Crisp High-Contrast Number Door Badge */}
                      <rect
                        x="-32"
                        y="-28.5"
                        width="64"
                        height="20"
                        rx="6"
                        fill="#FFFFFF"
                        stroke="#BFDBFE"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="-13.5"
                        textAnchor="middle"
                        fontSize="14.5"
                        fontWeight="800"
                        fill="#0F172A"
                        style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em' }}
                      >
                        {fmt(activeQ.num)}
                      </text>

                      {/* Detailed Rotating Wheels */}
                      <g transform={`translate(-24, -7) rotate(${wheelDeg})`}>
                        <circle r="9" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
                        <circle r="4.5" fill="#E2E8F0" />
                        <circle r="1.6" fill="#475569" />
                        <line x1="-4" y1="0" x2="4" y2="0" stroke="#64748B" strokeWidth="1.3" />
                        <line x1="0" y1="-4" x2="0" y2="4" stroke="#64748B" strokeWidth="1.3" />
                      </g>
                      <g transform={`translate(24, -7) rotate(${wheelDeg})`}>
                        <circle r="9" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
                        <circle r="4.5" fill="#E2E8F0" />
                        <circle r="1.6" fill="#475569" />
                        <line x1="-4" y1="0" x2="4" y2="0" stroke="#64748B" strokeWidth="1.3" />
                        <line x1="0" y1="-4" x2="0" y2="4" stroke="#64748B" strokeWidth="1.3" />
                      </g>
                    </g>
                  </svg>
                </div>

                {/* BOTTOM NUMBER CHOICE BUTTONS (NO EXTRA LABELS) */}
                <div>
                  {!isCurrentSolved ? (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={status === 'rolling'}
                        onClick={() => handleChooseSide('left')}
                        className={`px-5 py-3.5 rounded-xl border flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${
                          wrongSide === 'left'
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-slate-50 hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-900'
                        }`}
                      >
                        <ArrowLeft size={18} className="text-blue-600" />
                        <span className="text-2xl font-bold tabular-nums">{fmt(activeQ.low)}</span>
                      </button>

                      <button
                        type="button"
                        disabled={status === 'rolling'}
                        onClick={() => handleChooseSide('right')}
                        className={`px-5 py-3.5 rounded-xl border flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${
                          wrongSide === 'right'
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-slate-50 hover:bg-emerald-50 border-slate-200 hover:border-emerald-300 text-slate-900'
                        }`}
                      >
                        <span className="text-2xl font-bold tabular-nums">{fmt(activeQ.high)}</span>
                        <ArrowRight size={18} className="text-emerald-600" />
                      </button>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                        <span className="text-sm font-semibold text-emerald-950 tabular-nums">
                          Nearest {activeQ.unitSingular} of {fmt(activeQ.num)} is{' '}
                          <strong className="font-bold">{fmt(activeQ.answer)}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleReplayCurrent}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100/50 border border-emerald-200 text-xs font-semibold text-emerald-800 transition-colors cursor-pointer"
                        >
                          Replay
                        </button>
                        <button
                          type="button"
                          onClick={handleAdvanceNext}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <span>
                            {activeIndex < ALL_QUESTIONS.length - 1 ? 'Next Question' : 'See Summary'}
                          </span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* MINIMAL SEZY FOOTER */}
              <div className="flex items-center justify-center gap-3 px-2 shrink-0">
                <Mascot3D mood={sezyMood} width={52} height={56} />
                <p className="text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
                  {sezyTip}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: COMPLETED TABLE SUMMARY */}
        {stage === 'complete' && (
          <motion.div
            key="p12-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-2">
              <Mascot3D mood="dance" width={124} height={132} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-2">
              All <span className="text-emerald-600 whitespace-nowrap">12 Questions</span> Completed!
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mb-5">
              Here is your completed NCERT rounding table:
            </p>

            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white mb-6">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className="bg-[#4585A8] text-white text-xs sm:text-sm font-semibold">
                    <th className="py-2.5 px-3 border-r border-white/20">Number</th>
                    <th className="py-2.5 px-3 border-r border-white/20">Nearest Tens</th>
                    <th className="py-2.5 px-3 border-r border-white/20">Nearest Hundreds</th>
                    <th className="py-2.5 px-3">Nearest Thousands</th>
                  </tr>
                </thead>
                <tbody>
                  {TABLE_NUMBERS.map((num, rowIdx) => (
                    <tr key={num} className="border-t border-slate-200 even:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-bold text-slate-900 border-r border-slate-200 tabular-nums">
                        {fmt(num)}
                      </td>
                      {UNIT_ORDER.map((unit, colIdx) => {
                        const q = ALL_QUESTIONS[rowIdx * 3 + colIdx];
                        return (
                          <td
                            key={q.id}
                            className="py-2.5 px-3 font-bold text-emerald-700 border-r last:border-r-0 border-slate-200 tabular-nums"
                          >
                            {fmt(q.answer)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => {
                handleResetAll();
                setStage('play');
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 font-semibold text-sm transition-colors cursor-pointer shadow-xs"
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
