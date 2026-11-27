import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Bike,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Eye,
  GripHorizontal,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page22Stage = 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'complete';

const STAGE_ORDER: Page22Stage[] = ['q1', 'q2', 'q3', 'q4', 'q5'];

const Q1_ANSWERS = ['23,600', '23,750', '23,900', '24,050', '24,200'] as const;
const Q2_ANSWERS = ['38,200', '38,300', '38,400', '38,500', '38,550'] as const;
const Q3_ANSWER = "Sheetal's car";

interface SortableItem {
  id: string;
  value: number;
  title?: string;
  label: string;
  colorClass: string;
  accentHex: string;
}

const BIKE_ITEMS: SortableItem[] = [
  { id: 'b90000', value: 90000, label: '₹90,000', colorClass: 'text-blue-600', accentHex: '#2563EB' },
  { id: 'b89999', value: 89999, label: '₹89,999', colorClass: 'text-amber-600', accentHex: '#D97706' },
  { id: 'b94983', value: 94983, label: '₹94,983', colorClass: 'text-violet-600', accentHex: '#7C3AED' },
  { id: 'b49900', value: 49900, label: '₹49,900', colorClass: 'text-emerald-600', accentHex: '#059669' },
  { id: 'b93743', value: 93743, label: '₹93,743', colorClass: 'text-rose-600', accentHex: '#E11D48' },
  { id: 'b39999', value: 39999, label: '₹39,999', colorClass: 'text-cyan-600', accentHex: '#0891B2' },
];
const BIKE_SORTED = [...BIKE_ITEMS].sort((a, b) => a.value - b.value);

const TOWN_ITEMS: SortableItem[] = [
  { id: 't1', value: 65232, title: 'Town 1', label: '65,232', colorClass: 'text-blue-600', accentHex: '#2563EB' },
  { id: 't2', value: 53231, title: 'Town 2', label: '53,231', colorClass: 'text-amber-600', accentHex: '#D97706' },
  { id: 't3', value: 56380, title: 'Town 3', label: '56,380', colorClass: 'text-emerald-600', accentHex: '#059669' },
  { id: 't4', value: 51336, title: 'Town 4', label: '51,336', colorClass: 'text-indigo-600', accentHex: '#4F46E5' },
  { id: 't5', value: 45858, title: 'Town 5', label: '45,858', colorClass: 'text-rose-600', accentHex: '#E11D48' },
  { id: 't6', value: 66540, title: 'Town 6', label: '66,540', colorClass: 'text-violet-600', accentHex: '#7C3AED' },
];
const TOWN_SORTED = [...TOWN_ITEMS].sort((a, b) => b.value - a.value);

interface ActiveDrag {
  itemId: string;
  sourceSlot: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

const ElectricBikeGraphic: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 64 36" className="w-12 h-7">
    <circle cx="15" cy="25" r="8" fill="none" stroke="#1E293B" strokeWidth="2.5" />
    <circle cx="15" cy="25" r="2" fill={color} />
    <circle cx="49" cy="25" r="8" fill="none" stroke="#1E293B" strokeWidth="2.5" />
    <circle cx="49" cy="25" r="2" fill={color} />
    <path
      d="M15 25 L28 25 L38 14 L24 14 Z"
      fill="none"
      stroke={color}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path d="M36 9 L42 9 L49 25" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="21" y1="11" x2="27" y2="11" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
    <rect x="26" y="16" width="8" height="5" rx="1.5" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.2" />
  </svg>
);

