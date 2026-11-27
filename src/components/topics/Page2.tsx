import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, RotateCcw, ArrowRight } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';

interface BallOption {
  value: number;
  bgClass: string;
  hoverClass: string;
  ringClass: string;
}

interface NumberRound {
  id: number;
  sequence: number[];
  answer: number;
  balls: BallOption[];
}

const ROUNDS: NumberRound[] = [
  {
    id: 1,
    sequence: [1, 2, 3],
    answer: 4,
    balls: [
      { value: 6, bgClass: 'bg-rose-500', hoverClass: 'hover:bg-rose-600', ringClass: 'ring-rose-200' },
      { value: 7, bgClass: 'bg-amber-500', hoverClass: 'hover:bg-amber-600', ringClass: 'ring-amber-200' },
      { value: 4, bgClass: 'bg-emerald-500', hoverClass: 'hover:bg-emerald-600', ringClass: 'ring-emerald-200' },
      { value: 2, bgClass: 'bg-blue-500', hoverClass: 'hover:bg-blue-600', ringClass: 'ring-blue-200' },
    ],
  },
  {
    id: 2,
    sequence: [10, 20, 30],
    answer: 40,
    balls: [
      { value: 60, bgClass: 'bg-rose-500', hoverClass: 'hover:bg-rose-600', ringClass: 'ring-rose-200' },
      { value: 40, bgClass: 'bg-blue-500', hoverClass: 'hover:bg-blue-600', ringClass: 'ring-blue-200' },
      { value: 70, bgClass: 'bg-amber-500', hoverClass: 'hover:bg-amber-600', ringClass: 'ring-amber-200' },
      { value: 20, bgClass: 'bg-emerald-500', hoverClass: 'hover:bg-emerald-600', ringClass: 'ring-emerald-200' },
    ],
  },
];

