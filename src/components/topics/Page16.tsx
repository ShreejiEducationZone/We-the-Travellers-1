import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Bike,
  Bus,
  Car,
  CheckCircle2,
  ChevronLeft,
  Delete,
  Plane,
  RotateCcw,
  Ship,
  Users,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';

type OpSymbol = '+' | '−' | '×' | '÷';
type Page16Phase = 'cyclist' | 'trip-total' | 'trip-vehicles' | 'complete';

interface VehicleStep {
  letter: string;
  name: string;
  pluralName: string;
  capacity: number;
  needed: number;
  options: string[];
  accentColor: string;
  badgeClass: string;
  renderIcon: (cls: string) => React.ReactNode;
}

const CYCLIST_OPTIONS = ['45 km', '75 km', '60 km', '55 km'] as const;
const CYCLIST_ANSWER = '60 km';

const TOTAL_OPTIONS = ['900', '890', '1,000', '910'] as const;
const TOTAL_ANSWER = '900';

const AutoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M5 16v-5a6 6 0 0 1 6-6h3l4 6v5H5Z" />
    <circle cx="8" cy="17.5" r="2" />
    <circle cx="16" cy="17.5" r="2" />
  </svg>
);

const VEHICLE_STEPS: VehicleStep[] = [
  {
    letter: 'a',
    name: 'Bicycle',
    pluralName: 'Bicycles',
    capacity: 2,
    needed: 450,
    options: ['460', '400', '500', '450'],
    accentColor: 'text-emerald-600',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    renderIcon: (cls) => <Bike className={cls} />,
  },
  {
    letter: 'b',
    name: 'Autorickshaw',
    pluralName: 'Autorickshaws',
    capacity: 3,
    needed: 300,
    options: ['350', '300', '450', '250'],
    accentColor: 'text-amber-600',
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-700',
    renderIcon: (cls) => <AutoIcon className={cls} />,
  },
  {
    letter: 'c',
    name: 'Car',
    pluralName: 'Cars',
    capacity: 4,
    needed: 225,
    options: ['225', '250', '200', '220'],
    accentColor: 'text-blue-600',
    badgeClass: 'bg-blue-50 border-blue-200 text-blue-700',
    renderIcon: (cls) => <Car className={cls} />,
  },
  {
    letter: 'd',
    name: 'Big car',
    pluralName: 'Big cars',
    capacity: 6,
    needed: 150,
    options: ['180', '120', '150', '140'],
    accentColor: 'text-indigo-600',
    badgeClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    renderIcon: (cls) => <Car className={cls} />,
  },
  {
    letter: 'e',
    name: 'Tempo traveller',
    pluralName: 'Tempo travellers',
    capacity: 10,
    needed: 90,
    options: ['100', '80', '110', '90'],
    accentColor: 'text-orange-600',
    badgeClass: 'bg-orange-50 border-orange-200 text-orange-700',
    renderIcon: (cls) => <Bus className={cls} />,
  },
  {
    letter: 'f',
    name: 'Boat',
    pluralName: 'Boats',
    capacity: 20,
    needed: 45,
    options: ['50', '45', '60', '40'],
    accentColor: 'text-cyan-600',
    badgeClass: 'bg-cyan-50 border-cyan-200 text-cyan-700',
    renderIcon: (cls) => <Ship className={cls} />,
  },
  {
    letter: 'g',
    name: 'Minibus',
    pluralName: 'Minibuses',
    capacity: 25,
    needed: 36,
    options: ['40', '32', '36', '45'],
    accentColor: 'text-teal-600',
    badgeClass: 'bg-teal-50 border-teal-200 text-teal-700',
    renderIcon: (cls) => <Bus className={cls} />,
  },
  {
    letter: 'h',
    name: 'Aeroplane',
    pluralName: 'Aeroplanes',
    capacity: 180,
    needed: 5,
    options: ['6', '8', '4', '5'],
    accentColor: 'text-sky-600',
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-700',
    renderIcon: (cls) => <Plane className={cls} />,
  },
];

const applyOp = (a: number, b: number, op: OpSymbol): number | 'Error' => {
  switch (op) {
    case '+':
      return a + b;
    case '−':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? 'Error' : a / b;
  }
};

