import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Delete,
  Lightbulb,
  Eye,
  Play,
  Undo2,
  ArrowRight,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import { Page7WordBuilder, WORD_BUILDER_CHALLENGES } from './Page7WordBuilder';

type Page7Stage = 'intro' | 'play' | 'word-builder-intro' | 'word-builder' | 'complete';
type ChallengeMode = 'to-words' | 'to-number';
type TrainPhase = 'ready' | 'departing';

// Canonical reference dimensions that scale proportionally to fit any viewport with zero scroll
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

interface TrainChallenge {
  id: number;
  mode: ChallengeMode;
  numberFormatted: string;
  numberRaw: string;
  wordName: string;
  clue: string;
  wordParts?: string[];
  wordBank?: string[];
}

// All 14 fill-in-the-blank rows from NCERT Class 5 Q2 ("Fill in the blanks appropriately. Use commas as required.")
const TRAIN_CHALLENGES: TrainChallenge[] = [
  {
    id: 1,
    mode: 'to-words',
    numberFormatted: '7,209',
    numberRaw: '7209',
    wordName: 'Seven thousand two hundred nine',
    clue: '7 is in Thousands, 2 in Hundreds, 0 in Tens, and 9 in Ones.',
    wordParts: ['Seven thousand', 'two hundred', 'nine'],
    wordBank: ['two hundred', 'ninety', 'Seven thousand', 'nine', 'twenty'],
  },
  {
    id: 2,
    mode: 'to-words',
    numberFormatted: '10,599',
    numberRaw: '10599',
    wordName: 'Ten thousand five hundred ninety-nine',
    clue: '10 is before the comma (Ten thousand), followed by 599.',
    wordParts: ['Ten thousand', 'five hundred', 'ninety-nine'],
    wordBank: ['ninety-nine', 'Ten thousand', 'nine hundred', 'five hundred', 'nineteen'],
  },
  {
    id: 3,
    mode: 'to-number',
    numberFormatted: '10,743',
    numberRaw: '10743',
    wordName: 'Ten thousand seven hundred forty-three',
    clue: 'Write 10, then a comma, then 743 (3 digits after the comma).',
  },
  {
    id: 4,
    mode: 'to-words',
    numberFormatted: '13,579',
    numberRaw: '13579',
    wordName: 'Thirteen thousand five hundred seventy-nine',
    clue: '13 is before the comma (Thirteen thousand), followed by 579.',
    wordParts: ['Thirteen thousand', 'five hundred', 'seventy-nine'],
    wordBank: ['five hundred', 'Thirty thousand', 'seventy-nine', 'Thirteen thousand', 'ninety-seven'],
  },
  {
    id: 5,
    mode: 'to-number',
    numberFormatted: '10,010',
    numberRaw: '10010',
    wordName: 'Ten thousand ten',
    clue: '10 before the comma, 0 in Hundreds, then 10 → 10,010.',
  },
  {
    id: 6,
    mode: 'to-number',
    numberFormatted: '56,491',
    numberRaw: '56491',
    wordName: 'Fifty-six thousand four hundred ninety-one',
    clue: '56 before the comma, then 491 after the comma.',
  },
  {
    id: 7,
    mode: 'to-words',
    numberFormatted: '45,045',
    numberRaw: '45045',
    wordName: 'Forty-five thousand forty-five',
    clue: 'Notice the 0 in the Hundreds place — skip "hundred"!',
    wordParts: ['Forty-five thousand', 'forty-five'],
    wordBank: ['four hundred', 'Forty-five thousand', 'fifty-four', 'forty-five', 'five hundred'],
  },
  {
    id: 8,
    mode: 'to-words',
    numberFormatted: '39,593',
    numberRaw: '39593',
    wordName: 'Thirty-nine thousand five hundred ninety-three',
    clue: '39 before the comma (Thirty-nine thousand), then 593.',
    wordParts: ['Thirty-nine thousand', 'five hundred', 'ninety-three'],
    wordBank: ['ninety-three', 'Thirty-nine thousand', 'thirty-nine', 'five hundred', 'Thirty thousand'],
  },
  {
    id: 9,
    mode: 'to-words',
    numberFormatted: '50,005',
    numberRaw: '50005',
    wordName: 'Fifty thousand five',
    clue: '50 before the comma, 0 Hundreds, 0 Tens, and 5 Ones.',
    wordParts: ['Fifty thousand', 'five'],
    wordBank: ['five hundred', 'fifty', 'Fifty thousand', 'five', 'Five thousand'],
  },
  {
    id: 10,
    mode: 'to-words',
    numberFormatted: '26,050',
    numberRaw: '26050',
    wordName: 'Twenty-six thousand fifty',
    clue: '26 before the comma, 0 in Hundreds, and 50 at the end.',
    wordParts: ['Twenty-six thousand', 'fifty'],
    wordBank: ['five hundred', 'Twenty-six thousand', 'fifteen', 'fifty', 'five'],
  },
  {
    id: 11,
    mode: 'to-words',
    numberFormatted: '81,200',
    numberRaw: '81200',
    wordName: 'Eighty-one thousand two hundred',
    clue: '81 before the comma, then 200 (two hundred) with 0 Tens and 0 Ones.',
    wordParts: ['Eighty-one thousand', 'two hundred'],
    wordBank: ['twenty', 'Eighty-one thousand', 'two', 'two hundred', 'Eighteen thousand'],
  },
  {
    id: 12,
    mode: 'to-number',
    numberFormatted: '90,009',
    numberRaw: '90009',
    wordName: 'Ninety thousand nine',
    clue: '90 before the comma, then 009 (two zeros before 9) → 90,009.',
  },
  {
    id: 13,
    mode: 'to-number',
    numberFormatted: '23,230',
    numberRaw: '23230',
    wordName: 'Twenty-three thousand two hundred thirty',
    clue: '23 before the comma, then 230 after the comma.',
  },
  {
    id: 14,
    mode: 'to-number',
    numberFormatted: '36,001',
    numberRaw: '36001',
    wordName: 'Thirty-six thousand one',
    clue: '36 before the comma, 0 Hundreds, 0 Tens, 1 One → 36,001.',
  },
];

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0'] as const;