const TownGraphic: React.FC<{ color: string; value: number }> = ({ color, value }) => {
  const heightRatio = (value - 40000) / 30000; // ~0.2..0.9
  const barH = Math.round(12 + heightRatio * 18);
  return (
    <svg viewBox="0 0 64 36" className="w-12 h-7">
      <rect x="10" y={34 - barH * 0.7} width="12" height={barH * 0.7} rx="2" fill={color} fillOpacity="0.45" />
      <rect x="25" y={34 - barH} width="14" height={barH} rx="2" fill={color} />
      <rect x="42" y={34 - barH * 0.8} width="12" height={barH * 0.8} rx="2" fill={color} fillOpacity="0.7" />
      <line x1="6" y1="34" x2="58" y2="34" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const Page22: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page22Stage>('q1');

  // Q1, Q2, Q3 '?' reveal state
  const [q1Revealed, setQ1Revealed] = useState<boolean[]>([false, false, false, false, false]);
  const [q2Revealed, setQ2Revealed] = useState<boolean[]>([false, false, false, false, false]);
  const [q3Revealed, setQ3Revealed] = useState<boolean>(false);

  // Q4 Bikes (ascending) & Q5 Towns (descending) state
  const [bikeSlots, setBikeSlots] = useState<Array<string | null>>([null, null, null, null, null, null]);
  const [bikeChecked, setBikeChecked] = useState<boolean>(false);
  const [bikeWon, setBikeWon] = useState<boolean>(false);

  const [townSlots, setTownSlots] = useState<Array<string | null>>([null, null, null, null, null, null]);
  const [townChecked, setTownChecked] = useState<boolean>(false);
  const [townWon, setTownWon] = useState<boolean>(false);

  const [showClue, setShowClue] = useState<boolean>(false);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    setMascotVisible(stage !== 'complete');
    stopTimer();
    if (stage !== 'complete') setMascot('curious');
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  // Reset clue when moving between steps
  useEffect(() => {
    setShowClue(false);
    setActiveDrag(null);
    setHoverSlot(null);
  }, [stage]);

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'q1') {
      setQ1Revealed([true, true, true, true, true]);
      setMascot('happy');
    } else if (stage === 'q2') {
      setQ2Revealed([true, true, true, true, true]);
      setMascot('happy');
    } else if (stage === 'q3') {
      setQ3Revealed(true);
      setMascot('happy');
    } else if (stage === 'q4') {
      setBikeSlots(BIKE_SORTED.map((b) => b.id));
      setBikeChecked(true);
      setBikeWon(true);
      setMascot('dance');
    } else if (stage === 'q5') {
      setTownSlots(TOWN_SORTED.map((t) => t.id));
      setTownChecked(true);
      setTownWon(true);
      setMascot('dance');
      markCompleted('page-22');
    }
  }, [revealAnswers, stage, setMascot, markCompleted]);

  const isSortStage = stage === 'q4' || stage === 'q5';
  const activeSortItems = stage === 'q4' ? BIKE_ITEMS : TOWN_ITEMS;
  const activeSortExpected = stage === 'q4' ? BIKE_SORTED : TOWN_SORTED;
  const activeSlots = stage === 'q4' ? bikeSlots : townSlots;
  const setActiveSlots = stage === 'q4' ? setBikeSlots : setTownSlots;
  const activeChecked = stage === 'q4' ? bikeChecked : townChecked;
  const setActiveChecked = stage === 'q4' ? setBikeChecked : setTownChecked;
  const activeWon = stage === 'q4' ? bikeWon : townWon;
  const setActiveWon = stage === 'q4' ? setBikeWon : setTownWon;

  const findItem = useCallback(
    (id: string | null) =>
      id ? activeSortItems.find((item) => item.id === id) ?? null : null,
    [activeSortItems]
  );

  const placedIds = new Set(activeSlots.filter((x): x is string => x !== null));
  const trayItems = activeSortItems.filter((item) => !placedIds.has(item.id));
  const allSixPlaced = activeSlots.every((s) => s !== null);

  const placeItemInSlot = useCallback(
    (itemId: string, targetSlot: number, sourceSlot: number | null) => {
      if (activeWon) return;
      setActiveChecked(false);
      setActiveSlots((prev) => {
        const next = [...prev];
        const displaced = next[targetSlot];
        if (sourceSlot !== null) {
          next[sourceSlot] = displaced;
        }
        next[targetSlot] = itemId;
        return next;
      });
    },
    [activeWon, setActiveChecked, setActiveSlots]
  );

  const handleTapTrayItem = useCallback(
    (itemId: string) => {
      if (activeWon) return;
      const firstEmpty = activeSlots.findIndex((s) => s === null);
      if (firstEmpty === -1) return;
      placeItemInSlot(itemId, firstEmpty, null);
    },
    [activeWon, activeSlots, placeItemInSlot]
  );

  const handleClearSlot = useCallback(
    (slotIdx: number) => {
      if (activeWon || activeSlots[slotIdx] === null) return;
      setActiveChecked(false);
      setActiveSlots((prev) => {
        const next = [...prev];
        next[slotIdx] = null;
        return next;
      });
    },
    [activeWon, activeSlots, setActiveChecked, setActiveSlots]
  );

  const findSlotAtPoint = useCallback((x: number, y: number): number | null => {
    const pad = 16;
    for (let i = 0; i < 6; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        x >= rect.left - pad &&
        x <= rect.right + pad &&
        y >= rect.top - pad &&
        y <= rect.bottom + pad
      ) {
        return i;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!activeDrag || !isSortStage) return;

    const handleMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const moved = activeDrag.hasMoved || dist > 6;
      setActiveDrag((prev) =>
        prev ? { ...prev, currentX: e.clientX, currentY: e.clientY, hasMoved: moved } : null
      );
      if (moved) {
        setHoverSlot(findSlotAtPoint(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const didDrag = activeDrag.hasMoved || dist > 6;

      if (didDrag) {
        const hitSlot = findSlotAtPoint(e.clientX, e.clientY);
        if (hitSlot !== null) {
          placeItemInSlot(activeDrag.itemId, hitSlot, activeDrag.sourceSlot);
        } else if (activeDrag.sourceSlot !== null) {
          handleClearSlot(activeDrag.sourceSlot);
        }
      } else {
        if (activeDrag.sourceSlot !== null) {
          handleClearSlot(activeDrag.sourceSlot);
        } else {
          handleTapTrayItem(activeDrag.itemId);
        }
      }

      setActiveDrag(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeDrag, isSortStage, findSlotAtPoint, placeItemInSlot, handleClearSlot, handleTapTrayItem]);

  const handleCheckSort = () => {
    if (!allSixPlaced) return;
    setActiveChecked(true);
    const isExact = activeSlots.every((id, idx) => id === activeSortExpected[idx].id);
    if (isExact) {
      setActiveWon(true);
      setMascot('dance');
      if (stage === 'q5') markCompleted('page-22');
    } else {
      setMascot('sad');
    }
  };

  const handleAutoSort = () => {
    setActiveSlots(activeSortExpected.map((item) => item.id));
    setActiveChecked(true);
    setActiveWon(true);
    setShowClue(false);
    setMascot('dance');
    if (stage === 'q5') markCompleted('page-22');
  };

  const handleResetAll = () => {
    setQ1Revealed([false, false, false, false, false]);
    setQ2Revealed([false, false, false, false, false]);
    setQ3Revealed(false);
    setBikeSlots([null, null, null, null, null, null]);
    setBikeChecked(false);
    setBikeWon(false);
    setTownSlots([null, null, null, null, null, null]);
    setTownChecked(false);
    setTownWon(false);
    setShowClue(false);
    setStage('q1');
  };

  const stageNum = STAGE_ORDER.indexOf(stage);

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'q1' && q1Revealed.every(Boolean)) {
        setStage('q2');
      } else if (stage === 'q2' && q2Revealed.every(Boolean)) {
        setStage('q3');
      } else if (stage === 'q3' && q3Revealed) {
        setStage('q4');
      } else if (stage === 'q4' && bikeWon) {
        setStage('q5');
      } else if (stage === 'q5' && townWon) {
        setStage('complete');
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('q5');
      } else if (stageNum > 0) {
        setStage(STAGE_ORDER[stageNum - 1]);
      } else if (stage === 'q1') {
        prevTopic();
      }
    }
  );

  const renderBlankBox = (
    revealed: boolean,
    value: string,
    onTap: () => void,
    wide = false
  ) => (
    <button
      type="button"
      onClick={onTap}
      title={revealed ? value : 'Tap to reveal'}
      className={`h-14 px-4 rounded-2xl border-2 text-xl sm:text-2xl font-extrabold tabular-nums transition-all inline-flex items-center justify-center ${
        wide ? 'min-w-[180px]' : 'min-w-[110px]'
      } ${
        revealed
          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
          : 'bg-amber-50/75 hover:bg-amber-100 border-dashed border-amber-400 text-amber-700 cursor-pointer'
      }`}
    >
      {revealed ? value : '?'}
    </button>
  );

  const renderTopStepper = () => (
    <div className="w-full flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2">
        {stageNum > 0 && (
          <button
            type="button"
            onClick={() => setStage(STAGE_ORDER[stageNum - 1])}
            className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <ChevronLeft size={15} />
          </button>
        )}
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700">
          Question {stageNum + 1} of 5
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {STAGE_ORDER.map((s, idx) => (
          <button
            key={s}
            type="button"
            onClick={() => setStage(s)}
            className={`w-7 h-7 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              stage === s
                ? 'bg-blue-600 text-white'
                : idx < stageNum
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-4 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {/* ========= STEP 1: Q1 ========= */}
        {stage === 'q1' && (
          <motion.div
            key="p22-q1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 tabular-nums text-balance">
              Write 5 numbers between <span className="text-blue-600">23,568</span> and{' '}
              <span className="text-blue-600">24,234</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-500 mb-7">
              Tap each <strong className="text-amber-600">?</strong> box to reveal an example!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-semibold text-slate-500 mb-8">
              {Q1_ANSWERS.map((ans, idx) => (
                <React.Fragment key={ans}>
                  {renderBlankBox(q1Revealed[idx], ans, () => {
                    setQ1Revealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
                    setMascot('happy');
                  })}
                  {idx < 3 && <span>,</span>}
                  {idx === 3 && <span className="px-1">and</span>}
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {!q1Revealed.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    setQ1Revealed([true, true, true, true, true]);
                    setMascot('happy');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Eye size={15} className="text-emerald-600" />
                  <span>Reveal All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStage('q2')}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
              >
                <span>Next: Question 2</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ========= STEP 2: Q2 ========= */}
        {stage === 'q2' && (
          <motion.div
            key="p22-q2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 tabular-nums text-balance">
              Write 5 numbers that are more than <span className="text-indigo-600">38,125</span>{' '}
              but less than <span className="text-indigo-600">38,600</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-500 mb-7">
              Tap each <strong className="text-amber-600">?</strong> box to reveal an example!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-semibold text-slate-500 mb-8">
              {Q2_ANSWERS.map((ans, idx) => (
                <React.Fragment key={ans}>
                  {renderBlankBox(q2Revealed[idx], ans, () => {
                    setQ2Revealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
                    setMascot('happy');
                  })}
                  {idx < 3 && <span>,</span>}
                  {idx === 3 && <span className="px-1">and</span>}
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {!q2Revealed.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    setQ2Revealed([true, true, true, true, true]);
                    setMascot('happy');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Eye size={15} className="text-emerald-600" />
                  <span>Reveal All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStage('q3')}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
              >
                <span>Next: Question 3</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ========= STEP 3: Q3 ========= */}
        {stage === 'q3' && (
          <motion.div
            key="p22-q3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            {renderTopStepper()}

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-6 tabular-nums text-balance">
              Ravi&apos;s car has been driven for <span className="text-blue-600">56,987 km</span>.
              Sheetal&apos;s car has been driven <span className="text-emerald-600">67,543 km</span>.
              Whose car has been driven more?
            </h1>

            {/* Clean Visual Distance Comparison Bars */}
            <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-4 space-y-3 mb-6 text-left">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                  <span>Ravi&apos;s car</span>
                  <span className="text-blue-600">56,987 km</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-[76%] rounded-full bg-blue-500" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                  <span>Sheetal&apos;s car</span>
                  <span className="text-emerald-600">67,543 km</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-[92%] rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>

            <div className="mb-6">
              {renderBlankBox(
                q3Revealed,
                Q3_ANSWER,
                () => {
                  setQ3Revealed(true);
                  setMascot('dance');
                },
                true
              )}
            </div>

            <button
              type="button"
              onClick={() => setStage('q4')}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
            >
              <span>Next: Question 4 (Electric Bikes)</span>
              <ArrowRight size={16} />
            </button>
          </motion.div>
        )}

        {/* ========= STEP 4 & STEP 5: INTERACTIVE SORTERS (Q4 BIKES ASCENDING / Q5 TOWNS DESCENDING) ========= */}
        {isSortStage && (
          <motion.div
            key={`p22-${stage}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-4xl mx-auto flex flex-col gap-3.5"
          >
            {renderTopStepper()}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 border border-indigo-200 text-indigo-700 mb-1">
                  {stage === 'q4' ? <Bike size={13} /> : <Building2 size={13} />}
                  <span>
                    {stage === 'q4'
                      ? 'Ascending (Increasing) Order'
                      : 'Descending (Decreasing) Order'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {stage === 'q4' ? (
                    <>
                      Arrange the electric bike prices in{' '}
                      <span className="text-blue-600">ascending order</span>
                    </>
                  ) : (
                    <>
                      Arrange the town populations in{' '}
                      <span className="text-blue-600">descending order</span>
                    </>
                  )}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowClue((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    showClue
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <Lightbulb size={13} className="text-amber-500" />
                  <span>Clue</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoSort}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-emerald-700 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>Auto Sort</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSlots([null, null, null, null, null, null]);
                    setActiveChecked(false);
                    setActiveWon(false);
                    setMascot('curious');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {showClue && (
              <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium">
                {stage === 'q4'
                  ? 'Start with the smallest Ten-Thousands digit: 39,999 → 49,900 → 89,999 → then compare 90,000, 93,743, and 94,983!'
                  : 'Start with the largest population first: compare 66,540 vs 65,232 (66k > 65k), then 56,380 → 53,231 → 51,336 → 45,858!'}
              </div>
            )}

            {/* 6 PODIUM SLOTS */}
            <div className="rounded-3xl bg-white border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 px-1">
                <span>{stage === 'q4' ? 'Lowest Price (#1)' : 'Highest Population (#1)'}</span>
                <span>
                  {stage === 'q4' ? '→ Increasing Order →' : '→ Decreasing Order →'}
                </span>
                <span>{stage === 'q4' ? 'Highest Price (#6)' : 'Lowest Population (#6)'}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {activeSlots.map((itemId, idx) => {
                  const item = findItem(itemId);
                  const isCorrectHere = activeChecked && item?.id === activeSortExpected[idx].id;
                  const isWrongHere =
                    activeChecked && item !== null && item.id !== activeSortExpected[idx].id;
                  const isHovered = hoverSlot === idx;

                  return (
                    <div
                      key={idx}
                      data-no-tap="true"
                      ref={(el) => {
                        slotRefs.current[idx] = el;
                      }}
                      onPointerDown={(e) => {
                        if (!item || activeWon) return;
                        e.preventDefault();
                        setActiveDrag({
                          itemId: item.id,
                          sourceSlot: idx,
                          startX: e.clientX,
                          startY: e.clientY,
                          currentX: e.clientX,
                          currentY: e.clientY,
                          hasMoved: false,
                        });
                      }}
                      className={`h-28 rounded-2xl border-2 p-2 flex flex-col items-center justify-center transition-all touch-none ${
                        isCorrectHere
                          ? 'bg-emerald-50 border-emerald-500'
                          : isWrongHere
                          ? 'bg-rose-50 border-rose-400 cursor-grab'
                          : item
                          ? 'bg-blue-50/40 border-blue-300 cursor-grab active:cursor-grabbing'
                          : isHovered
                          ? 'bg-blue-50 border-blue-500 scale-105'
                          : 'bg-slate-50 border-dashed border-slate-300'
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 mb-0.5">#{idx + 1}</span>
                      {item ? (
                        <>
                          {stage === 'q4' ? (
                            <ElectricBikeGraphic color={item.accentHex} />
                          ) : (
                            <TownGraphic color={item.accentHex} value={item.value} />
                          )}
                          {item.title && (
                            <span className="text-[10px] font-bold text-slate-500">
                              {item.title}
                            </span>
                          )}
                          <span
                            className={`text-sm font-extrabold tabular-nums ${
                              isCorrectHere
                                ? 'text-emerald-800'
                                : isWrongHere
                                ? 'text-rose-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {item.label}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-slate-300">Drop here</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AVAILABLE ITEMS TRAY */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <GripHorizontal size={14} />
                  {stage === 'q4' ? 'Electric Bikes' : 'Towns'} ({trayItems.length} left — drag or tap)
                </span>
              </div>

              {trayItems.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {trayItems.map((item) => (
                    <div
                      key={item.id}
                      data-no-tap="true"
                      onPointerDown={(e) => {
                        if (activeWon) return;
                        e.preventDefault();
                        setActiveDrag({
                          itemId: item.id,
                          sourceSlot: null,
                          startX: e.clientX,
                          startY: e.clientY,
                          currentX: e.clientX,
                          currentY: e.clientY,
                          hasMoved: false,
                        });
                      }}
                      className="rounded-2xl border-2 border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/50 py-2.5 px-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-colors"
                    >
                      {stage === 'q4' ? (
                        <ElectricBikeGraphic color={item.accentHex} />
                      ) : (
                        <TownGraphic color={item.accentHex} value={item.value} />
                      )}
                      {item.title && (
                        <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                          {item.title}
                        </span>
                      )}
                      <span className={`text-sm font-extrabold tabular-nums ${item.colorClass}`}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                  {activeWon ? (
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 tabular-nums">
                      <CheckCircle2 size={18} className="shrink-0" />
                      <span>
                        {stage === 'q4'
                          ? 'Perfect! ₹39,999 < ₹49,900 < ₹89,999 < ₹90,000 < ₹93,743 < ₹94,983'
                          : 'Perfect! Town 6 (66,540) > Town 1 (65,232) > Town 3 (56,380) > Town 2 (53,231) > Town 4 (51,336) > Town 5 (45,858)'}
                      </span>
                    </div>
                  ) : activeChecked ? (
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-700">
                      <XCircle size={17} />
                      <span>Red boxes are out of order — tap or drag cards to swap!</span>
                    </div>
                  ) : (
                    <span className="text-sm font-medium text-slate-600">
                      All 6 placed! Click Check Order to verify:
                    </span>
                  )}

                  {!activeWon ? (
                    <button
                      type="button"
                      onClick={handleCheckSort}
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                    >
                      Check Order
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStage(stage === 'q4' ? 'q5' : 'complete')}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                    >
                      <span>{stage === 'q4' ? 'Next: Q5 Town Populations' : 'Finish'}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ========= SUMMARY ========= */}
        {stage === 'complete' && (
          <motion.div
            key="p22-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-3">
              Awesome! All <span className="text-emerald-600">5 Questions</span> Completed!
            </h1>

            <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left space-y-2 text-xs sm:text-sm text-slate-700 mb-6 tabular-nums">
              <div>
                <strong className="text-blue-700">Q4 Ascending Bikes:</strong> ₹39,999 → ₹49,900 →
                ₹89,999 → ₹90,000 → ₹93,743 → ₹94,983
              </div>
              <div>
                <strong className="text-indigo-700">Q5 Descending Towns:</strong> Town 6 (66,540) →
                Town 1 (65,232) → Town 3 (56,380) → Town 2 (53,231) → Town 4 (51,336) → Town 5
                (45,858)
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm cursor-pointer shadow-xs"
            >
              <RotateCcw size={15} />
              <span>Practice Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING DRAG GHOST */}
      {activeDrag && activeDrag.hasMoved && isSortStage && (() => {
        const item = findItem(activeDrag.itemId);
        if (!item) return null;
        return (
          <div
            style={{
              left: activeDrag.currentX,
              top: activeDrag.currentY,
              transform: 'translate(-50%, -50%) scale(1.06)',
            }}
            className="fixed z-50 pointer-events-none px-4 py-2.5 rounded-2xl bg-white border-2 border-blue-500 shadow-xl flex flex-col items-center"
          >
            {stage === 'q4' ? (
              <ElectricBikeGraphic color={item.accentHex} />
            ) : (
              <TownGraphic color={item.accentHex} value={item.value} />
            )}
            {item.title && <span className="text-[10px] font-bold text-slate-500">{item.title}</span>}
            <span className={`text-sm font-extrabold tabular-nums ${item.colorClass}`}>
              {item.label}
            </span>
          </div>
        );
      })()}
    </div>
  );
};