const formatCalcNum = (val: number): string => {
  const rounded = Math.round(val * 1e6) / 1e6;
  const str = String(rounded);
  return str.length > 11 ? rounded.toExponential(4) : str;
};

const TeddyCalculator: React.FC<{ resetKey: string }> = ({ resetKey }) => {
  const [display, setDisplay] = useState<string>('0');
  const [storedVal, setStoredVal] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<OpSymbol | null>(null);
  const [freshEntry, setFreshEntry] = useState<boolean>(true);
  const [exprLine, setExprLine] = useState<string>('');

  useEffect(() => {
    setDisplay('0');
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
    setExprLine('');
  }, [resetKey]);

  const handleDigit = (d: string) => {
    if (display === 'Error' || freshEntry) {
      setDisplay(d);
      setFreshEntry(false);
    } else if (display.length < 10) {
      setDisplay((prev) => (prev === '0' ? d : prev + d));
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
    setExprLine('');
  };

  const handleBackspace = () => {
    if (freshEntry || display === 'Error') {
      setDisplay('0');
      setFreshEntry(true);
      return;
    }
    setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleOperator = (op: OpSymbol) => {
    if (display === 'Error') return;
    const current = parseFloat(display);

    if (storedVal !== null && pendingOp !== null && !freshEntry) {
      const res = applyOp(storedVal, current, pendingOp);
      if (res === 'Error') {
        setDisplay('Error');
        setStoredVal(null);
        setPendingOp(null);
        setFreshEntry(true);
        setExprLine('');
        return;
      }
      setStoredVal(res);
      setDisplay(formatCalcNum(res));
      setExprLine(`${formatCalcNum(res)} ${op}`);
    } else {
      setStoredVal(current);
      setExprLine(`${formatCalcNum(current)} ${op}`);
    }

    setPendingOp(op);
    setFreshEntry(true);
  };

  const handleEquals = () => {
    if (display === 'Error' || storedVal === null || pendingOp === null) return;
    const current = parseFloat(display);
    const res = applyOp(storedVal, current, pendingOp);
    setExprLine(`${formatCalcNum(storedVal)} ${pendingOp} ${formatCalcNum(current)} =`);
    if (res === 'Error') {
      setDisplay('Error');
    } else {
      setDisplay(formatCalcNum(res));
    }
    setStoredVal(null);
    setPendingOp(null);
    setFreshEntry(true);
  };

  const numBtnClass =
    'h-11 rounded-xl bg-[#FFFDF8] hover:bg-amber-50 border border-amber-200 border-b-[3px] border-b-amber-300 text-slate-800 font-bold text-lg tabular-nums active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center shadow-2xs';
  const opBtnClass =
    'h-11 rounded-xl bg-amber-100 hover:bg-amber-200/80 border border-amber-300 border-b-[3px] border-b-amber-400 text-amber-950 font-extrabold text-lg active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative pt-8 select-none w-[292px] mx-auto shrink-0"
    >
      {/* Cute Teddy Bear Ears */}
      <div className="absolute top-1 left-7 w-16 h-16 rounded-full bg-[#B4692E] border-2 border-[#8D4C1B] flex items-center justify-center shadow-xs">
        <div className="w-9 h-9 rounded-full bg-[#FDE1B8]" />
      </div>
      <div className="absolute top-1 right-7 w-16 h-16 rounded-full bg-[#B4692E] border-2 border-[#8D4C1B] flex items-center justify-center shadow-xs">
        <div className="w-9 h-9 rounded-full bg-[#FDE1B8]" />
      </div>

      {/* Teddy Bear Calculator Body */}
      <div className="relative z-10 rounded-[28px] bg-[#C87A3B] border-2 border-[#8D4C1B] p-4 shadow-md">
        {/* Bear Face Crown */}
        <div className="flex flex-col items-center mb-2.5">
          <div className="flex items-center justify-center gap-12 mb-0.5">
            <div className="w-3.5 h-3.5 rounded-full bg-slate-900 relative">
              <div className="w-1.5 h-1.5 rounded-full bg-white absolute top-0.5 left-0.5" />
            </div>
            <div className="w-3.5 h-3.5 rounded-full bg-slate-900 relative">
              <div className="w-1.5 h-1.5 rounded-full bg-white absolute top-0.5 left-0.5" />
            </div>
          </div>

          <div className="w-16 h-9 rounded-full bg-[#FDE1B8] border border-[#B4692E]/40 flex flex-col items-center justify-center -mt-1">
            <div className="w-4 h-2.5 rounded-full bg-[#5C2E0E]" />
            <svg viewBox="0 0 24 10" className="w-5 h-2.5 mt-0.5">
              <path
                d="M 4 2 Q 12 9 20 2"
                fill="none"
                stroke="#5C2E0E"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Inner Cream Panel + LCD Display */}
        <div className="rounded-2xl bg-[#FFF8EB] border border-[#9E5620]/30 p-3">
          <div className="rounded-xl bg-[#ECFDF5] border-2 border-[#A7D7C5] px-3 py-2 mb-3 text-right">
            <div className="h-4 text-[11px] font-semibold text-emerald-700/75 tabular-nums truncate">
              {exprLine || 'Bear Calculator'}
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight leading-tight truncate">
              {display}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="h-11 col-span-2 rounded-xl bg-rose-100 hover:bg-rose-200/80 border border-rose-300 border-b-[3px] border-b-rose-400 text-rose-800 font-extrabold text-sm active:translate-y-0.5 transition-all cursor-pointer"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              title="Backspace"
              className="h-11 rounded-xl bg-amber-100 hover:bg-amber-200/80 border border-amber-300 border-b-[3px] border-b-amber-400 text-amber-900 font-bold active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center"
            >
              <Delete size={17} />
            </button>
            <button type="button" onClick={() => handleOperator('÷')} className={opBtnClass}>
              ÷
            </button>

            <button type="button" onClick={() => handleDigit('7')} className={numBtnClass}>
              7
            </button>
            <button type="button" onClick={() => handleDigit('8')} className={numBtnClass}>
              8
            </button>
            <button type="button" onClick={() => handleDigit('9')} className={numBtnClass}>
              9
            </button>
            <button type="button" onClick={() => handleOperator('×')} className={opBtnClass}>
              ×
            </button>

            <button type="button" onClick={() => handleDigit('4')} className={numBtnClass}>
              4
            </button>
            <button type="button" onClick={() => handleDigit('5')} className={numBtnClass}>
              5
            </button>
            <button type="button" onClick={() => handleDigit('6')} className={numBtnClass}>
              6
            </button>
            <button type="button" onClick={() => handleOperator('−')} className={opBtnClass}>
              −
            </button>

            <button type="button" onClick={() => handleDigit('1')} className={numBtnClass}>
              1
            </button>
            <button type="button" onClick={() => handleDigit('2')} className={numBtnClass}>
              2
            </button>
            <button type="button" onClick={() => handleDigit('3')} className={numBtnClass}>
              3
            </button>
            <button type="button" onClick={() => handleOperator('+')} className={opBtnClass}>
              +
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className={`${numBtnClass} col-span-2`}
            >
              0
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className="h-11 col-span-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 border border-emerald-600 border-b-[3px] border-b-emerald-700 text-white font-extrabold text-xl active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center"
            >
              =
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Page16: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [phase, setPhase] = useState<Page16Phase>('cyclist');
  const [vehicleIdx, setVehicleIdx] = useState<number>(0);

  const [solved, setSolved] = useState<boolean>(false);
  const [wrongOpt, setWrongOpt] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const currentVehicle = VEHICLE_STEPS[vehicleIdx];

  useEffect(() => {
    setMascotVisible(phase !== 'complete');
    stopTimer();
    if (phase !== 'complete') {
      setMascot('curious');
    }
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [phase, setMascot, setMascotVisible, stopTimer]);

  useEffect(() => {
    if (revealAnswers && phase !== 'complete') {
      setSolved(true);
      setWrongOpt(null);
      setMascot('dance');
    }
  }, [revealAnswers, phase, setMascot]);

  const activeExpected =
    phase === 'cyclist'
      ? CYCLIST_ANSWER
      : phase === 'trip-total'
      ? TOTAL_ANSWER
      : String(currentVehicle.needed);

  const activeOptions: readonly string[] =
    phase === 'cyclist'
      ? CYCLIST_OPTIONS
      : phase === 'trip-total'
      ? TOTAL_OPTIONS
      : currentVehicle.options;

  const handleOptionPick = (opt: string) => {
    if (solved) return;

    if (opt === activeExpected) {
      setSolved(true);
      setWrongOpt(null);
      setMascot('dance');
      if (phase === 'trip-vehicles' && vehicleIdx === VEHICLE_STEPS.length - 1) {
        markCompleted('page-16');
      }
    } else {
      setWrongOpt(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setWrongOpt(null);
      }, 1500);
    }
  };

  const handleAdvance = () => {
    setSolved(false);
    setWrongOpt(null);
    setMascot('curious');

    if (phase === 'cyclist') {
      setPhase('trip-total');
    } else if (phase === 'trip-total') {
      setVehicleIdx(0);
      setPhase('trip-vehicles');
    } else if (phase === 'trip-vehicles') {
      if (vehicleIdx < VEHICLE_STEPS.length - 1) {
        setVehicleIdx((i) => i + 1);
      } else {
        markCompleted('page-16');
        setPhase('complete');
      }
    }
  };

  const handleBack = () => {
    setSolved(false);
    setWrongOpt(null);
    setMascot('curious');

    if (phase === 'trip-total') {
      setPhase('cyclist');
    } else if (phase === 'trip-vehicles') {
      if (vehicleIdx > 0) {
        setVehicleIdx((i) => i - 1);
      } else {
        setPhase('trip-total');
      }
    }
  };

  const handleResetAll = () => {
    setPhase('cyclist');
    setVehicleIdx(0);
    setSolved(false);
    setWrongOpt(null);
    setMascot('curious');
  };

  const calcResetKey = `${phase}-${vehicleIdx}`;

  const wrongHintText =
    phase === 'cyclist'
      ? 'Try again! Calculate 15 × 4 on the Bear Calculator.'
      : phase === 'trip-total'
      ? 'Try again! Add 461 + 439 on the Bear Calculator.'
      : `Try again! Divide 900 ÷ ${currentVehicle.capacity} on the Bear Calculator.`;

  const solvedText =
    phase === 'cyclist'
      ? 'Great! 15 km × 4 = 60 km.'
      : phase === 'trip-total'
      ? 'Spot on! 461 girls + 439 boys = 900 students!'
      : `900 ÷ ${currentVehicle.capacity} = ${currentVehicle.needed} ${currentVehicle.pluralName}!`;

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (phase === 'complete') {
        nextTopic();
      } else if (solved) {
        handleAdvance();
      }
    },
    () => {
      if (phase === 'complete') {
        setPhase('trip-vehicles');
      } else if (phase === 'cyclist') {
        prevTopic();
      } else {
        handleBack();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-5 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {phase !== 'complete' ? (
          <motion.div
            key={`p16-${calcResetKey}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1.35fr_auto] gap-8 lg:gap-10 items-center"
          >
            {/* LEFT: BIG CLEAN QUESTION + OPTIONS */}
            <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
              {/* Top Step Breadcrumb & Back */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {phase !== 'cyclist' && (
                  <button
                    type="button"
                    onClick={handleBack}
                    title="Previous Question"
                    className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={15} />
                  </button>
                )}

                {phase === 'cyclist' && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                    <Bike size={14} />
                    <span>Q1 · Speed &amp; Distance</span>
                  </div>
                )}

                {phase === 'trip-total' && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
                    <Users size={14} />
                    <span>Q2 · Step 1: Find Total Students</span>
                  </div>
                )}

                {phase === 'trip-vehicles' && (
                  <>
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${currentVehicle.badgeClass}`}
                    >
                      {currentVehicle.renderIcon('w-3.5 h-3.5')}
                      <span>
                        Q2 ({currentVehicle.letter}) · {currentVehicle.name} (
                        {currentVehicle.capacity} per vehicle)
                      </span>
                    </div>

                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold tabular-nums">
                      Total: 900 students
                    </span>
                  </>
                )}
              </div>

              {/* QUESTION HEADLINE */}
              {phase === 'cyclist' && (
                <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 text-balance">
                  A cyclist can cover <span className="text-blue-600 tabular-nums whitespace-nowrap">15 km</span> in{' '}
                  <span className="text-blue-600 whitespace-nowrap">one hour</span>. How much distance will she cover
                  in <span className="text-emerald-600 tabular-nums whitespace-nowrap">4 hours</span>, if she
                  maintains the same speed?
                </h1>
              )}

              {phase === 'trip-total' && (
                <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 text-balance">
                  A school has <span className="text-blue-600 tabular-nums whitespace-nowrap">461 girls</span> and{' '}
                  <span className="text-indigo-600 tabular-nums whitespace-nowrap">439 boys</span>. First, how many{' '}
                  <span className="text-emerald-600 whitespace-nowrap">total students</span> are going on the trip?
                </h1>
              )}

              {phase === 'trip-vehicles' && (
                <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 text-balance">
                  All <span className="text-blue-600 tabular-nums whitespace-nowrap">900 students</span> travel by{' '}
                  <span className={`${currentVehicle.accentColor} whitespace-nowrap`}>{currentVehicle.name}</span>. If{' '}
                  <span className="tabular-nums whitespace-nowrap">1 {currentVehicle.name}</span> carries{' '}
                  <span className={`${currentVehicle.accentColor} tabular-nums whitespace-nowrap`}>
                    {currentVehicle.capacity} people
                  </span>
                  , how many {currentVehicle.pluralName.toLowerCase()} are needed?
                </h1>
              )}

              <p className="text-sm sm:text-base text-slate-500 mb-6">
                Tap the right option — or use the Bear Calculator on the side!
              </p>

              {/* 4 OPTION CARDS */}
              <div className="w-full max-w-lg grid grid-cols-2 gap-3 mb-5">
                {activeOptions.map((opt) => {
                  const isCorrect = opt === activeExpected;
                  const isWrong = wrongOpt === opt;

                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      disabled={solved}
                      onClick={() => handleOptionPick(opt)}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`px-5 py-4 rounded-2xl border-2 text-2xl sm:text-3xl font-bold tabular-nums transition-colors ${
                        solved && isCorrect
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                          : solved
                          ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                          : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                      }`}
                    >
                      {opt}
                    </motion.button>
                  );
                })}
              </div>

              {/* FEEDBACK & NEXT STEP */}
              <div className="min-h-[60px] flex items-center">
                <AnimatePresence mode="wait">
                  {wrongOpt && !solved && (
                    <motion.div
                      key="p16-wrong"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="alert"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium tabular-nums"
                    >
                      <XCircle size={17} className="shrink-0" />
                      <span>{wrongHintText}</span>
                    </motion.div>
                  )}

                  {solved && (
                    <motion.div
                      key="p16-solved"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="status"
                      className="flex flex-wrap items-center gap-3"
                    >
                      <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm sm:text-base font-semibold tabular-nums">
                        <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                        <span>{solvedText}</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <span>
                          {phase === 'cyclist'
                            ? 'Next: School Trip'
                            : phase === 'trip-total'
                            ? 'Start (a) Bicycle'
                            : vehicleIdx < VEHICLE_STEPS.length - 1
                            ? `Next: (${VEHICLE_STEPS[vehicleIdx + 1].letter}) ${
                                VEHICLE_STEPS[vehicleIdx + 1].name
                              }`
                            : 'See Summary'}
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* RIGHT: TEDDY BEAR CALCULATOR */}
            <div>
              <TeddyCalculator resetKey={calcResetKey} />
            </div>
          </motion.div>
        ) : (
          /* FINAL SUMMARY OF SCHOOL TRIP VEHICLES */
          <motion.div
            key="p16-summary"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
              461 Girls + 439 Boys = 900 Students
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-5">
              Vehicles Needed for the School Trip
            </h1>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6 text-left">
              {VEHICLE_STEPS.map((v) => (
                <div
                  key={v.letter}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg border ${v.badgeClass}`}>
                      {v.renderIcon('w-4 h-4')}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        ({v.letter}) {v.name}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {v.capacity} people per vehicle
                      </div>
                    </div>
                  </div>
                  <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                    {v.needed}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 font-semibold text-sm transition-colors cursor-pointer"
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