// Clean rotating steel wheel used on both engine bonnet & passenger coach
const TrainWheel: React.FC<{ spinning: boolean; size?: number }> = ({
  spinning,
  size = 44,
}) => (
  <motion.div
    animate={spinning ? { rotate: -360 } : { rotate: 0 }}
    transition={
      spinning
        ? { repeat: Infinity, duration: 0.42, ease: 'linear' }
        : { duration: 0.25 }
    }
    style={{ width: size, height: size }}
    className="rounded-full bg-slate-800 border-4 border-slate-500 flex items-center justify-center shadow-sm relative"
  >
    <div className="w-3/5 h-3/5 rounded-full border-2 border-slate-400/80 flex items-center justify-center">
      <div className="w-2 h-2 rounded-full bg-amber-300" />
    </div>
    <div className="absolute inset-x-1.5 h-0.5 bg-slate-400/70" />
    <div className="absolute inset-y-1.5 w-0.5 bg-slate-400/70" />
  </motion.div>
);

export const Page7: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page7Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [trainIdx, setTrainIdx] = useState<number>(0);
  const [wbIdx, setWbIdx] = useState<number>(0);
  const [completedIds, setCompletedIds] = useState<number[]>([]);

  // Mode A ('to-words') state: selected tile indices from wordBank
  const [selectedWordIndices, setSelectedWordIndices] = useState<number[]>([]);
  // Mode B ('to-number') state: typed string including digits and commas
  const [typedNumber, setTypedNumber] = useState<string>('');

  // Train animation & feedback state
  const [status, setStatus] = useState<'idle' | 'wrong' | 'go'>('idle');
  const [trainPhase, setTrainPhase] = useState<TrainPhase>('ready');
  const [feedback, setFeedback] = useState<string>('');
  const [shakeTrain, setShakeTrain] = useState<boolean>(false);
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const shakeTimerRef = useRef<number | null>(null);
  const departTimersRef = useRef<number[]>([]);

  const currentTrain = TRAIN_CHALLENGES[trainIdx];

  const clearDepartTimers = useCallback(() => {
    departTimersRef.current.forEach((id) => window.clearTimeout(id));
    departTimersRef.current = [];
  }, []);

  // Hide corner MascotCompanion so only Page 7's train driver Sezy renders
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      clearDepartTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearDepartTimers]);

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

  // Teacher Mode "Reveal Answers" shows Answer sky ribbon (never auto-fills!)
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage, currentTrain]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-7');
    }
  }, [stage, markCompleted]);

  const triggerShake = useCallback(() => {
    setShakeTrain(true);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => setShakeTrain(false), 380);
  }, []);

  const jumpToTrain = useCallback(
    (idx: number) => {
      clearDepartTimers();
      setTrainIdx(idx);
      setSelectedWordIndices([]);
      setTypedNumber('');
      setStatus('idle');
      setTrainPhase('ready');
      setFeedback('');
      setShowClue(false);
      setShowAnswer(false);
      setShakeTrain(false);
    },
    [clearDepartTimers]
  );

  const handleAdvanceImmediate = useCallback(() => {
    if (trainIdx < TRAIN_CHALLENGES.length - 1) {
      jumpToTrain(trainIdx + 1);
    } else {
      clearDepartTimers();
      setStage('word-builder-intro');
    }
  }, [trainIdx, jumpToTrain, clearDepartTimers]);

  // --- Mode A: Coach Word Tile Handlers ---
  const wordBank = currentTrain.wordBank ?? [];
  const expectedParts = currentTrain.wordParts ?? [];

  const handlePickWordTile = (bankIdx: number) => {
    if (status === 'go') return;
    if (selectedWordIndices.includes(bankIdx)) return;
    if (selectedWordIndices.length >= expectedParts.length) return;
    setSelectedWordIndices((prev) => [...prev, bankIdx]);
    if (status === 'wrong') {
      setStatus('idle');
      setFeedback('');
    }
  };

  const handleRemoveWordSlot = (slotPos: number) => {
    if (status === 'go') return;
    setSelectedWordIndices((prev) => prev.filter((_, i) => i !== slotPos));
    if (status === 'wrong') {
      setStatus('idle');
      setFeedback('');
    }
  };

  const handleUndoWord = () => {
    if (status === 'go' || selectedWordIndices.length === 0) return;
    setSelectedWordIndices((prev) => prev.slice(0, -1));
    if (status === 'wrong') {
      setStatus('idle');
      setFeedback('');
    }
  };

  // --- Mode B: Engine Bonnet Digit & Comma Keypad Handlers ---
  const handleKeyPress = useCallback(
    (key: string) => {
      if (status === 'go') return;
      if (typedNumber.length >= 8) return;
      if (key === ',' && (typedNumber.length === 0 || typedNumber.endsWith(','))) return;
      setTypedNumber((prev) => prev + key);
      if (status === 'wrong') {
        setStatus('idle');
        setFeedback('');
      }
    },
    [status, typedNumber]
  );

  const handleBackspace = useCallback(() => {
    if (status === 'go' || typedNumber.length === 0) return;
    setTypedNumber((prev) => prev.slice(0, -1));
    if (status === 'wrong') {
      setStatus('idle');
      setFeedback('');
    }
  }, [status, typedNumber]);

  const handleClearInput = () => {
    if (status === 'go') return;
    setSelectedWordIndices([]);
    setTypedNumber('');
    setStatus('idle');
    setFeedback('');
  };

  // --- Start Train! Correct -> drives off LEFT, new train rolls in from RIGHT ---
  const launchSuccessDeparture = useCallback(
    (successText: string) => {
      clearDepartTimers();
      setStatus('go');
      setFeedback(successText);
      setCompletedIds((prev) =>
        prev.includes(currentTrain.id) ? prev : [...prev, currentTrain.id]
      );

      // Brief celebration beat, then drive the train off to the left
      const t1 = window.setTimeout(() => {
        setTrainPhase('departing');
      }, 420);

      // Once off-screen on the left, bring in the next train from the right
      const t2 = window.setTimeout(() => {
        if (trainIdx < TRAIN_CHALLENGES.length - 1) {
          setTrainIdx((prev) => prev + 1);
          setSelectedWordIndices([]);
          setTypedNumber('');
          setStatus('idle');
          setTrainPhase('ready');
          setFeedback('');
          setShowClue(false);
          setShowAnswer(false);
        } else {
          setStage('word-builder-intro');
        }
      }, 1220);

      departTimersRef.current = [t1, t2];
    },
    [clearDepartTimers, currentTrain.id, trainIdx]
  );

  const handleStartTrain = useCallback(() => {
    if (status === 'go') return;

    if (currentTrain.mode === 'to-words') {
      const builtParts = selectedWordIndices.map((i) => wordBank[i]);
      if (builtParts.length < expectedParts.length) return;

      const isMatch = expectedParts.every((part, i) => builtParts[i] === part);
      if (isMatch) {
        launchSuccessDeparture(
          `All aboard! ${currentTrain.numberFormatted} = ${currentTrain.wordName}!`
        );
      } else {
        setStatus('wrong');
        setFeedback('Not quite right — tap any word tile on the coach to remove it and try again!');
        triggerShake();
      }
    } else {
      const cleaned = typedNumber.trim();
      if (!cleaned) return;

      if (cleaned === currentTrain.numberFormatted) {
        launchSuccessDeparture(
          `All aboard! ${currentTrain.wordName} = ${currentTrain.numberFormatted}!`
        );
      } else if (cleaned.replace(/,/g, '') === currentTrain.numberRaw) {
        setStatus('wrong');
        setFeedback(
          cleaned.includes(',')
            ? 'Your digits are right, but the comma is in the wrong spot — count 3 digits from the right!'
            : 'Your digits are right! Add the comma (,) 3 digits from the right.'
        );
        triggerShake();
      } else {
        setStatus('wrong');
        setFeedback('Check each place value carefully — watch out for zeros in the middle!');
        triggerShake();
      }
    }
  }, [
    status,
    currentTrain,
    selectedWordIndices,
    wordBank,
    expectedParts,
    typedNumber,
    launchSuccessDeparture,
    triggerShake,
  ]);

  // Physical keyboard support for Mode B ('to-number')
  useEffect(() => {
    if (stage !== 'play' || currentTrain.mode !== 'to-number') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (status === 'go') return;
      if (/^[0-9]$/.test(e.key) || e.key === ',') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleStartTrain();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, currentTrain.mode, status, handleKeyPress, handleBackspace, handleStartTrain]);

  const handleReplayAll = () => {
    setCompletedIds([]);
    setWbIdx(0);
    jumpToTrain(0);
    setStage('intro');
  };

  // Click open sky to start or skip to next stage
  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play') {
      handleAdvanceImmediate();
    } else if (stage === 'word-builder-intro') {
      setWbIdx(0);
      setStage('word-builder');
    } else if (stage === 'word-builder') {
      if (wbIdx < WORD_BUILDER_CHALLENGES.length - 1) {
        setWbIdx((prev) => prev + 1);
      } else {
        setStage('complete');
      }
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      setWbIdx(WORD_BUILDER_CHALLENGES.length - 1);
      setStage('word-builder');
    } else if (stage === 'word-builder') {
      if (wbIdx > 0) {
        setWbIdx((prev) => prev - 1);
      } else {
        setStage('word-builder-intro');
      }
    } else if (stage === 'word-builder-intro') {
      jumpToTrain(TRAIN_CHALLENGES.length - 1);
      setStage('play');
    } else if (stage === 'play') {
      if (trainIdx > 0) {
        jumpToTrain(trainIdx - 1);
      } else {
        clearDepartTimers();
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  const canStart =
    currentTrain.mode === 'to-words'
      ? selectedWordIndices.length === expectedParts.length
      : typedNumber.length > 0;

  const sezyMood: MascotMood =
    status === 'go'
      ? 'dance'
      : status === 'wrong'
      ? 'sad'
      : canStart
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
      {/* FULL-BLEED OPEN-SKY RAILWAY COUNTRYSIDE BACKGROUND */}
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

        {/* Soft Distant Rolling Hills */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-[58%]"
        >
          <path
            d="M 0 120 Q 260 44 540 112 T 1060 98 T 1440 116 L 1440 420 L 0 420 Z"
            fill="#BBF7D0"
            fillOpacity="0.65"
          />
          <path
            d="M 0 154 Q 340 96 680 148 T 1240 132 L 1440 152 L 1440 420 L 0 420 Z"
            fill="#86EFAC"
            fillOpacity="0.58"
          />
          {stage !== 'play' && stage !== 'word-builder' && (
            <>
              <rect x="0" y="254" width="1440" height="166" fill="#4ADE80" fillOpacity="0.45" />
              <rect x="0" y="250" width="1440" height="6" fill="#64748B" fillOpacity="0.55" />
            </>
          )}
        </svg>
      </div>

      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY NUMBER EXPRESS INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="train-intro"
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
              All aboard the{' '}
              <span className="text-blue-600">Number Express</span>!
            </h1>

            <p className="text-base sm:text-xl text-slate-700 max-w-xl">
              Match the number on the train engine with its word name on the coach, then tap{' '}
              <strong className="text-slate-900">Start Train</strong> to send it down the track!
            </p>
          </motion.div>
        )}

        {/* STAGE 2: FULL-PAGE OPEN-SKY ANIMATED TRAIN GAME */}
        {stage === 'play' && (
          <motion.div
            key="train-play-stage"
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
              {/* TOP FLOATING SKY HUD (NO OUTER BOX) */}
              <div className="relative z-30 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2.5 mb-0.5">
                    <span className="text-sm font-semibold text-blue-700">
                      Number Express · Train {trainIdx + 1} of {TRAIN_CHALLENGES.length}
                    </span>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 cursor-default"
                    >
                      {TRAIN_CHALLENGES.map((t, idx) => {
                        const isDone = completedIds.includes(t.id);
                        const isCurrent = idx === trainIdx;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              jumpToTrain(idx);
                            }}
                            title={`Jump to Train ${t.id}`}
                            className={`w-5 h-5 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-blue-600 text-white'
                                : isDone
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-white/85 hover:bg-white text-slate-600 border border-sky-200'
                            }`}
                          >
                            {t.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                    {currentTrain.mode === 'to-words'
                      ? 'Build the Number Name on the train coach'
                      : 'Enter the Number with its comma on the train engine'}
                  </h1>
                </div>

                {/* Clue & Answer Sky Ribbons (never auto-fill!) */}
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

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearDepartTimers();
                      setStage('word-builder');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border bg-blue-50/90 hover:bg-blue-100 border-blue-200 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Word Builder</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              {/* MIDDLE OPEN-AIR RAILWAY TRACK & ANIMATED TRAIN SCENE (EXACT 992×320 SPACE) */}
              <div className="relative h-[320px] shrink-0 w-full">
                {/* Floating Sky Clue / Answer Ribbon */}
                <AnimatePresence mode="wait">
                  {showClue && (
                    <motion.div
                      key="train-sky-clue"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-0 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs font-semibold whitespace-nowrap cursor-default"
                    >
                      Clue: {currentTrain.clue}
                    </motion.div>
                  )}

                  {showAnswer && (
                    <motion.div
                      key="train-sky-answer"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-0 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-emerald-50/95 border border-emerald-300 text-emerald-950 text-xs font-semibold whitespace-nowrap tabular-nums cursor-default"
                    >
                      Answer:{' '}
                      <span className="font-bold text-emerald-800">
                        {currentTrain.mode === 'to-words'
                          ? currentTrain.wordName
                          : currentTrain.numberFormatted}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Full-Bleed Railway Track, Wooden Sleepers, Ballast & Meadow Extending Edge-to-Edge */}
                <svg
                  viewBox="0 0 992 320"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  {/* Railway Signal Post on Left Side of Track */}
                  <g>
                    <rect x="20" y="96" width="6" height="162" rx="2" fill="#475569" />
                    <rect x="12" y="102" width="22" height="44" rx="6" fill="#1E293B" />
                    <circle
                      cx="23"
                      cy="115"
                      r="6"
                      fill={status === 'wrong' ? '#EF4444' : status === 'go' ? '#334155' : '#F59E0B'}
                    />
                    <circle
                      cx="23"
                      cy="133"
                      r="6"
                      fill={status === 'go' ? '#22C55E' : '#334155'}
                    />
                  </g>

                  {/* Full-Width Grass Meadow & Gravel Embankment Below the Tracks */}
                  <rect x="-1800" y="258" width="4600" height="720" fill="#4ADE80" />
                  <rect x="-1800" y="258" width="4600" height="20" fill="#22C55E" opacity="0.5" />
                  {/* Gravel Track Bed */}
                  <rect x="-1800" y="248" width="4600" height="16" fill="#94A3B8" />
                  <rect x="-1800" y="258" width="4600" height="6" fill="#64748B" opacity="0.55" />

                  {/* Repeating Wooden Railway Sleepers Across Entire Viewport */}
                  {Array.from({ length: 110 }).map((_, idx) => {
                    const x = -1200 + idx * 32;
                    return (
                      <rect
                        key={idx}
                        x={x}
                        y="246"
                        width="16"
                        height="11"
                        rx="2"
                        fill="#78350F"
                        opacity="0.82"
                      />
                    );
                  })}

                  {/* Dual Gleaming Steel Rails Spanning Edge-to-Edge */}
                  <rect x="-1800" y="242" width="4600" height="5" fill="#475569" />
                  <rect x="-1800" y="242" width="4600" height="2" fill="#CBD5E1" />
                </svg>

                {/* ANIMATED EXPRESS TRAIN (ENGINE BONNET ON LEFT + PASSENGER COACH ON RIGHT) */}
                <motion.div
                  key={currentTrain.id}
                  initial={{ x: 1180 }}
                  animate={
                    trainPhase === 'departing'
                      ? { x: -1240 }
                      : shakeTrain
                      ? { x: [0, -8, 8, -5, 5, 0] }
                      : { x: 0 }
                  }
                  transition={
                    trainPhase === 'departing'
                      ? { duration: 0.78, ease: [0.45, 0, 0.9, 0.45] }
                      : shakeTrain
                      ? { duration: 0.34 }
                      : { type: 'spring', stiffness: 115, damping: 19 }
                  }
                  onClick={(e) => {
                    if (status !== 'go') e.stopPropagation();
                  }}
                  className="absolute left-[46px] top-[38px] z-20 flex items-end cursor-default"
                >
                  {/* ========== LEFT HALF: LOCOMOTIVE ENGINE & BONNET (NUMBER) ========== */}
                  <div className="relative w-[306px] flex flex-col items-stretch">
                    {/* Animated Steam Puffs Rising from Chimney when Starting */}
                    <AnimatePresence>
                      {status === 'go' && (
                        <div className="pointer-events-none absolute -top-9 left-8 z-30">
                          {[0, 1, 2].map((puff) => (
                            <motion.div
                              key={puff}
                              initial={{ opacity: 0.9, y: 12, x: 0, scale: 0.5 }}
                              animate={{
                                opacity: 0,
                                y: -32 - puff * 10,
                                x: 18 + puff * 16,
                                scale: 1.3 + puff * 0.25,
                              }}
                              transition={{
                                duration: 0.7,
                                delay: puff * 0.14,
                                ease: 'easeOut',
                              }}
                              className="absolute w-7 h-7 rounded-full bg-white/90 border border-sky-100"
                            />
                          ))}
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Upper Silhouette Row: Chimney (left) + Driver Cab with Sezy (right) */}
                    <div className="relative h-[54px] flex items-end justify-between pl-7 pr-2">
                      {/* Engine Chimney Stack */}
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-3 rounded-t-md bg-slate-800" />
                        <div className="w-7 h-9 bg-slate-700 border-x-2 border-slate-800" />
                      </div>

                      {/* Brass Steam Dome */}
                      <div className="w-10 h-5 rounded-t-full bg-amber-400 border-2 border-b-0 border-amber-600 mb-0" />

                      {/* Driver Cab Window with Conductor Sezy Peeking Out */}
                      <div className="relative w-[112px] h-[54px] rounded-t-2xl bg-blue-700 border-2 border-b-0 border-blue-900 flex items-end justify-center overflow-visible">
                        {/* Cab Roof Overhang */}
                        <div className="absolute -top-2 -left-2 -right-2 h-3 rounded-full bg-slate-800" />
                        {/* Cab Window Frame */}
                        <div className="w-[82px] h-[40px] mb-1 rounded-t-xl bg-sky-100 border-2 border-blue-900/70 flex items-end justify-center overflow-hidden">
                          <div className="translate-y-1.5">
                            <Mascot3D mood={sezyMood} width={54} height={58} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Main Engine Bonnet Body (Holds the NUMBER!) */}
                    <div
                      className={`relative h-[116px] rounded-l-2xl rounded-tr-sm border-2 border-b-4 transition-colors flex items-center justify-center px-4 pl-6 ${
                        status === 'go'
                          ? 'bg-emerald-600 border-emerald-800'
                          : status === 'wrong' && currentTrain.mode === 'to-number'
                          ? 'bg-rose-600 border-rose-800'
                          : 'bg-blue-600 border-blue-800'
                      }`}
                    >
                      {/* Glowing Front Headlight (Facing Left) */}
                      <div
                        className={`absolute -left-2.5 top-4 w-3.5 h-8 rounded-l-full border-2 border-slate-800 ${
                          status === 'go' ? 'bg-amber-200 shadow-md' : 'bg-amber-300'
                        }`}
                      />

                      {/* Front Bumper / Cowcatcher Wedge (Bottom Left) */}
                      <div
                        className="absolute -left-5 bottom-0 w-5 h-7 bg-slate-700 border-2 border-slate-900"
                        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                      />

                      {/* Gold Racing Accent Stripe */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 h-1.5 bg-amber-300/85" />

                      {/* ENGINE BONNET NUMBER PLATE */}
                      <div className="w-full flex flex-col items-center">
                        <span className="text-[11px] font-semibold text-blue-100 mb-1">
                          Engine Number
                        </span>
                        {currentTrain.mode === 'to-words' ? (
                          <div className="w-full py-2 px-3 rounded-xl bg-white border-2 border-blue-900/20 text-center text-3xl font-bold text-slate-900 tabular-nums tracking-tight shadow-xs">
                            {currentTrain.numberFormatted}
                          </div>
                        ) : (
                          <div
                            className={`w-full min-h-[54px] py-2 px-3 rounded-xl border-2 flex items-center justify-center text-3xl font-bold tabular-nums tracking-wider transition-colors shadow-xs ${
                              status === 'go'
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : status === 'wrong'
                                ? 'bg-rose-50 border-rose-300 text-rose-700'
                                : typedNumber
                                ? 'bg-white border-amber-300 text-slate-900'
                                : 'bg-white/90 border-dashed border-blue-300 text-slate-400'
                            }`}
                          >
                            {typedNumber || '_,___'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Engine Undercarriage & 3 Spinning Steel Wheels */}
                    <div className="relative h-[28px] flex items-start justify-around px-6 -mt-2">
                      <div className="absolute top-1.5 inset-x-2 h-2.5 rounded-full bg-slate-800" />
                      <div className="relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                      </div>
                      <div className="relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                      </div>
                      <div className="relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                      </div>
                    </div>
                  </div>

                  {/* ========== COUPLER LINK BETWEEN BONNET & COACH ========== */}
                  <div className="w-[20px] h-[16px] mb-[40px] bg-slate-700 border-y-2 border-slate-900 flex items-center justify-center shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-300 border border-slate-900" />
                  </div>

                  {/* ========== RIGHT HALF: PASSENGER COACH / DIBBA (WORD FORMAT) ========== */}
                  <div className="relative w-[574px] flex flex-col items-stretch">
                    {/* Sleek Curved Coach Roof */}
                    <div className="h-[14px] mx-2 rounded-t-2xl bg-slate-800 border-b-2 border-amber-400" />

                    {/* Main Coach Body (Holds the WORD FORMAT!) */}
                    <div
                      className={`relative h-[142px] rounded-b-xl rounded-t-sm border-2 border-b-4 transition-colors flex flex-col items-center justify-center px-5 pb-2 ${
                        status === 'go'
                          ? 'bg-emerald-50 border-emerald-600'
                          : status === 'wrong' && currentTrain.mode === 'to-words'
                          ? 'bg-rose-50 border-rose-500'
                          : 'bg-amber-50 border-amber-500'
                      }`}
                    >
                      {/* Coach Trim Stripe */}
                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-2 h-2 ${
                          status === 'go' ? 'bg-emerald-500/80' : 'bg-blue-600/85'
                        }`}
                      />

                      <span className="text-[11px] font-semibold text-amber-900/75 mb-1.5">
                        Coach · Number Name
                      </span>

                      {currentTrain.mode === 'to-number' ? (
                        <div
                          className={`w-full py-3.5 px-4 rounded-xl bg-white border-2 border-amber-200 text-center font-bold text-slate-900 leading-snug whitespace-nowrap shadow-xs ${
                            currentTrain.wordName.length > 34
                              ? 'text-lg'
                              : currentTrain.wordName.length > 26
                              ? 'text-xl'
                              : 'text-2xl'
                          }`}
                        >
                          {currentTrain.wordName}
                        </div>
                      ) : (
                        <div className="w-full py-3 px-3 rounded-xl bg-white/90 border-2 border-amber-200 flex flex-wrap items-center justify-center gap-2.5 min-h-[68px]">
                          {expectedParts.map((_, slotPos) => {
                            const bankIdx = selectedWordIndices[slotPos];
                            const word = bankIdx !== undefined ? wordBank[bankIdx] : null;

                            return word ? (
                              <motion.button
                                key={`coach-slot-${slotPos}-${bankIdx}`}
                                type="button"
                                disabled={status === 'go'}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.16 }}
                                onClick={() => handleRemoveWordSlot(slotPos)}
                                title="Tap to remove"
                                className={`px-3.5 py-2 rounded-xl border-2 text-base font-bold transition-colors ${
                                  status === 'go'
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                                    : status === 'wrong'
                                    ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                                    : 'bg-blue-50 hover:bg-rose-50 border-blue-400 hover:border-rose-300 text-blue-950 cursor-pointer'
                                }`}
                              >
                                {word}
                              </motion.button>
                            ) : (
                              <div
                                key={`coach-empty-${slotPos}`}
                                className="min-w-[138px] h-[44px] px-3 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/40 flex items-center justify-center text-xs font-semibold text-amber-800/55"
                              >
                                Word {slotPos + 1}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Coach Undercarriage & 4 Spinning Steel Wheels (2 Bogies) */}
                    <div className="relative h-[28px] flex items-start justify-between px-10 -mt-2">
                      <div className="absolute top-1.5 inset-x-3 h-2.5 rounded-full bg-slate-800" />
                      <div className="flex items-center gap-4 relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                      </div>
                      <div className="flex items-center gap-4 relative z-10">
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                        <TrainWheel spinning={trainPhase === 'departing'} size={42} />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* BOTTOM FLOATING STATION CONTROL DOCK (GROUNDED OVER THE MEADOW) */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-30 shrink-0 rounded-2xl border-2 bg-white/95 border-sky-200/90 px-5 py-3.5 shadow-sm cursor-default"
              >
                {/* Dock Header: Live Feedback + Undo/Clear + Start Train CTA */}
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <AnimatePresence mode="wait">
                      {status === 'wrong' && feedback ? (
                        <motion.div
                          key={`train-wrong-${feedback}`}
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="inline-flex items-center gap-2 text-rose-700 font-semibold text-sm"
                        >
                          <XCircle size={17} className="shrink-0" />
                          <span>{feedback}</span>
                        </motion.div>
                      ) : status === 'go' ? (
                        <motion.div
                          key="train-go"
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="inline-flex items-center gap-2 text-emerald-700 font-bold text-sm"
                        >
                          <CheckCircle2 size={18} className="shrink-0" />
                          <span>{feedback}</span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="train-tip"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3"
                        >
                          <span className="text-sm font-semibold text-slate-800">
                            {currentTrain.mode === 'to-words' ? 'Word Tiles' : 'Engine Keypad'}
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            {currentTrain.mode === 'to-words'
                              ? `Tap ${expectedParts.length} word tiles in order to load the coach, then start the train.`
                              : 'Enter the number with its comma (,) 3 digits from the right, then start the train.'}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Quick Undo / Clear + Primary Start Train Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    {status !== 'go' &&
                      (selectedWordIndices.length > 0 || typedNumber.length > 0) && (
                        <>
                          {currentTrain.mode === 'to-words' && (
                            <button
                              type="button"
                              onClick={handleUndoWord}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                            >
                              <Undo2 size={14} />
                              <span>Undo</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleClearInput}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                          >
                            <RotateCcw size={14} />
                            <span>Clear</span>
                          </button>
                        </>
                      )}

                    <button
                      type="button"
                      disabled={!canStart || status === 'go'}
                      onClick={handleStartTrain}
                      className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl font-semibold text-sm transition-colors ${
                        status === 'go'
                          ? 'bg-emerald-600 text-white cursor-default'
                          : 'bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white cursor-pointer disabled:cursor-not-allowed'
                      }`}
                    >
                      <Play size={14} />
                      <span>{status === 'go' ? 'Departing...' : 'Start Train'}</span>
                    </button>
                  </div>
                </div>

                {/* Tactile Word Tiles (Mode A) OR Digit & Comma Keypad (Mode B) */}
                <div className="min-h-[60px] flex items-center justify-center">
                  {currentTrain.mode === 'to-words' ? (
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {wordBank.map((word, idx) => {
                        const isUsed = selectedWordIndices.includes(idx);
                        const isDisabled =
                          isUsed ||
                          status === 'go' ||
                          selectedWordIndices.length >= expectedParts.length;

                        return (
                          <button
                            key={`${currentTrain.id}-bank-${idx}`}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handlePickWordTile(idx)}
                            className={`px-4 py-2.5 rounded-xl border-2 border-b-4 text-base font-bold transition-colors ${
                              isUsed
                                ? 'bg-slate-100 border-slate-200 border-b-slate-200 text-slate-300 cursor-default'
                                : isDisabled
                                ? 'bg-white border-slate-200 border-b-slate-300 text-slate-400 cursor-default'
                                : 'bg-slate-50 hover:bg-blue-50 border-slate-300 border-b-slate-400 hover:border-blue-400 hover:border-b-blue-500 text-slate-900 cursor-pointer'
                            }`}
                          >
                            {word}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      {KEYPAD_KEYS.map((key) => {
                        const isComma = key === ',';
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={status === 'go'}
                            onClick={() => handleKeyPress(key)}
                            className={`w-[62px] h-[54px] rounded-xl border-2 border-b-4 text-2xl font-bold tabular-nums flex items-center justify-center transition-colors ${
                              status === 'go'
                                ? 'bg-slate-100 border-slate-200 border-b-slate-200 text-slate-400 cursor-default'
                                : isComma
                                ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 border-b-amber-400 hover:border-amber-400 text-amber-900 cursor-pointer'
                                : 'bg-slate-50 hover:bg-blue-50 border-slate-300 border-b-slate-400 hover:border-blue-400 hover:border-b-blue-500 text-slate-900 cursor-pointer'
                            }`}
                            aria-label={isComma ? 'Comma' : `Digit ${key}`}
                          >
                            {key}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        disabled={status === 'go' || typedNumber.length === 0}
                        onClick={handleBackspace}
                        aria-label="Backspace"
                        className="w-[70px] h-[54px] rounded-xl border-2 border-b-4 bg-white hover:bg-rose-50 disabled:bg-slate-100 border-slate-300 border-b-slate-400 hover:border-rose-300 hover:border-b-rose-400 disabled:border-slate-200 text-slate-700 hover:text-rose-700 disabled:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
                      >
                        <Delete size={20} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 2B: WORD BUILDER INTRO */}
        {stage === 'word-builder-intro' && (
          <motion.div
            key="wb-intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-6"
          >
            <div className="mb-4">
              <Mascot3D mood="happy" width={152} height={162} />
            </div>

            <p className="text-sm sm:text-base font-semibold text-blue-700 mb-2">
              All <span className="whitespace-nowrap">14 Express Trains</span> Departed · Part 2
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Build Number Names in the{' '}
              <span className="text-blue-600">Word Tray</span>!
            </h1>

            <p className="text-base sm:text-xl text-slate-700 max-w-xl mb-6">
              Drag words like <strong className="text-slate-900">One, Twenty, Hundred, Thousand</strong> from the tray to write each number in words, then tap <strong className="text-slate-900">Check</strong>!
            </p>

            <button
              type="button"
              onClick={() => setStage('word-builder')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-xs"
            >
              <Play size={16} />
              <span>Start Word Builder</span>
            </button>
          </motion.div>
        )}

        {/* STAGE 2C: DRAG-AND-DROP WORD BUILDER GAME */}
        {stage === 'word-builder' && (
          <Page7WordBuilder
            idx={wbIdx}
            onSelectChallenge={setWbIdx}
            boardWidth={BOARD_WIDTH}
            boardHeight={BOARD_HEIGHT}
            boardScale={boardScale}
            revealAnswers={revealAnswers}
            onCompleteAll={() => setStage('complete')}
            onBackToTrains={() => {
              jumpToTrain(0);
              setStage('play');
            }}
          />
        )}

        {/* STAGE 3: CLEAN MINIMAL VICTORY SCREEN */}
        {stage === 'complete' && (
          <motion.div
            key="train-complete"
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
              All <span className="text-blue-600 tabular-nums whitespace-nowrap">14</span> Trains &amp; Word Builder Done!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md">
              You mastered reading and writing numbers with commas and words from{' '}
              <strong className="text-slate-900 tabular-nums whitespace-nowrap">345</strong> to{' '}
              <strong className="text-slate-900 tabular-nums whitespace-nowrap">90,009</strong>.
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
                <span>Next: Increasing Order</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
