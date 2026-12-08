import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';

type Stage = 'question' | 'reason' | 'chart' | 'numberline';
type PlaceKey = 'TTh' | 'Th' | 'H' | 'T' | 'O';

interface PlaceColumn {
  key: PlaceKey;
  fullName: string;
  multiplier: number;
  val9990: number;
  val49014: number;
  summary: string;
}

const PLACE_COLUMNS: PlaceColumn[] = [
  {
    key: 'TTh',
    fullName: 'Ten Thousands',
    multiplier: 10000,
    val9990: 0,
    val49014: 4,
    summary:
      'In Ten Thousands (TTh), 49,014 has 4 (= 40,000) while 9,990 has 0 (= 0). Since 40,000 > 0, 49,014 is much greater!',
  },
  {
    key: 'Th',
    fullName: 'Thousands',
    multiplier: 1000,
    val9990: 9,
    val49014: 9,
    summary:
      'The 9 in 9,990 sits in the Thousands place (= 9,000) — which is still far smaller than 40,000.',
  },
  {
    key: 'H',
    fullName: 'Hundreds',
    multiplier: 100,
    val9990: 9,
    val49014: 0,
    summary: '900 vs 0 — smaller places only matter if all higher places on the left are equal.',
  },
  {
    key: 'T',
    fullName: 'Tens',
    multiplier: 10,
    val9990: 9,
    val49014: 1,
    summary: '90 vs 10 — Tens are much smaller than Ten Thousands.',
  },
  {
    key: 'O',
    fullName: 'Ones',
    multiplier: 1,
    val9990: 0,
    val49014: 4,
    summary: '0 vs 4 — we always start comparing from the leftmost (highest) place value.',
  },
];

interface NumberLineSpec {
  id: number;
  title: string;
  values: number[];
  givenIndices: number[];
  compareA: { value: number; note: string };
  compareB: { value: number; note: string };
  takeaway: (fmtFn: (n: number) => string) => React.ReactNode;
}

const NUMBER_LINES: NumberLineSpec[] = [
  {
    id: 1,
    title: 'Line 1 · Compare 9,990 & 49,014',
    values: [5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000],
    givenIndices: [0, 1, 9], // 5,000 | 10,000 | ? ... ? | 50,000
    compareA: { value: 9990, note: 'just before 10,000' },
    compareB: { value: 49014, note: 'near 50,000' },
    takeaway: (fmtFn) => (
      <>
        Look at the line: <span className="text-rose-700 whitespace-nowrap">{fmtFn(9990)}</span> sits just
        before <span className="whitespace-nowrap">10,000</span>, while{' '}
        <span className="text-blue-700 whitespace-nowrap">{fmtFn(49014)}</span> sits way on the right near{' '}
        <span className="whitespace-nowrap">50,000</span>!
      </>
    ),
  },
  {
    id: 2,
    title: 'Line 2 · Missing Middle Numbers (+5,000)',
    values: [15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000],
    givenIndices: [0, 2, 5, 8, 9], // 15k | ? | 25k | ? | ? | 40k | ? | ? | 55k | 60k
    compareA: { value: 19800, note: 'just before 20,000' },
    compareB: { value: 54900, note: 'just before 55,000' },
    takeaway: (fmtFn) => (
      <>
        Every step adds <span className="whitespace-nowrap">5,000</span>!{' '}
        <span className="text-rose-700 whitespace-nowrap">{fmtFn(19800)}</span> sits just before{' '}
        <span className="whitespace-nowrap">20,000</span>, while{' '}
        <span className="text-blue-700 whitespace-nowrap">{fmtFn(54900)}</span> sits near{' '}
        <span className="whitespace-nowrap">55,000</span>!
      </>
    ),
  },
  {
    id: 3,
    title: 'Line 3 · Fill the Last Numbers (+1,000)',
    values: [21000, 22000, 23000, 24000, 25000, 26000, 27000, 28000, 29000, 30000],
    givenIndices: [0, 1, 2], // 21k | 22k | 23k | ? | ? | ? | ? | ? | ? | ?
    compareA: { value: 23500, note: 'halfway between 23,000 and 24,000' },
    compareB: { value: 29400, note: 'between 29,000 and 30,000' },
    takeaway: (fmtFn) => (
      <>
        Counting forward by <span className="whitespace-nowrap">1,000</span>:{' '}
        <span className="text-rose-700 whitespace-nowrap">{fmtFn(23500)}</span> is right between{' '}
        <span className="whitespace-nowrap">23,000</span> and{' '}
        <span className="whitespace-nowrap">24,000</span>, while{' '}
        <span className="text-blue-700 whitespace-nowrap">{fmtFn(29400)}</span> is near{' '}
        <span className="whitespace-nowrap">30,000</span>!
      </>
    ),
  },
  {
    id: 4,
    title: 'Line 4 · Start, Middle & End Blanks (+2,000)',
    values: [42000, 44000, 46000, 48000, 50000, 52000, 54000, 56000, 58000, 60000],
    givenIndices: [1, 4, 7], // ? | 44k | ? | ? | 50k | ? | ? | 56k | ? | ?
    compareA: { value: 43100, note: 'between 42,000 and 44,000' },
    compareB: { value: 58750, note: 'between 58,000 and 60,000' },
    takeaway: (fmtFn) => (
      <>
        Adding <span className="whitespace-nowrap">2,000</span> each step:{' '}
        <span className="text-rose-700 whitespace-nowrap">{fmtFn(43100)}</span> lies between{' '}
        <span className="whitespace-nowrap">42,000</span> and{' '}
        <span className="whitespace-nowrap">44,000</span>, while{' '}
        <span className="text-blue-700 whitespace-nowrap">{fmtFn(58750)}</span> lies near{' '}
        <span className="whitespace-nowrap">60,000</span>!
      </>
    ),
  },
];

