import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page21Stage = 'discover' | 'extend' | 'steps-quiz' | 'complete';

const MIRA_ROWS = [
  { digits: '3, 7', dHigh: 7, dLow: 3, diff: 4, big: 73, small: 37, numDiff: 36 },
  { digits: '1, 9', dHigh: 9, dLow: 1, diff: 8, big: 91, small: 19, numDiff: 72 },
  { digits: '2, 8', dHigh: 8, dLow: 2, diff: 6, big: 82, small: 28, numDiff: 54 },
  { digits: '4, 5', dHigh: 5, dLow: 4, diff: 1, big: 54, small: 45, numDiff: 9 },
] as const;

const EXTEND_TARGETS = [
  { targetDiff: 2, examplePair: [3, 5] as [number, number] },
  { targetDiff: 3, examplePair: [2, 5] as [number, number] },
  { targetDiff: 5, examplePair: [2, 7] as [number, number] },
  { targetDiff: 7, examplePair: [1, 8] as [number, number] },
] as const;

interface StepsQuizItem {
  id: string;
  prompt: string;
  options: string[];
  correct: string;
  chainLabels: string[];
  note: string;
}

const STEPS_QUIZ: StepsQuizItem[] = [
  {
    id: 'third-step',
    prompt: 'Which pair of digits gives 9 in the 3rd subtraction?',
    options: ['4 and 5', '2 and 8', '2 and 5', '3 and 5'],
    correct: '2 and 5',
    chainLabels: ['52 − 25 = 27', '72 − 27 = 45', '54 − 45 = 9'],
    note: 'Pairs with difference 3 (like 14, 25, 36, 47, 58, 69) or difference 8 (19) reach 9 in 3 steps!',
  },
  {
    id: 'max-steps',
    prompt: 'Which pair takes the maximum possible steps (5 subtractions) to reach 9?',
    options: ['5 and 6', '2 and 7', '1 and 9', '3 and 5'],
    correct: '3 and 5',
    chainLabels: [
      '53 − 35 = 18',
      '81 − 18 = 63',
      '63 − 36 = 27',
      '72 − 27 = 45',
      '54 − 45 = 9',
    ],
    note: 'Any pair with difference 2 (13, 24, 35, 46, 57, 68, 79) or (0, 9) takes the maximum 5 steps!',
  },
];

