import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Play,
  Flag,
  Trash2,
  Delete,
  Sparkles,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

const EXPECTED_STEPS = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000];
const MISSING_VALUES = [3000, 4000, 5000, 6000, 7000, 8000];
const INITIAL_SHUFFLED_BRICKS = [5000, 3000, 8000, 4000, 7000, 6000];

// Canonical reference dimensions that scale proportionally to fit any screen without scrolling or wrapping
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

// Exact staircase geometry inside the inner canvas
const STEP_WIDTH = 96;
const STEP_HEIGHT = 36;
const STEP_START_X = 16;
const STEP_DX = 62;
const STEP_START_Y = 18;
const STEP_DY = 35;
const SEZY_W = 74;
const SEZY_H = 78;

type Page3Stage = 'intro' | 'game' | 'gift' | 'write-number';

const formatNumber = (n: number) => n.toLocaleString('en-IN');

function shuffleBricks(values: number[]): number[] {
  const arr = [...values];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const isSorted = arr.every((v, idx) => v === MISSING_VALUES[idx]);
  if (isSorted) {
    [arr[0], arr[2]] = [arr[2], arr[0]];
  }
  return arr;
}

export const Page3: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page3Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  // Staircase game state (Slots 0..8 -> 1,000..9,000)
  const [placedSlots, setPlacedSlots] = useState<(number | null)[]>([
    1000,
    2000,
    null,
    null,
    null,
    null,
    null,
    null,
    9000,
  ]);
  const [trayBricks, setTrayBricks] = useState<number[]>(INITIAL_SHUFFLED_BRICKS);
  const [activeSlot, setActiveSlot] = useState<number | null>(2);

  // Climbing state
  const [climbState, setClimbState] = useState<'building' | 'climbing' | 'broken' | 'won'>('building');
  const [sezyStep, setSezyStep] = useState<number>(0);
  const [sezyFallen, setSezyFallen] = useState<boolean>(false);
  const [sezyMood, setSezyMood] = useState<MascotMood>('idle');
  const [verifiedUpTo, setVerifiedUpTo] = useState<number>(1);
  const [brokenStepIndex, setBrokenStepIndex] = useState<number | null>(null);
  const [brokenStepValue, setBrokenStepValue] = useState<number | null>(null);

  // Gift reveal state
  const [giftOpened, setGiftOpened] = useState<boolean>(false);

  // Write 10,000 number challenge state
  const [enteredDigits, setEnteredDigits] = useState<string>('');
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [verifyHint, setVerifyHint] = useState<string>('');
  const [shakeInput, setShakeInput] = useState<boolean>(false);

  const climbTimersRef = useRef<number[]>([]);
  const shakeTimerRef = useRef<number | null>(null);

  const clearClimbTimers = () => {
    climbTimersRef.current.forEach((id) => window.clearTimeout(id));
    climbTimersRef.current = [];
  };

  // Auto-scale the canonical side-by-side staircase board to fit any viewport cleanly with zero scroll
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 500 ? 12 : 28;
      const padY = rect.height < 420 ? 12 : 24;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      const nextScale = Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15);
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

  // Hide floating corner mascot on Page3 because Sezy appears directly on the staircase and victory reveal
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearClimbTimers();
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  // Support Teacher Mode "Reveal Answers" toggle
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'game') {
      clearClimbTimers();
      setPlacedSlots([...EXPECTED_STEPS]);
      setActiveSlot(null);
      setBrokenStepIndex(null);
      setBrokenStepValue(null);
      setSezyFallen(false);
      setVerifiedUpTo(8);
      setSezyStep(8);
      setSezyMood('dance');
      setClimbState('won');
    } else if (stage === 'gift') {
      setGiftOpened(true);
    } else if (stage === 'write-number') {
      setEnteredDigits('10000');
      setVerifyStatus('correct');
      setVerifyHint('');
    }
  }, [revealAnswers, stage]);

  // Keyboard support for the 1 and 0 number writing challenge
  useEffect(() => {
    if (stage !== 'write-number' || verifyStatus === 'correct') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '0') {
        handleAppendDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && enteredDigits.length > 0) {
        handleVerifyNumber();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, verifyStatus, enteredDigits]);

  const placedMissingCount = placedSlots.slice(2, 8).filter((v) => v !== null).length;
  const isAllPlaced = placedMissingCount === 6;

  const findNextEmptySlot = (slots: (number | null)[], preferred: number | null): number | null => {
    if (preferred !== null && preferred >= 2 && preferred <= 7 && slots[preferred] === null) {
      return preferred;
    }
    for (let i = 2; i <= 7; i++) {
      if (slots[i] === null) return i;
    }
    return null;
  };

  const resetClimbFeedback = () => {
    clearClimbTimers();
    setClimbState('building');
    setSezyStep(0);
    setSezyFallen(false);
    setSezyMood('idle');
    setVerifiedUpTo(1);
    setBrokenStepIndex(null);
    setBrokenStepValue(null);
  };

  const handlePlaceBrick = (brickValue: number) => {
    if (climbState === 'climbing' || climbState === 'won') return;
    if (climbState === 'broken') {
      resetClimbFeedback();
    }

    const existingIndex = placedSlots.indexOf(brickValue);
    if (existingIndex >= 2 && existingIndex <= 7) {
      const nextSlots = [...placedSlots];
      nextSlots[existingIndex] = null;
      setPlacedSlots(nextSlots);
      setActiveSlot(existingIndex);
      return;
    }

    const targetSlot = findNextEmptySlot(placedSlots, activeSlot);
    if (targetSlot === null) return;

    const nextSlots = [...placedSlots];
    nextSlots[targetSlot] = brickValue;
    setPlacedSlots(nextSlots);

    const upcomingEmpty = findNextEmptySlot(nextSlots, null);
    setActiveSlot(upcomingEmpty);
    setSezyMood('curious');
  };

  const handleSlotClick = (slotIndex: number) => {
    if (slotIndex < 2 || slotIndex > 7) return;
    if (climbState === 'climbing' || climbState === 'won') return;
    if (climbState === 'broken') {
      resetClimbFeedback();
    }

    if (placedSlots[slotIndex] !== null) {
      const nextSlots = [...placedSlots];
      nextSlots[slotIndex] = null;
      setPlacedSlots(nextSlots);
      setActiveSlot(slotIndex);
    } else {
      setActiveSlot(slotIndex);
    }
  };

  const handleClearSteps = () => {
    resetClimbFeedback();
    setPlacedSlots([1000, 2000, null, null, null, null, null, null, 9000]);
    setActiveSlot(2);
  };

  const handlePlayAgain = () => {
    resetClimbFeedback();
    setPlacedSlots([1000, 2000, null, null, null, null, null, null, 9000]);
    setTrayBricks(shuffleBricks(MISSING_VALUES));
    setActiveSlot(2);
    setGiftOpened(false);
    setEnteredDigits('');
    setVerifyStatus('idle');
    setVerifyHint('');
    setStage('game');
  };

  const handleFixFromBreak = () => {
    if (brokenStepIndex === null) {
      handleClearSteps();
      return;
    }
    const nextSlots = [...placedSlots];
    for (let i = brokenStepIndex; i <= 7; i++) {
      nextSlots[i] = null;
    }
    const target = brokenStepIndex;
    resetClimbFeedback();
    setPlacedSlots(nextSlots);
    setActiveSlot(target);
  };

  const handleClimb = () => {
    if (!isAllPlaced || climbState === 'climbing') return;

    clearClimbTimers();
    setClimbState('climbing');
    setSezyFallen(false);
    setBrokenStepIndex(null);
    setBrokenStepValue(null);
    setVerifiedUpTo(1);
    setSezyStep(0);
    setSezyMood('run');

    let stepDelay = 360;
    const STEP_INTERVAL = 440;

    for (let i = 1; i <= 8; i++) {
      const currentVal = placedSlots[i];
      const expectedVal = EXPECTED_STEPS[i];
      const isWrong = currentVal !== expectedVal;

      const t = window.setTimeout(() => {
        setSezyStep(i);

        if (isWrong) {
          const breakTimer = window.setTimeout(() => {
            setBrokenStepIndex(i);
            setBrokenStepValue(currentVal);
            setClimbState('broken');
            setSezyMood('sad');
            setSezyFallen(true);
          }, 220);
          climbTimersRef.current.push(breakTimer);
        } else {
          setVerifiedUpTo(i);
          if (i === 8) {
            const winTimer = window.setTimeout(() => {
              setClimbState('won');
              setSezyMood('dance');
            }, 260);
            climbTimersRef.current.push(winTimer);
          }
        }
      }, stepDelay);

      climbTimersRef.current.push(t);
      if (isWrong) {
        break;
      }
      stepDelay += STEP_INTERVAL;
    }
  };

  const handleGoToGift = () => {
    setGiftOpened(false);
    setStage('gift');
  };

  const handleOpenGift = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!giftOpened) {
      setGiftOpened(true);
    } else {
      setStage('write-number');
    }
  };

  const handleAppendDigit = (digit: '1' | '0') => {
    if (verifyStatus === 'correct') return;
    if (enteredDigits.length >= 7) return;
    setEnteredDigits((prev) => prev + digit);
    if (verifyStatus === 'wrong') {
      setVerifyStatus('idle');
      setVerifyHint('');
    }
  };

  const handleBackspace = () => {
    if (verifyStatus === 'correct') return;
    setEnteredDigits((prev) => prev.slice(0, -1));
    if (verifyStatus === 'wrong') {
      setVerifyStatus('idle');
      setVerifyHint('');
    }
  };

  const handleClearDigits = () => {
    if (verifyStatus === 'correct') return;
    setEnteredDigits('');
    setVerifyStatus('idle');
    setVerifyHint('');
  };

  const handleVerifyNumber = () => {
    if (enteredDigits.length === 0 || verifyStatus === 'correct') return;

    if (enteredDigits === '10000') {
      setVerifyStatus('correct');
      setVerifyHint('');
      markCompleted('page-3');
    } else {
      setVerifyStatus('wrong');
      if (enteredDigits === '1000') {
        setVerifyHint('1,000 is one thousand. Try adding one more zero!');
      } else if (enteredDigits.startsWith('1') && enteredDigits.length > 5) {
        setVerifyHint('Too many zeros! Check carefully and try again.');
      } else if (!enteredDigits.startsWith('1')) {
        setVerifyHint('Start with 1, then count how many zeros make Ten Thousand.');
      } else {
        setVerifyHint('Not quite right — try again using 1 and 0!');
      }

      setShakeInput(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => {
        setShakeInput(false);
      }, 420);
    }
  };

  const getStepX = (index: number) => STEP_START_X + index * STEP_DX;
  const getStepY = (index: number) => STEP_START_Y + index * STEP_DY;

  const sezyX = getStepX(sezyStep) + (STEP_WIDTH - SEZY_W) / 2;
  const sezyY = sezyFallen
    ? Math.max(8, getStepY(sezyStep) - 62)
    : getStepY(sezyStep) + STEP_HEIGHT - 4;

  const isNumberSolved = verifyStatus === 'correct' || (stage === 'write-number' && revealAnswers);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('game');
      } else if (stage === 'gift' && giftOpened) {
        setStage('write-number');
      } else if (stage === 'write-number' && isNumberSolved) {
        nextTopic();
      }
    },
    () => {
      if (stage === 'write-number') {
        setStage('gift');
      } else if (stage === 'gift') {
        setStage('game');
      } else if (stage === 'game') {
        clearClimbTimers();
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
      className={`absolute inset-0 overflow-hidden bg-transparent flex items-center justify-center select-none ${
        stage === 'intro' || (stage === 'gift' && giftOpened) ? 'cursor-pointer px-6' : 'px-4'
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: INTRO QUESTION */}
        {stage === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-base sm:text-xl font-medium text-indigo-600 mb-3">
              Ready for a bigger challenge?
            </p>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-gray-900 tracking-tight leading-tight mb-9 text-balance">
              Can you do the same with{' '}
              <span className="text-blue-600">big numbers</span>?
            </h1>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStage('game');
              }}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer"
            >
              <span>Let&apos;s Try</span>
              <ArrowRight size={18} />
            </button>
          </motion.div>
        )}

        {/* STAGE 2: STAIRCASE CLIMBING GAME (1,000 TO 9,000) */}
        {stage === 'game' && (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative overflow-hidden shrink-0"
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
              className="absolute top-0 left-0 flex flex-col px-6 py-4"
            >
              {/* Top Prompt */}
              <div className="mb-4 shrink-0">
                <p className="text-sm font-medium text-indigo-600 mb-0.5">
                  Adding by 1,000 · Build the Staircase
                </p>
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight leading-tight">
                  Let us start with <span className="text-blue-600 tabular-nums whitespace-nowrap">1,000</span>. Help Sezy climb to{' '}
                  <span className="text-blue-600 tabular-nums whitespace-nowrap">9,000</span>
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Place the missing bricks in order by adding 1,000 each step. If a brick is in the wrong spot, the stair will break!
                </p>
              </div>

              {/* Always Side-by-Side Two-Zone Stage */}
              <div className="flex-1 flex flex-row gap-5 min-h-0">
                {/* Left Zone: Ascending Staircase */}
                <div
                  onClick={() => {
                    if (climbState === 'won') {
                      handleGoToGift();
                    }
                  }}
                  className={`flex-1 bg-white border border-gray-200 rounded-2xl p-4 relative overflow-hidden ${
                    climbState === 'won' ? 'cursor-pointer' : ''
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="absolute left-4 right-4 bottom-[18px] h-px bg-gray-200"
                  />

                  <div className="relative w-full h-full">
                    {/* Sezy Mascot Climbing on the Stairs */}
                    <motion.div
                      animate={{
                        left: sezyX,
                        bottom: sezyY,
                        rotate: sezyFallen ? -16 : 0,
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: sezyFallen ? 140 : 210,
                        damping: sezyFallen ? 14 : 20,
                      }}
                      className="absolute z-20 pointer-events-none"
                      style={{ width: SEZY_W, height: SEZY_H }}
                    >
                      <Mascot3D
                        mood={sezyMood}
                        runDirection={climbState === 'climbing' ? 1 : 0}
                        width={SEZY_W}
                        height={SEZY_H}
                      />
                    </motion.div>

                    {/* 9 Ascending Steps */}
                    {placedSlots.map((val, idx) => {
                      const isFixed = idx === 0 || idx === 1 || idx === 8;
                      const isGoal = idx === 8;
                      const isActiveTarget =
                        !isFixed && activeSlot === idx && climbState === 'building';
                      const isBroken = brokenStepIndex === idx;
                      const isVerified =
                        !isFixed &&
                        (climbState === 'climbing' || climbState === 'won' || climbState === 'broken') &&
                        idx <= verifiedUpTo &&
                        !isBroken;

                      const x = getStepX(idx);
                      const y = getStepY(idx);

                      return (
                        <div
                          key={idx}
                          style={{
                            left: x,
                            bottom: y,
                            width: STEP_WIDTH,
                            height: STEP_HEIGHT,
                          }}
                          className="absolute z-10"
                        >
                          {isFixed && (
                            <div
                              aria-hidden="true"
                              className="absolute top-full left-1/2 -translate-x-1/2 w-2 bg-gray-200/80"
                              style={{ height: `${y + 4}px` }}
                            />
                          )}

                          {isBroken ? (
                            <div className="relative w-full h-full flex items-center justify-center">
                              <motion.div
                                initial={{ rotate: 0, y: 0, x: 0 }}
                                animate={{ rotate: -18, y: 24, x: -6 }}
                                transition={{ duration: 0.38, ease: 'easeIn' }}
                                className="w-1/2 h-full bg-rose-500 border border-rose-600 rounded-l-lg flex items-center justify-end pr-0.5 text-sm font-bold text-white tabular-nums overflow-hidden"
                              >
                                {val !== null ? formatNumber(val).slice(0, 2) : ''}
                              </motion.div>
                              <motion.div
                                initial={{ rotate: 0, y: 0, x: 0 }}
                                animate={{ rotate: 20, y: 28, x: 6 }}
                                transition={{ duration: 0.38, ease: 'easeIn' }}
                                className="w-1/2 h-full bg-rose-600 border border-rose-700 rounded-r-lg flex items-center justify-start pl-0.5 text-sm font-bold text-white tabular-nums overflow-hidden"
                              >
                                {val !== null ? formatNumber(val).slice(2) : ''}
                              </motion.div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isFixed || climbState === 'climbing' || climbState === 'won'}
                              onClick={() => handleSlotClick(idx)}
                              aria-label={
                                isFixed
                                  ? `Fixed step ${formatNumber(EXPECTED_STEPS[idx])}`
                                  : val !== null
                                  ? `Step ${idx + 1} with brick ${formatNumber(val)}. Click to remove.`
                                  : `Empty step ${idx + 1}. Click to select.`
                              }
                              className={`relative w-full h-full rounded-lg flex items-center justify-center gap-1 text-sm font-bold tabular-nums transition-colors duration-150 ${
                                isGoal
                                  ? 'bg-indigo-600 text-white border border-indigo-700 shadow-xs cursor-default'
                                  : isFixed
                                  ? 'bg-slate-800 text-white border border-slate-900 shadow-xs cursor-default'
                                  : isVerified
                                  ? 'bg-emerald-500 text-white border border-emerald-600 shadow-xs'
                                  : val !== null
                                  ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-600 shadow-xs cursor-pointer'
                                  : isActiveTarget
                                  ? 'bg-blue-50 border-2 border-dashed border-blue-500 text-blue-600 cursor-pointer'
                                  : 'bg-gray-50 hover:bg-blue-50/50 border-2 border-dashed border-gray-300 text-gray-400 cursor-pointer'
                              }`}
                            >
                              {isGoal && <Flag size={13} className="shrink-0" />}
                              <span>{val !== null ? formatNumber(val) : '?'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Zone: Missing Bricks Panel */}
                <div className="w-[316px] shrink-0 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-hidden">
                  <div>
                    <div className="flex items-baseline justify-between mb-1">
                      <h2 className="text-base font-semibold text-gray-900">Missing Bricks</h2>
                      <span className="text-xs font-medium text-gray-500 tabular-nums">
                        {placedMissingCount} / 6 placed
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-3">
                      Tap a brick to place it on the staircase. Tap any placed brick to take it back.
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      {trayBricks.map((brick) => {
                        const isPlaced = placedSlots.includes(brick);
                        const isDisabled = climbState === 'climbing' || climbState === 'won';

                        return (
                          <button
                            key={brick}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handlePlaceBrick(brick)}
                            className={`py-2.5 px-3 rounded-xl text-base font-bold tabular-nums border transition-colors duration-150 ${
                              isPlaced
                                ? 'bg-gray-50 border-gray-200 text-gray-400 line-through hover:bg-gray-100 cursor-pointer'
                                : 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100 hover:border-amber-400 cursor-pointer'
                            } ${isDisabled ? 'opacity-60 cursor-default' : ''}`}
                          >
                            {formatNumber(brick)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Feedback Message */}
                  <div className="min-h-[60px] flex flex-col justify-center">
                    <AnimatePresence mode="wait">
                      {climbState === 'broken' && (
                        <motion.div
                          key="broken-msg"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
                        >
                          <div className="flex items-start gap-2">
                            <XCircle size={17} className="text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-sm">Oops! The stair broke!</p>
                              <p className="text-xs text-rose-700 mt-0.5 leading-snug">
                                {brokenStepValue !== null
                                  ? `${formatNumber(brokenStepValue)} is in the wrong place. Keep adding 1,000 in order!`
                                  : 'Check the order of your bricks and try again.'}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {climbState === 'won' && (
                        <motion.div
                          key="won-msg"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm"
                        >
                          <div className="flex items-start gap-2">
                            <CheckCircle2 size={17} className="text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-sm">You Won!</p>
                              <p className="text-xs text-emerald-700 mt-0.5 leading-snug">
                                You crossed 9,000! Tap below to open your surprise gift.
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {climbState === 'climbing' && (
                        <motion.p
                          key="climbing-msg"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-medium text-blue-600 text-center"
                        >
                          Sezy is climbing the stairs...
                        </motion.p>
                      )}

                      {climbState === 'building' && (
                        <motion.p
                          key="building-msg"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-gray-500 text-center"
                        >
                          {isAllPlaced
                            ? 'All bricks are placed! Press Climb Stairs to test your staircase.'
                            : 'Fill all 6 empty steps between 2,000 and 9,000.'}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-2 shrink-0">
                    {climbState === 'broken' ? (
                      <button
                        type="button"
                        onClick={handleFixFromBreak}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <RotateCcw size={16} />
                        <span>Fix Steps &amp; Try Again</span>
                      </button>
                    ) : climbState === 'won' ? (
                      <>
                        <button
                          type="button"
                          onClick={handleGoToGift}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                        >
                          <span>Open Your Gift</span>
                          <ArrowRight size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={handlePlayAgain}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-900 border border-gray-200 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <RotateCcw size={14} />
                          <span>Replay Stairs</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleClimb}
                          disabled={!isAllPlaced || climbState === 'climbing'}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Play size={16} />
                          <span>
                            {climbState === 'climbing'
                              ? 'Climbing...'
                              : isAllPlaced
                              ? 'Climb Stairs'
                              : `Place ${6 - placedMissingCount} More Brick${6 - placedMissingCount === 1 ? '' : 's'}`}
                          </span>
                        </button>

                        {placedMissingCount > 0 && climbState === 'building' && (
                          <button
                            type="button"
                            onClick={handleClearSteps}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-900 border border-gray-200 font-medium text-xs transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                            <span>Clear Steps</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: SURPRISE GIFT BOX -> REVEALS "TEN THOUSAND" */}
        {stage === 'gift' && (
          <motion.div
            key="gift"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              You crossed 9,000!
            </p>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-8 text-balance">
              {giftOpened ? (
                <>
                  Your reward is <span className="text-blue-600 whitespace-nowrap">Ten Thousand</span>!
                </>
              ) : (
                <>
                  You earned a special <span className="text-blue-600">gift</span>!
                </>
              )}
            </h1>

            {/* Interactive Gift Box */}
            <div className="relative flex flex-col items-center justify-center mb-8">
              {/* Revealed "Ten Thousand" Card rising out of the opened gift box */}
              <AnimatePresence>
                {giftOpened && (
                  <motion.div
                    key="gift-reveal"
                    initial={{ opacity: 0, y: 40, scale: 0.85 }}
                    animate={{ opacity: 1, y: -12, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                    className="relative z-20 mb-2 px-7 py-5 rounded-2xl bg-white border-2 border-blue-200 shadow-lg flex flex-col items-center"
                  >
                    <span className="text-xs sm:text-sm font-medium text-gray-500 tabular-nums mb-1">
                      9,000 + 1,000
                    </span>
                    <span className="text-3xl sm:text-5xl font-extrabold text-blue-600 tracking-tight whitespace-nowrap">
                      Ten Thousand
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Clickable Crafted Gift Box */}
              <button
                type="button"
                onClick={handleOpenGift}
                aria-label={giftOpened ? 'Continue to writing Ten Thousand' : 'Tap to open your gift box'}
                className="relative focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 rounded-2xl p-2 cursor-pointer group"
              >
                {/* Burst Sparkles when opened */}
                {giftOpened && (
                  <div aria-hidden="true" className="pointer-events-none absolute -top-6 inset-x-0 flex justify-center gap-8">
                    <motion.span
                      initial={{ opacity: 1, y: 12, x: 0 }}
                      animate={{ opacity: 0, y: -28, x: -24 }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="text-amber-500"
                    >
                      <Sparkles size={20} />
                    </motion.span>
                    <motion.span
                      initial={{ opacity: 1, y: 12, x: 0 }}
                      animate={{ opacity: 0, y: -32, x: 24 }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="text-blue-500"
                    >
                      <Sparkles size={20} />
                    </motion.span>
                  </div>
                )}

                <div className="relative w-36 h-32 sm:w-44 sm:h-40 flex flex-col items-center justify-end">
                  {/* Gift Lid + Bow */}
                  <motion.div
                    animate={
                      giftOpened
                        ? { y: -42, x: 26, rotate: 24, opacity: 0 }
                        : { y: [0, -3, 0], rotate: 0, opacity: 1 }
                    }
                    transition={
                      giftOpened
                        ? { duration: 0.45, ease: 'easeOut' }
                        : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                    }
                    className="relative z-20 w-[108%] flex flex-col items-center"
                  >
                    {/* Ribbon Bow */}
                    <div className="flex items-end justify-center -mb-1">
                      <div className="w-7 h-5 rounded-tl-full rounded-tr-full rounded-bl-full border-4 border-amber-400 bg-amber-300/60 -mr-1.5" />
                      <div className="w-7 h-5 rounded-tl-full rounded-tr-full rounded-br-full border-4 border-amber-400 bg-amber-300/60 -ml-1.5" />
                    </div>
                    {/* Lid Bar */}
                    <div className="w-full h-8 sm:h-9 rounded-xl bg-blue-600 group-hover:bg-blue-700 border border-blue-700 shadow-sm relative flex items-center justify-center transition-colors">
                      <div className="w-6 h-full bg-amber-400" />
                    </div>
                  </motion.div>

                  {/* Gift Box Body */}
                  <div className="relative z-10 w-full h-22 sm:h-26 rounded-b-2xl rounded-t-sm bg-blue-500 group-hover:bg-blue-600 border border-blue-600 shadow-md flex items-center justify-center overflow-hidden transition-colors -mt-0.5">
                    {/* Vertical Ribbon */}
                    <div className="w-6 h-full bg-amber-400" />
                    {/* Horizontal Ribbon */}
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 bg-amber-400/90" />
                  </div>
                </div>
              </button>
            </div>

            {!giftOpened ? (
              <p className="text-sm sm:text-base font-medium text-gray-600">
                Tap the gift box to open it
              </p>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.25 }}
                className="flex flex-col items-center gap-4"
              >
                <p className="text-sm sm:text-base text-gray-600 max-w-md">
                  When we add <span className="whitespace-nowrap tabular-nums">1,000</span> to <span className="whitespace-nowrap tabular-nums">9,000</span>, we get <strong className="text-gray-900 whitespace-nowrap">Ten Thousand</strong>!
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setStage('write-number');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  <span>Write It as a Number</span>
                  <ArrowRight size={17} />
                </button>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* STAGE 4: WRITE "TEN THOUSAND" IN NUMBERS USING 1 AND 0 */}
        {stage === 'write-number' && (
          <motion.div
            key="write-number"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              Your Turn · Use 1 and 0
            </p>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-7 text-balance">
              Can you write <span className="text-blue-600 whitespace-nowrap">Ten Thousand</span> in numbers?
            </h1>

            {/* Number Entry Box */}
            <motion.div
              animate={shakeInput ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.36, ease: 'easeInOut' }}
              className={`w-full max-w-sm h-20 sm:h-24 rounded-2xl border-2 flex items-center justify-center px-6 mb-6 transition-colors duration-200 ${
                isNumberSolved
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                  : verifyStatus === 'wrong'
                  ? 'bg-rose-50/70 border-rose-400 text-rose-700'
                  : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              {isNumberSolved ? (
                <span className="text-4xl sm:text-5xl font-bold tabular-nums tracking-wider">
                  10,000
                </span>
              ) : enteredDigits.length > 0 ? (
                <span className="text-4xl sm:text-5xl font-bold tabular-nums tracking-widest">
                  {enteredDigits}
                </span>
              ) : (
                <span className="text-lg sm:text-xl font-medium text-gray-400">
                  Tap 1 and 0 below
                </span>
              )}
            </motion.div>

            {/* Digit Pad: 1, 0, Backspace */}
            {!isNumberSolved && (
              <div className="flex items-center justify-center gap-3 sm:gap-4 mb-6">
                <button
                  type="button"
                  onClick={() => handleAppendDigit('1')}
                  aria-label="Enter digit 1"
                  className="w-20 h-16 sm:w-24 sm:h-20 rounded-2xl bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-400 text-3xl sm:text-4xl font-bold text-gray-900 tabular-nums shadow-xs transition-colors cursor-pointer"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => handleAppendDigit('0')}
                  aria-label="Enter digit 0"
                  className="w-20 h-16 sm:w-24 sm:h-20 rounded-2xl bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-400 text-3xl sm:text-4xl font-bold text-gray-900 tabular-nums shadow-xs transition-colors cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  disabled={enteredDigits.length === 0}
                  aria-label="Delete last digit"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gray-50 hover:bg-gray-100 disabled:opacity-40 border border-gray-200 text-gray-600 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Delete size={24} />
                </button>
              </div>
            )}

            {/* Verify / Reset Actions */}
            {!isNumberSolved && (
              <div className="flex items-center justify-center gap-3 mb-5">
                {enteredDigits.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearDigits}
                    className="px-4 py-3 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 font-medium text-sm transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleVerifyNumber}
                  disabled={enteredDigits.length === 0}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 text-white font-semibold text-base transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <CheckCircle2 size={18} />
                  <span>Verify</span>
                </button>
              </div>
            )}

            {/* Verification Feedback */}
            <div className="min-h-[60px] flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                {verifyStatus === 'wrong' && !isNumberSolved && (
                  <motion.div
                    key={`wrong-${enteredDigits}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-rose-600"
                  >
                    <XCircle size={19} className="shrink-0" />
                    <span>{verifyHint || 'Wrong answer, try again!'}</span>
                  </motion.div>
                )}

                {isNumberSolved && (
                  <motion.div
                    key="genius-win"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    role="status"
                    className="flex flex-col items-center gap-4"
                  >
                    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
                      <Mascot3D mood="dance" width={92} height={98} />
                      <div className="text-center sm:text-left">
                        <div className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-bold text-emerald-600">
                          <CheckCircle2 size={26} className="shrink-0" />
                          <span>Great! You are a genius!</span>
                        </div>
                        <p className="text-sm sm:text-base text-gray-600 mt-1">
                          <span className="whitespace-nowrap">Ten Thousand</span> is written as <strong className="text-gray-900 tabular-nums whitespace-nowrap">10,000</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={nextTopic}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>Next: Place Value Chart</span>
                        <ArrowRight size={16} />
                      </button>
                      {!revealAnswers && (
                        <button
                          type="button"
                          onClick={handlePlayAgain}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-300 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={15} />
                          <span>Play Again</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