const valueToPercent = (val: number, minVal: number, maxVal: number) =>
  Math.max(0, Math.min(100, ((val - minVal) / (maxVal - minVal)) * 100));

const fmt = (n: number) => n.toLocaleString('en-IN');

export const Page9: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Stage>('question');
  const [choice, setChoice] = useState<'right' | 'wrong' | null>(null);
  const [activePlace, setActivePlace] = useState<PlaceKey>('TTh');
  const [nlIdx, setNlIdx] = useState<number>(0);
  const [revealedBoxes, setRevealedBoxes] = useState<Record<number, boolean>>({});

  const currentLine = NUMBER_LINES[nlIdx];
  const givenSet = new Set(currentLine.givenIndices);
  const blankIndices = currentLine.values
    .map((_, idx) => idx)
    .filter((idx) => !givenSet.has(idx));
  const minLineVal = currentLine.values[0];
  const maxLineVal = currentLine.values[currentLine.values.length - 1];

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (revealAnswers && stage === 'numberline') {
      const all: Record<number, boolean> = {};
      blankIndices.forEach((i) => {
        all[i] = true;
      });
      setRevealedBoxes(all);
    }
  }, [revealAnswers, stage, nlIdx]);

  const allBoxesRevealed = blankIndices.every((idx) => revealedBoxes[idx]);

  useEffect(() => {
    if (stage === 'numberline' && nlIdx === NUMBER_LINES.length - 1 && allBoxesRevealed) {
      markCompleted('page-9');
    }
  }, [stage, nlIdx, allBoxesRevealed, markCompleted]);

  const selectNumberLine = (targetIdx: number) => {
    setNlIdx(targetIdx);
    setRevealedBoxes({});
  };

  const handleCanvasTap = () => {
    if (stage === 'question' && choice !== null) {
      setStage('reason');
    } else if (stage === 'reason') {
      setStage('chart');
    } else if (stage === 'chart') {
      selectNumberLine(0);
      setStage('numberline');
    } else if (stage === 'numberline' && allBoxesRevealed) {
      if (nlIdx < NUMBER_LINES.length - 1) {
        selectNumberLine(nlIdx + 1);
      } else {
        nextTopic();
      }
    }
  };

  const handleCanvasBack = () => {
    if (stage === 'numberline') {
      if (nlIdx > 0) {
        selectNumberLine(nlIdx - 1);
      } else {
        setStage('chart');
      }
    } else if (stage === 'chart') {
      setStage('reason');
    } else if (stage === 'reason') {
      setStage('question');
    } else if (stage === 'question') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleCanvasTap, handleCanvasBack);

  const handleRevealBox = (idx: number) => {
    setRevealedBoxes((prev) => ({
      ...prev,
      [idx]: true,
    }));
  };

  const selectedCol =
    PLACE_COLUMNS.find((c) => c.key === activePlace) ?? PLACE_COLUMNS[0];

  return (
    <div
      onClick={handleRootTap}
      className={`flex-1 w-full h-full overflow-y-auto bg-slate-50/70 flex flex-col items-center justify-center px-5 sm:px-8 py-6 select-none ${
        (stage === 'question' && choice !== null) || stage === 'reason' || stage === 'chart'
          ? 'cursor-pointer'
          : 'cursor-default'
      }`}
    >
      <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
        <AnimatePresence mode="wait">
          {/* ================= STEP 1: CENTERED BIG QUESTION (TONY) ================= */}
          {stage === 'question' && (
            <motion.div
              key="stage-question"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full flex flex-col items-center text-center"
            >
              <p className="text-sm font-semibold text-blue-600 mb-3">
                Think &amp; Decide
              </p>

              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug max-w-2xl mb-4 text-balance">
                Tony said{' '}
                <span className="text-rose-600 tabular-nums whitespace-nowrap">9,990</span> is greater
                than <span className="text-blue-600 tabular-nums whitespace-nowrap">49,014</span>{' '}
                because <span className="tabular-nums whitespace-nowrap">9 &gt; 4</span>.
              </h1>

              <p className="text-lg sm:text-xl font-medium text-slate-600 mb-8">
                Is Tony right or wrong? Why or why not?
              </p>

              {/* Two Crisp Choice Buttons */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-wrap items-center justify-center gap-4 mb-8"
              >
                <button
                  type="button"
                  onClick={() => setChoice('right')}
                  className={`min-w-[190px] px-6 py-4 rounded-2xl border-2 text-base sm:text-lg font-bold transition-colors cursor-pointer ${
                    choice === 'right'
                      ? 'bg-rose-50 border-rose-500 text-rose-700'
                      : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  Tony is Right
                </button>

                <button
                  type="button"
                  onClick={() => setChoice('wrong')}
                  className={`min-w-[190px] px-6 py-4 rounded-2xl border-2 text-base sm:text-lg font-bold transition-colors cursor-pointer ${
                    choice === 'wrong'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  Tony is Wrong
                </button>
              </div>

              {/* Instant Response Below Buttons */}
              <div className="min-h-[84px] flex flex-col items-center justify-start">
                <AnimatePresence mode="wait">
                  {choice === 'wrong' && (
                    <motion.div
                      key="resp-wrong"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center gap-2.5"
                    >
                      <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-lg sm:text-2xl font-bold">
                        <CheckCircle2 size={24} className="text-emerald-600 shrink-0" />
                        <span>You are right — but why?</span>
                      </div>
                      <p className="text-xs font-medium text-slate-400">
                        Tap anywhere to continue
                      </p>
                    </motion.div>
                  )}

                  {choice === 'right' && (
                    <motion.div
                      key="resp-right"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center gap-2.5"
                    >
                      <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-lg sm:text-2xl font-bold">
                        <XCircle size={24} className="text-rose-600 shrink-0" />
                        <span>Tony and you are both wrong!</span>
                      </div>
                      <p className="text-xs font-medium text-slate-400">
                        Tap anywhere to continue
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {/* ================= STEP 2: WHY? (POSITION / PLACE VALUE) ================= */}
          {stage === 'reason' && (
            <motion.div
              key="stage-reason"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full flex flex-col items-center text-center"
            >
              <p className="text-sm font-semibold text-blue-600 mb-3">Why?</p>

              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug max-w-2xl mb-6 text-balance">
                We don&apos;t just look at the digits — we must look at their{' '}
                <span className="text-blue-600">position (Place Value)</span>!
              </h1>

              {/* Clean Side-by-Side Comparison Pill Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl mb-8">
                <div className="bg-white rounded-2xl border border-rose-200 p-5 text-center">
                  <p className="text-3xl font-bold text-rose-600 tabular-nums mb-1">
                    9,990
                  </p>
                  <p className="text-sm font-medium text-slate-600">
                    Only <strong className="text-slate-900 whitespace-nowrap">4 digits</strong> (up to Thousands)
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-blue-200 p-5 text-center">
                  <p className="text-3xl font-bold text-blue-600 tabular-nums mb-1">
                    49,014
                  </p>
                  <p className="text-sm font-medium text-slate-600">
                    Has <strong className="text-slate-900 whitespace-nowrap">5 digits</strong> (up to <span className="whitespace-nowrap">Ten Thousands</span>)
                  </p>
                </div>
              </div>

              <p className="text-xs font-medium text-slate-400">
                Tap anywhere to see the Place Value Chart
              </p>
            </motion.div>
          )}

          {/* ================= STEP 3: INTERACTIVE PLACE VALUE CHART ================= */}
          {stage === 'chart' && (
            <motion.div
              key="stage-chart"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full flex flex-col gap-5"
            >
              <div className="text-center">
                <p className="text-sm font-semibold text-blue-600 mb-1">
                  Place Value Chart
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Write both numbers in the Place Value Chart
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Tap any column (<strong className="text-slate-800">TTh</strong> to{' '}
                  <strong className="text-slate-800">O</strong>) to compare each digit&apos;s real
                  value.
                </p>
              </div>

              {/* EXACT PLACE VALUE TABLE: Place | TTh | Th | H | T | O */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
              >
                {/* Header Row */}
                <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-100/90">
                  <div className="py-3.5 px-3 text-sm font-bold text-slate-700 flex items-center justify-center">
                    Place
                  </div>
                  {PLACE_COLUMNS.map((col) => {
                    const isSelected = activePlace === col.key;
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => setActivePlace(col.key)}
                        className={`py-3.5 text-base font-bold border-l border-slate-200 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-blue-50 text-slate-900'
                        }`}
                      >
                        {col.key}
                      </button>
                    );
                  })}
                </div>

                {/* Row 1: 9,990 -> 0 | 9 | 9 | 9 | 0 */}
                <div className="grid grid-cols-6 border-b border-slate-200">
                  <div className="py-4 px-3 text-base sm:text-lg font-bold text-rose-700 bg-rose-50/50 tabular-nums flex items-center justify-center">
                    9,990
                  </div>
                  {PLACE_COLUMNS.map((col) => {
                    const isSelected = activePlace === col.key;
                    return (
                      <button
                        key={`row1-${col.key}`}
                        type="button"
                        onClick={() => setActivePlace(col.key)}
                        className={`py-4 text-xl sm:text-2xl font-bold tabular-nums border-l border-slate-200 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-rose-50 text-rose-700'
                            : col.key === 'TTh'
                            ? 'text-slate-400 hover:bg-slate-50'
                            : 'text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {col.val9990}
                      </button>
                    );
                  })}
                </div>

                {/* Row 2: 49,014 -> 4 | 9 | 0 | 1 | 4 */}
                <div className="grid grid-cols-6">
                  <div className="py-4 px-3 text-base sm:text-lg font-bold text-blue-700 bg-blue-50/50 tabular-nums flex items-center justify-center">
                    49,014
                  </div>
                  {PLACE_COLUMNS.map((col) => {
                    const isSelected = activePlace === col.key;
                    return (
                      <button
                        key={`row2-${col.key}`}
                        type="button"
                        onClick={() => setActivePlace(col.key)}
                        className={`py-4 text-xl sm:text-2xl font-bold tabular-nums border-l border-slate-200 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {col.val49014}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* LIVE COLUMN EXPLANATION CARD */}
              <motion.div
                key={selectedCol.key}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-blue-700">
                    {selectedCol.fullName} ({selectedCol.key})
                  </span>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    Each unit = {fmt(selectedCol.multiplier)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-rose-50/60 border border-rose-200">
                    <span className="text-sm font-semibold text-rose-700 tabular-nums">
                      In 9,990
                    </span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {selectedCol.val9990} × {fmt(selectedCol.multiplier)} ={' '}
                      {fmt(selectedCol.val9990 * selectedCol.multiplier)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-blue-50/60 border border-blue-200">
                    <span className="text-sm font-semibold text-blue-700 tabular-nums">
                      In 49,014
                    </span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {selectedCol.val49014} × {fmt(selectedCol.multiplier)} ={' '}
                      {fmt(selectedCol.val49014 * selectedCol.multiplier)}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {selectedCol.summary}
                </p>
              </motion.div>

              {/* FINAL CLEAR CONCLUSION */}
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-center gap-2.5">
                <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                <p className="text-sm sm:text-base font-bold text-emerald-950 tabular-nums">
                  Therefore, 49,014 &gt; 9,990 — Tony was wrong!
                </p>
              </div>

              <p className="text-xs font-medium text-slate-400 text-center">
                Tap anywhere to see the Number Line
              </p>
            </motion.div>
          )}

          {/* ================= STEP 4: TAP-TO-REVEAL NUMBER LINE ================= */}
          {stage === 'numberline' && (
            <motion.div
              key={`stage-numberline-${currentLine.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full flex flex-col items-center gap-5"
            >
              <div className="text-center max-w-2xl">
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex flex-wrap items-center justify-center gap-1.5 mb-2.5"
                >
                  <span className="text-xs sm:text-sm font-semibold text-blue-600 mr-1">
                    {currentLine.title}
                  </span>
                  {NUMBER_LINES.map((nl, idx) => (
                    <button
                      key={nl.id}
                      type="button"
                      onClick={() => selectNumberLine(idx)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        idx === nlIdx
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white hover:bg-blue-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      Line {nl.id}
                    </button>
                  ))}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug text-balance">
                  Use the number line below to find the position of the numbers. Fill in the
                  blanks.
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  Tap each blank box below the line to reveal its number.
                </p>
              </div>

              {/* INTERACTIVE NUMBER LINE */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs overflow-x-auto cursor-default"
              >
                <div className="min-w-[680px] pt-10 pb-2 px-4">
                  {/* Horizontal Amber Number Line with 10 Vertical Ticks */}
                  <div className="relative h-10 flex items-center">
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-amber-600/85 rounded-full" />

                    {/* Left & Right Arrowheads */}
                    <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-r-[9px] border-r-amber-600/85" />
                    <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-l-[9px] border-l-amber-600/85" />

                    {/* 10 Vertical Tick Marks */}
                    {currentLine.values.map((_, tickIdx) => {
                      const pct = (tickIdx / (currentLine.values.length - 1)) * 100;
                      return (
                        <div
                          key={tickIdx}
                          style={{ left: `${pct}%` }}
                          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[3px] h-7 bg-amber-600/85 rounded-full"
                        />
                      );
                    })}

                    {/* Reveal Positions of Comparison Pins once all blanks are tapped */}
                    {allBoxesRevealed && (
                      <>
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25 }}
                          style={{
                            left: `${valueToPercent(currentLine.compareA.value, minLineVal, maxLineVal)}%`,
                          }}
                          className="absolute -top-10 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                        >
                          <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-bold tabular-nums whitespace-nowrap">
                            {fmt(currentLine.compareA.value)}
                          </span>
                          <div className="w-0.5 h-3.5 bg-rose-600" />
                          <div className="w-2.5 h-2.5 rounded-full bg-rose-600 border-2 border-white -mt-0.5" />
                        </motion.div>

                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: 0.1 }}
                          style={{
                            left: `${valueToPercent(currentLine.compareB.value, minLineVal, maxLineVal)}%`,
                          }}
                          className="absolute -top-10 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                        >
                          <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-xs font-bold tabular-nums whitespace-nowrap">
                            {fmt(currentLine.compareB.value)}
                          </span>
                          <div className="w-0.5 h-3.5 bg-blue-600" />
                          <div className="w-2.5 h-2.5 rounded-full bg-blue-600 border-2 border-white -mt-0.5" />
                        </motion.div>
                      </>
                    )}
                  </div>

                  {/* 10 Dashed Boxes Directly Under Each Tick (Tap Blank Box to Reveal) */}
                  <div className="relative h-12 mt-2">
                    {currentLine.values.map((val, tickIdx) => {
                      const pct = (tickIdx / (currentLine.values.length - 1)) * 100;
                      const isGiven = givenSet.has(tickIdx);
                      const isRevealed = isGiven || !!revealedBoxes[tickIdx];

                      if (isGiven) {
                        return (
                          <div
                            key={tickIdx}
                            style={{ left: `${pct}%` }}
                            className="absolute top-0 -translate-x-1/2 w-[62px] h-10 rounded-lg border-2 border-dashed border-amber-500/80 bg-amber-50/40 flex items-center justify-center text-xs sm:text-sm font-bold text-slate-900 tabular-nums"
                          >
                            {fmt(val)}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={tickIdx}
                          type="button"
                          onClick={() => handleRevealBox(tickIdx)}
                          aria-label={
                            isRevealed ? fmt(val) : 'Tap box to reveal answer'
                          }
                          className={`absolute top-0 -translate-x-1/2 w-[62px] h-10 rounded-lg border-2 flex items-center justify-center text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                            isRevealed
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 cursor-default'
                              : 'border-dashed border-amber-500/80 bg-white hover:bg-amber-50/70 hover:border-amber-600 text-amber-700/70 cursor-pointer'
                          }`}
                          style={{ left: `${pct}%` }}
                        >
                          {isRevealed ? (
                            <motion.span
                              initial={{ opacity: 0, y: 3 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.16 }}
                            >
                              {fmt(val)}
                            </motion.span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">?</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Clear Visual Takeaway Once All Blanks Are Revealed */}
              <AnimatePresence>
                {allBoxesRevealed && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-center sm:text-left cursor-default"
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
                      <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                      <p className="text-sm sm:text-base font-bold text-emerald-950 tabular-nums">
                        {currentLine.takeaway(fmt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (nlIdx < NUMBER_LINES.length - 1) {
                          selectNumberLine(nlIdx + 1);
                        } else {
                          nextTopic();
                        }
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer shrink-0 mx-auto sm:mx-0"
                    >
                      <span>
                        {nlIdx < NUMBER_LINES.length - 1
                          ? `Next: Line ${nlIdx + 2}`
                          : 'Next: Digit Swap'}
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