export const Page21: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page21Stage>('discover');

  // Stage 1: Discover 9 × diff rule
  const [ruleSolved, setRuleSolved] = useState<boolean>(false);
  const [ruleWrong, setRuleWrong] = useState<string | null>(null);

  // Stage 2: Extend table for diffs 2, 3, 5, 7
  const [extIdx, setExtIdx] = useState<number>(0);
  const [extPicked, setExtPicked] = useState<number[]>([]);
  const [extSolved, setExtSolved] = useState<boolean>(false);
  const [extError, setExtError] = useState<string | null>(null);
  const [showExtHelp, setShowExtHelp] = useState<boolean>(false);
  const [extendedRows, setExtendedRows] = useState<
    Array<{ dLow: number; dHigh: number; diff: number; big: number; small: number; numDiff: number }>
  >([]);

  // Stage 3: 3rd step & max step quiz
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizSolved, setQuizSolved] = useState<boolean>(false);
  const [quizWrong, setQuizWrong] = useState<string | null>(null);

  const wrongTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMascotVisible(stage !== 'complete');
    stopTimer();
    if (stage !== 'complete') setMascot('curious');
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  const currentExtend = EXTEND_TARGETS[extIdx];
  const currentQuiz = STEPS_QUIZ[quizIdx];

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'discover') {
      setRuleSolved(true);
      setRuleWrong(null);
      setMascot('dance');
    } else if (stage === 'extend' && !extSolved) {
      const [a, b] = currentExtend.examplePair;
      const dLow = Math.min(a, b);
      const dHigh = Math.max(a, b);
      const big = dHigh * 10 + dLow;
      const small = dLow * 10 + dHigh;
      setExtPicked([dLow, dHigh]);
      setExtSolved(true);
      setExtError(null);
      setExtendedRows((prev) => [
        ...prev,
        { dLow, dHigh, diff: dHigh - dLow, big, small, numDiff: big - small },
      ]);
      setMascot('dance');
    } else if (stage === 'steps-quiz') {
      setQuizSolved(true);
      setQuizWrong(null);
      setMascot('dance');
    }
  }, [revealAnswers, stage, extSolved, currentExtend, setMascot]);

  const handleRulePick = (opt: string) => {
    if (ruleSolved) return;
    if (opt === '9 × diff') {
      setRuleSolved(true);
      setRuleWrong(null);
      setMascot('dance');
    } else {
      setRuleWrong(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setRuleWrong(null), 1300);
    }
  };

  const handleExtDigitClick = (d: number) => {
    if (extSolved) return;
    setExtError(null);

    if (extPicked.includes(d)) {
      setExtPicked((prev) => prev.filter((x) => x !== d));
      return;
    }

    if (extPicked.length === 0) {
      setExtPicked([d]);
      return;
    }

    const first = extPicked[0];
    const diff = Math.abs(d - first);
    if (diff === currentExtend.targetDiff) {
      const dLow = Math.min(first, d);
      const dHigh = Math.max(first, d);
      const big = dHigh * 10 + dLow;
      const small = dLow * 10 + dHigh;
      setExtPicked([dLow, dHigh]);
      setExtSolved(true);
      setShowExtHelp(false);
      setExtendedRows((prev) => [
        ...prev,
        { dLow, dHigh, diff, big, small, numDiff: big - small },
      ]);
      setMascot('dance');
    } else {
      setExtPicked([first, d]);
      setExtError(
        `${Math.max(first, d)} − ${Math.min(first, d)} = ${diff}, not ${
          currentExtend.targetDiff
        }! Try another 2nd digit.`
      );
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setExtPicked([first]);
      }, 900);
    }
  };

  const handleNextExtend = () => {
    if (extIdx < EXTEND_TARGETS.length - 1) {
      setExtIdx((i) => i + 1);
      setExtPicked([]);
      setExtSolved(false);
      setExtError(null);
      setShowExtHelp(false);
      setMascot('curious');
    } else {
      setStage('steps-quiz');
    }
  };

  const handleQuizPick = (opt: string) => {
    if (quizSolved) return;
    if (opt === currentQuiz.correct) {
      setQuizSolved(true);
      setQuizWrong(null);
      setMascot('dance');
      if (quizIdx === STEPS_QUIZ.length - 1) {
        markCompleted('page-21');
      }
    } else {
      setQuizWrong(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setQuizWrong(null), 1300);
    }
  };

  const handleResetAll = () => {
    setRuleSolved(false);
    setRuleWrong(null);
    setExtIdx(0);
    setExtPicked([]);
    setExtSolved(false);
    setExtError(null);
    setShowExtHelp(false);
    setExtendedRows([]);
    setQuizIdx(0);
    setQuizSolved(false);
    setQuizWrong(null);
    setStage('discover');
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'discover' && ruleSolved) {
        setStage('extend');
      } else if (stage === 'extend' && extSolved) {
        handleNextExtend();
      } else if (stage === 'steps-quiz' && quizSolved) {
        if (quizIdx < STEPS_QUIZ.length - 1) {
          setQuizIdx((i) => i + 1);
          setQuizSolved(false);
          setQuizWrong(null);
          setMascot('curious');
        } else {
          markCompleted('page-21');
          setStage('complete');
        }
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('steps-quiz');
      } else if (stage === 'steps-quiz') {
        if (quizIdx > 0) {
          setQuizIdx((i) => i - 1);
          setQuizSolved(false);
          setQuizWrong(null);
          setMascot('curious');
        } else {
          setStage('extend');
        }
      } else if (stage === 'extend') {
        if (extIdx > 0) {
          setExtIdx((i) => i - 1);
          setExtPicked([]);
          setExtSolved(false);
          setExtError(null);
          setShowExtHelp(false);
          setMascot('curious');
        } else {
          setStage('discover');
        }
      } else if (stage === 'discover') {
        prevTopic();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-5 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: DISCOVER MIRA'S 9 × DIFFERENCE RELATIONSHIP */}
        {stage === 'discover' && (
          <motion.div
            key="p21-discover"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700 mb-3">
              Part 1 of 3 · Spot Mira&apos;s Secret Pattern
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-4 text-balance">
              Compare the <span className="text-blue-600">Digit Difference</span> with the{' '}
              <span className="text-emerald-600">Number Difference</span>!
            </h1>

            {/* Mira's Clean Highlighted Table */}
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs mb-5">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className="bg-amber-100 text-amber-950 text-xs sm:text-sm font-bold">
                    <th className="py-2.5 px-3 border-r border-amber-200">Digits</th>
                    <th className="py-2.5 px-3 border-r border-amber-200">
                      Difference in Digits
                    </th>
                    <th className="py-2.5 px-3">Difference in Numbers</th>
                  </tr>
                </thead>
                <tbody>
                  {MIRA_ROWS.map((row) => (
                    <tr key={row.digits} className="border-t border-slate-200 even:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-bold text-slate-800 border-r border-slate-200 tabular-nums">
                        {row.digits}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-blue-700 border-r border-slate-200 tabular-nums">
                        {row.dHigh} − {row.dLow} ={' '}
                        <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 font-extrabold">
                          {row.diff}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800 tabular-nums">
                        {row.big} − {row.small} ={' '}
                        <strong className="text-emerald-700 font-extrabold">{row.numDiff}</strong>
                        {ruleSolved && (
                          <span className="ml-2 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            9 × {row.diff}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Relationship Question */}
            <p className="text-sm sm:text-base font-semibold text-slate-700 mb-3">
              How do we get <strong className="text-emerald-700">36, 72, 54, 9</strong> from{' '}
              <strong className="text-blue-700">4, 8, 6, 1</strong>?
            </p>

            <div className="w-full max-w-xl grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              {['5 × diff', '9 × diff', '10 × diff', '2 × diff'].map((opt) => {
                const isCorrect = opt === '9 × diff';
                const isWrong = ruleWrong === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={ruleSolved}
                    onClick={() => handleRulePick(opt)}
                    animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                    className={`py-3 rounded-xl border-2 text-base font-bold transition-colors ${
                      ruleSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : ruleSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[54px] flex items-center justify-center">
              {ruleWrong && !ruleSolved && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                  <XCircle size={16} />
                  <span>Check 4 → 36 and 8 → 72! Which number times 4 equals 36?</span>
                </div>
              )}

              {ruleSolved && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                    <span>Yes! Number Difference = 9 × Digit Difference!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStage('extend')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    <span>Next: Extend Table</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* STAGE 2: EXTEND TABLE FOR DIFFERENCES 2, 3, 5, 7 */}
        {stage === 'extend' && (
          <motion.div
            key={`p21-extend-${currentExtend.targetDiff}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="w-full flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage('discover')}
                  className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 border border-indigo-200 text-indigo-700">
                  Part 2 of 3 · Extend the Table ({extIdx + 1} / {EXTEND_TARGETS.length})
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowExtHelp((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  showExtHelp
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <HelpCircle size={13} className="text-amber-500" />
                <span>Help</span>
              </button>
            </div>

            {showExtHelp && (
              <div className="w-full mb-3 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium">
                Hint: Pick any 2 digits that are{' '}
                <strong>{currentExtend.targetDiff} apart</strong> — for example{' '}
                <strong>
                  {currentExtend.examplePair[0]} and {currentExtend.examplePair[1]}
                </strong>
                !
              </div>
            )}

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
              Choose any 2 digits whose difference is{' '}
              <span className="text-blue-600 tabular-nums">{currentExtend.targetDiff}</span>
            </h1>
            <p className="text-sm text-slate-500 mb-5 tabular-nums">
              Then the number difference will automatically be{' '}
              <span className="whitespace-nowrap">9 × {currentExtend.targetDiff} = {9 * currentExtend.targetDiff}</span>!
            </p>

            {/* 1..9 Digit Picker */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const picked = extPicked.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={extSolved}
                    onClick={() => handleExtDigitClick(d)}
                    className={`w-11 h-11 rounded-xl border-2 text-lg font-extrabold tabular-nums transition-all cursor-pointer disabled:cursor-default ${
                      picked
                        ? extSolved
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : 'bg-blue-600 border-blue-700 text-white scale-105'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-800'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>

            {/* Extended Rows Built So Far */}
            {extendedRows.length > 0 && (
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs mb-4">
                <table className="w-full border-collapse text-center text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-amber-100 text-amber-950 font-bold">
                      <th className="py-2 px-3 border-r border-amber-200">Your Digits</th>
                      <th className="py-2 px-3 border-r border-amber-200">Digit Difference</th>
                      <th className="py-2 px-3">Number Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extendedRows.map((r, i) => (
                      <tr key={i} className="border-t border-slate-200">
                        <td className="py-2 px-3 font-bold text-slate-800 border-r border-slate-200 tabular-nums">
                          {r.dLow}, {r.dHigh}
                        </td>
                        <td className="py-2 px-3 font-semibold text-blue-700 border-r border-slate-200 tabular-nums">
                          {r.dHigh} − {r.dLow} = <strong>{r.diff}</strong>
                        </td>
                        <td className="py-2 px-3 font-bold text-emerald-700 tabular-nums">
                          {r.big} − {r.small} = {r.numDiff} (9 × {r.diff})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="min-h-[54px] flex items-center justify-center">
              {extError && !extSolved && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                  <XCircle size={16} />
                  <span>{extError}</span>
                </div>
              )}

              {extSolved && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold tabular-nums">
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    <span>
                      9 × {currentExtend.targetDiff} = {9 * currentExtend.targetDiff}!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextExtend}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    <span>
                      {extIdx < EXTEND_TARGETS.length - 1
                        ? `Next: Difference ${EXTEND_TARGETS[extIdx + 1].targetDiff}`
                        : 'Next: Step Challenges'}
                    </span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* STAGE 3: 3RD SUBTRACTION & MAX SUBTRACTION CHALLENGES */}
        {stage === 'steps-quiz' && (
          <motion.div
            key={`p21-quiz-${currentQuiz.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="flex items-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => {
                  if (quizIdx > 0) {
                    setQuizIdx(0);
                    setQuizSolved(false);
                    setQuizWrong(null);
                  } else {
                    setStage('extend');
                  }
                }}
                className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                Part 3 of 3 · Question {quizIdx + 1} of {STEPS_QUIZ.length}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-6 text-balance">
              {currentQuiz.prompt}
            </h1>

            <div className="w-full max-w-xl grid grid-cols-2 gap-3 mb-5">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt === currentQuiz.correct;
                const isWrong = quizWrong === opt;

                return (
                  <motion.button
                    key={opt}
                    type="button"
                    disabled={quizSolved}
                    onClick={() => handleQuizPick(opt)}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    className={`px-5 py-4 rounded-2xl border-2 text-xl sm:text-2xl font-bold tabular-nums transition-colors ${
                      quizSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : quizSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[84px] flex flex-col items-center justify-center gap-3">
              {quizWrong && !quizSolved && (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                  <XCircle size={17} />
                  <span>Try again! Count how many subtraction steps that pair takes.</span>
                </div>
              )}

              {quizSolved && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full flex flex-col items-center gap-3"
                >
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-emerald-800 tabular-nums">
                    {currentQuiz.chainLabels.map((lbl, idx) => (
                      <span
                        key={lbl}
                        className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200"
                      >
                        {idx + 1}. {lbl}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold">
                      <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                      <span>{currentQuiz.note}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (quizIdx < STEPS_QUIZ.length - 1) {
                          setQuizIdx((i) => i + 1);
                          setQuizSolved(false);
                          setQuizWrong(null);
                          setMascot('curious');
                        } else {
                          markCompleted('page-21');
                          setStage('complete');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      <span>{quizIdx < STEPS_QUIZ.length - 1 ? 'Next Question' : 'Finish'}</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}

        {/* SUMMARY */}
        {stage === 'complete' && (
          <motion.div
            key="p21-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-2">
              You Mastered the <span className="text-emerald-600">Magic 9 Pattern</span>!
            </h1>

            <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 text-left space-y-3 text-sm text-slate-700 mb-6">
              <div className="flex items-start gap-2.5">
                <Sparkles size={17} className="text-amber-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Golden Rule:</strong> Number Difference ={' '}
                  <strong className="text-blue-700">9 × Digit Difference</strong>.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Lightbulb size={17} className="text-indigo-500 shrink-0 mt-0.5" />
                <span>
                  <strong>3rd Subtraction:</strong> Pairs with digit difference{' '}
                  <strong>3</strong> (14, 25, 36, 47, 58, 69) or <strong>8</strong> (19) reach 9 in
                  3 steps.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Maximum Steps (5):</strong> Pairs with digit difference{' '}
                  <strong>2</strong> (13, 24, 35, 46, 57, 68, 79) or (0, 9) take 5 subtractions!
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm cursor-pointer"
            >
              <RotateCcw size={15} />
              <span>Explore Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