export const Page2: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [wrongAttempts, setWrongAttempts] = useState<number[]>([]);
  const [shakeBall, setShakeBall] = useState<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const currentRound = ROUNDS[roundIndex];
  const isLastRound = roundIndex === ROUNDS.length - 1;

  useEffect(() => {
    setMascotVisible(true);
    stopTimer();
    setMascot('curious');
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      stopTimer();
    };
  }, [setMascot, setMascotVisible, stopTimer]);

  const isSolved = status === 'correct' || revealAnswers;

  const handleBallClick = (value: number) => {
    if (isSolved) return;

    setSelectedValue(value);

    if (value === currentRound.answer) {
      setStatus('correct');
      if (isLastRound) {
        markCompleted('page-2');
      }
      setMascot('dance');
    } else {
      setStatus('wrong');
      if (!wrongAttempts.includes(value)) {
        setWrongAttempts((prev) => [...prev, value]);
      }
      setShakeBall(value);
      setMascot('sad');
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => {
        setShakeBall(null);
      }, 420);
    }
  };

  const handleNextRound = () => {
    if (!isLastRound) {
      setRoundIndex((prev) => prev + 1);
      setSelectedValue(null);
      setStatus('idle');
      setWrongAttempts([]);
      setShakeBall(null);
      setMascot('curious');
    }
  };

  const handleReset = () => {
    setRoundIndex(0);
    setSelectedValue(null);
    setStatus('idle');
    setWrongAttempts([]);
    setShakeBall(null);
    setMascot('curious');
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (isSolved) {
        if (!isLastRound) {
          handleNextRound();
        } else {
          nextTopic();
        }
      }
    },
    () => {
      if (roundIndex > 0) {
        setRoundIndex((prev) => prev - 1);
        setSelectedValue(null);
        setStatus('idle');
        setWrongAttempts([]);
        setShakeBall(null);
        setMascot('curious');
      } else {
        prevTopic();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="absolute inset-0 overflow-y-auto overflow-x-hidden bg-transparent flex flex-col select-none px-6 py-8 sm:p-10 md:p-12 pb-28 md:pb-16"
    >
      <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentRound.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="w-full flex flex-col items-center"
          >
            <p className="text-sm sm:text-base font-medium text-indigo-600 mb-2">
              Find the missing number · {roundIndex + 1} of {ROUNDS.length}
            </p>

            <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-10 sm:mb-12 text-balance">
              Which number comes <span className="text-blue-600">next</span>?
            </h1>

            {/* Number Sequence Row */}
            <div
              className="flex items-center justify-center gap-2.5 sm:gap-5 mb-12 sm:mb-14"
              aria-label={`Number sequence ${currentRound.sequence.join(', ')}, blank`}
            >
              {currentRound.sequence.map((num, idx) => (
                <React.Fragment key={num}>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-gray-200 shadow-xs flex items-center justify-center text-2xl sm:text-4xl font-bold text-gray-900 tabular-nums">
                    {num}
                  </div>
                  <span
                    aria-hidden="true"
                    className="text-2xl sm:text-3xl font-semibold text-gray-400 self-end pb-1"
                  >
                    ,
                  </span>
                  {idx === currentRound.sequence.length - 1 && (
                    <div
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-2xl sm:text-4xl font-bold tabular-nums transition-colors duration-200 ${
                        isSolved
                          ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-700'
                          : 'bg-white/80 border-2 border-dashed border-blue-400 text-blue-400'
                      }`}
                    >
                      <AnimatePresence mode="wait">
                        {isSolved ? (
                          <motion.span
                            key="answer"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                          >
                            {currentRound.answer}
                          </motion.span>
                        ) : (
                          <motion.span
                            key="blank"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-2xl sm:text-3xl font-semibold"
                          >
                            ?
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Colored Number Balls */}
            <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 mb-8">
              {currentRound.balls.map((ball) => {
                const isCorrectBall = ball.value === currentRound.answer;
                const isSelected = selectedValue === ball.value;
                const wasWrong = wrongAttempts.includes(ball.value);
                const isShaking = shakeBall === ball.value;

                return (
                  <motion.button
                    key={ball.value}
                    type="button"
                    onClick={() => handleBallClick(ball.value)}
                    disabled={isSolved}
                    animate={
                      isShaking
                        ? { x: [0, -7, 7, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    aria-label={`Choose number ${ball.value}`}
                    className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-2xl sm:text-3xl font-bold text-white tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 ${ball.ringClass} ${
                      isSolved
                        ? isCorrectBall
                          ? `${ball.bgClass} ring-4 ring-emerald-200 shadow-md`
                          : `${ball.bgClass} opacity-35 cursor-default`
                        : wasWrong
                        ? `${ball.bgClass} opacity-55 ${ball.hoverClass} cursor-pointer`
                        : `${ball.bgClass} ${ball.hoverClass} shadow-md cursor-pointer`
                    } ${isSelected && status === 'wrong' ? 'ring-4 ring-rose-200' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2.5 left-4 w-5 h-2.5 rounded-full bg-white/25"
                    />
                    <span>{ball.value}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Feedback & Round Controls */}
            <div className="min-h-[72px] flex flex-col items-center justify-center gap-3">
              <AnimatePresence mode="wait">
                {status === 'wrong' && !revealAnswers && (
                  <motion.div
                    key={`wrong-${selectedValue}-${wrongAttempts.length}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    role="alert"
                    className="inline-flex items-center gap-2 text-base sm:text-lg font-semibold text-rose-600"
                  >
                    <XCircle size={20} className="shrink-0" />
                    <span>Wrong answer, try again!</span>
                  </motion.div>
                )}

                {isSolved && (
                  <motion.div
                    key="correct"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    role="status"
                    className="flex flex-col items-center gap-3"
                  >
                    <div className="inline-flex items-center gap-2 text-lg sm:text-xl font-semibold text-emerald-600">
                      <CheckCircle2 size={22} className="shrink-0" />
                      <span>Great! You are right!</span>
                    </div>

                    {!isLastRound ? (
                      <button
                        type="button"
                        onClick={handleNextRound}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
                      >
                        <span>Next</span>
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <div className="flex items-center gap-3">
                        {!revealAnswers && (
                          <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-300 transition-colors cursor-pointer"
                          >
                            <RotateCcw size={15} />
                            <span>Play Again</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={nextTopic}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
                        >
                          <span>Next</span>
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
