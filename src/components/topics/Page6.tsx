import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  GripHorizontal,
  X,
  Play,
  Flag,
  Lightbulb,
  Eye,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page6Stage = 'intro' | 'play' | 'complete';
type BridgeAccent = 'rose' | 'emerald' | 'amber' | 'blue' | 'purple';

// Canonical reference dimensions that scale proportionally to fit any viewport with zero scroll
const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const formatNumber = (n: number) => n.toLocaleString('en-IN');

interface BridgeSlotDef {
  index: number;
  fixedValue: number | null; // null means blank editable plank
  expectedValue: number;
}

interface BridgeLevel {
  id: string;
  letter: string;
  label: string;
  title: string;
  ruleText: string;
  ruleHint: string;
  accent: BridgeAccent;
  slots: BridgeSlotDef[];
  trayNumbers: number[]; // pre-shuffled tiles in bottom tray
}

// Helper to build slots concisely from fixed & expected arrays
function makeSlots(expected: number[], fixedIndices: number[]): BridgeSlotDef[] {
  const fixedSet = new Set(fixedIndices);
  return expected.map((val, index) => ({
    index,
    fixedValue: fixedSet.has(index) ? val : null,
    expectedValue: val,
  }));
}

// All 9 NCERT Class 5 pattern chains (a) through (i) from the worksheet
const BRIDGE_LEVELS: BridgeLevel[] = [
  {
    id: 'bridge-a',
    letter: 'a',
    label: 'Bridge 1 of 9 · Pattern (a)',
    title: 'Complete the pattern to build the bridge',
    ruleText: '+111 each step',
    ruleHint: '456 → 567 → 678: every step adds 111!',
    accent: 'rose',
    slots: makeSlots([456, 567, 678, 789, 900, 1011, 1122], [0, 1, 2]),
    trayNumbers: [900, 1122, 890, 789, 1010, 1011],
  },
  {
    id: 'bridge-b',
    letter: 'b',
    label: 'Bridge 2 of 9 · Pattern (b)',
    title: 'Complete the pattern to build the bridge',
    ruleText: '+1,050 each step',
    ruleHint: 'Compare 3,150 and 4,200 — every step adds 1,050!',
    accent: 'emerald',
    slots: makeSlots([1050, 2100, 3150, 4200, 5250, 6300, 7350], [0, 2, 3]),
    trayNumbers: [6300, 2100, 5200, 7350, 2050, 5250],
  },
  {
    id: 'bridge-c',
    letter: 'c',
    label: 'Bridge 3 of 9 · Pattern (c)',
    title: 'Complete the pattern to build the bridge',
    ruleText: '+900 each step',
    ruleHint: '5,501 → 6,401 → 7,301: every step adds 900!',
    accent: 'amber',
    slots: makeSlots([5501, 6401, 7301, 8201, 9101, 10001, 10901], [0, 1, 2]),
    trayNumbers: [9101, 10901, 8301, 8201, 10101, 10001],
  },
  {
    id: 'bridge-d',
    letter: 'd',
    label: 'Bridge 4 of 9 · Pattern (d)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '+100 each step',
    ruleHint: '10,100 → 10,200 → 10,300: every step adds 100 (notice 10,900 near the end)!',
    accent: 'blue',
    slots: makeSlots(
      [10100, 10200, 10300, 10400, 10500, 10600, 10700, 10800, 10900, 11000],
      [0, 1, 2, 8]
    ),
    trayNumbers: [10600, 11000, 10400, 10800, 10500, 10700, 10950, 11100],
  },
  {
    id: 'bridge-e',
    letter: 'e',
    label: 'Bridge 5 of 9 · Pattern (e)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '+20 each step',
    ruleHint: '10,105 → 10,125: every step adds 20!',
    accent: 'emerald',
    slots: makeSlots(
      [10105, 10125, 10145, 10165, 10185, 10205, 10225, 10245, 10265, 10285],
      [0, 1]
    ),
    trayNumbers: [10205, 10145, 10265, 10185, 10245, 10165, 10285, 10225],
  },
  {
    id: 'bridge-f',
    letter: 'f',
    label: 'Bridge 6 of 9 · Pattern (f)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '+1 each step',
    ruleHint: '10,992 → 10,993: count forward by 1 (watch 10,999 roll over to 11,000)!',
    accent: 'purple',
    slots: makeSlots(
      [10992, 10993, 10994, 10995, 10996, 10997, 10998, 10999, 11000, 11001],
      [0, 1]
    ),
    trayNumbers: [10997, 10994, 11000, 10996, 10999, 10995, 11001, 10998],
  },
  {
    id: 'bridge-g',
    letter: 'g',
    label: 'Bridge 7 of 9 · Pattern (g)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '+2 each step',
    ruleHint: '10,794 → 10,796 → 10,798: skip-count forward by 2!',
    accent: 'rose',
    slots: makeSlots(
      [10794, 10796, 10798, 10800, 10802, 10804, 10806, 10808, 10810, 10812],
      [0, 1, 2]
    ),
    trayNumbers: [10804, 10800, 10810, 10802, 10808, 10806, 10812, 10814],
  },
  {
    id: 'bridge-h',
    letter: 'h',
    label: 'Bridge 8 of 9 · Pattern (h)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '−1,001 each step',
    ruleHint: '73,005 → 72,004: subtract 1,001 each step (notice 68,000 − 1,001 = 66,999)!',
    accent: 'blue',
    slots: makeSlots(
      [73005, 72004, 71003, 70002, 69001, 68000, 66999, 65998, 64997, 63996],
      [0, 1]
    ),
    trayNumbers: [69001, 71003, 65998, 70002, 66999, 63996, 68000, 64997],
  },
  {
    id: 'bridge-i',
    letter: 'i',
    label: 'Bridge 9 of 17 · Pattern (i)',
    title: 'Complete the 10-plank bridge pattern',
    ruleText: '+1,000 each step',
    ruleHint: '82,350 → 83,350: add 1,000 at every step!',
    accent: 'purple',
    slots: makeSlots(
      [82350, 83350, 84350, 85350, 86350, 87350, 88350, 89350, 90350, 91350],
      [0, 1]
    ),
    trayNumbers: [87350, 84350, 90350, 85350, 89350, 86350, 91350, 88350],
  },
  {
    id: 'bridge-j',
    letter: 'j',
    label: 'Bridge 10 of 17 · Pattern (j)',
    title: 'Fill the missing middle planks in the pattern',
    ruleText: '+50 each step',
    ruleHint: '2,100 → ? → 2,200: halfway between 2,100 and 2,200 is 2,150 (+50 each step)!',
    accent: 'emerald',
    slots: makeSlots([2100, 2150, 2200, 2250, 2300, 2350, 2400], [0, 2, 4, 6]),
    trayNumbers: [2250, 2125, 2350, 2150, 2275],
  },
  {
    id: 'bridge-k',
    letter: 'k',
    label: 'Bridge 11 of 17 · Pattern (k)',
    title: 'Fill the missing middle planks in the pattern',
    ruleText: '+250 each step',
    ruleHint: 'From 3,000 to 3,750 in 3 steps is +750 ÷ 3 = +250 each step!',
    accent: 'amber',
    slots: makeSlots([3000, 3250, 3500, 3750, 4000, 4250, 4500], [0, 3, 6]),
    trayNumbers: [4000, 3250, 4150, 3500, 3300, 4250],
  },
  {
    id: 'bridge-l',
    letter: 'l',
    label: 'Bridge 12 of 17 · Pattern (l)',
    title: 'Fill the missing start, middle & end planks',
    ruleText: '+1,000 each step',
    ruleHint: '13,400 → ? → 15,400 → ? → 17,400: add 1,000 each step (and subtract 1,000 for the first plank)!',
    accent: 'blue',
    slots: makeSlots([12400, 13400, 14400, 15400, 16400, 17400, 18400], [1, 3, 5]),
    trayNumbers: [16400, 12400, 18500, 14400, 18400, 14500],
  },
  {
    id: 'bridge-m',
    letter: 'm',
    label: 'Bridge 13 of 17 · Pattern (m)',
    title: 'Fill the 3-plank middle gaps in the pattern',
    ruleText: '+500 each step',
    ruleHint: '20,500 to 22,500 in 4 steps = +2,000 ÷ 4 = +500 each step!',
    accent: 'rose',
    slots: makeSlots(
      [20500, 21000, 21500, 22000, 22500, 23000, 23500, 24000],
      [0, 4, 7]
    ),
    trayNumbers: [23000, 21500, 21000, 23500, 21800, 22000],
  },
  {
    id: 'bridge-n',
    letter: 'n',
    label: 'Bridge 14 of 17 · Pattern (n)',
    title: 'Count backwards and fill the middle planks',
    ruleText: '−100 each step',
    ruleHint: '40,300 → ? → 40,100: subtract 100 each step (watch 40,000 − 100 = 39,900)!',
    accent: 'purple',
    slots: makeSlots(
      [40300, 40200, 40100, 40000, 39900, 39800, 39700, 39600],
      [0, 2, 5, 7]
    ),
    trayNumbers: [39900, 40200, 39950, 39700, 40000, 40050],
  },
  {
    id: 'bridge-o',
    letter: 'o',
    label: 'Bridge 15 of 17 · Pattern (o)',
    title: 'Fill the missing middle & end planks',
    ruleText: '+2,000 each step',
    ruleHint: '51,000 to 57,000 in 3 steps is +6,000 ÷ 3 = +2,000 each step!',
    accent: 'emerald',
    slots: makeSlots(
      [51000, 53000, 55000, 57000, 59000, 61000, 63000, 65000, 67000],
      [0, 3, 6]
    ),
    trayNumbers: [61000, 53000, 65000, 54000, 59000, 67000, 55000, 66000],
  },
  {
    id: 'bridge-p',
    letter: 'p',
    label: 'Bridge 16 of 17 · Pattern (p)',
    title: 'Bridge the wide middle gaps (+25 pattern)',
    ruleText: '+25 each step',
    ruleHint: '15,025 to 15,125 in 4 steps = +100 ÷ 4 = +25 each step!',
    accent: 'amber',
    slots: makeSlots(
      [15025, 15050, 15075, 15100, 15125, 15150, 15175, 15200, 15225],
      [0, 4, 8]
    ),
    trayNumbers: [15150, 15050, 15175, 15060, 15100, 15200, 15075, 15160],
  },
  {
    id: 'bridge-q',
    letter: 'q',
    label: 'Bridge 17 of 17 · Pattern (q)',
    title: 'Complete all start, middle & end planks',
    ruleText: '−500 each step',
    ruleHint: '94,000 → ? → 93,000: subtract 500 each step (and add 500 going left before 94,000)!',
    accent: 'blue',
    slots: makeSlots(
      [95000, 94500, 94000, 93500, 93000, 92500, 92000, 91500, 91000, 90500],
      [2, 4, 7]
    ),
    trayNumbers: [92000, 94500, 91000, 93500, 95000, 93250, 90500, 92500],
  },
];

const FIXED_PLANK_THEMES: Record<BridgeAccent, string> = {
  rose: 'bg-rose-50 border-rose-300 border-b-rose-400 text-slate-900',
  emerald: 'bg-emerald-50 border-emerald-300 border-b-emerald-400 text-slate-900',
  amber: 'bg-amber-50 border-amber-300 border-b-amber-400 text-slate-900',
  blue: 'bg-sky-50 border-sky-300 border-b-sky-400 text-slate-900',
  purple: 'bg-purple-50 border-purple-300 border-b-purple-400 text-slate-900',
};

interface DragOrigin {
  source: 'tray' | 'slot';
  slotIndex?: number;
  value: number;
}

interface ActiveDrag extends DragOrigin {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

// Bridge deck bounds inside the 992px-wide scene container
const DECK_LEFT = 96;
const DECK_RIGHT = 896;
const DECK_WIDTH = DECK_RIGHT - DECK_LEFT; // 800px
const SEZY_WIDTH = 68;
const SEZY_LEFT_X = 14;
const SEZY_RIGHT_X = 910;

export const Page6: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page6Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [levelIdx, setLevelIdx] = useState<number>(0);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selectedOrigin, setSelectedOrigin] = useState<DragOrigin | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'tray' | number | null>(null);

  // Crossing & sky-ribbon state
  const [walkState, setWalkState] = useState<'idle' | 'crossing' | 'failed' | 'crossed'>('idle');
  // -1 = left bank, 0..(N-1) = plank index, N = right bank
  const [sezyStep, setSezyStep] = useState<number>(-1);
  const [wrongSlotIndices, setWrongSlotIndices] = useState<number[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const slotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const trayRef = useRef<HTMLDivElement | null>(null);
  const walkTimersRef = useRef<number[]>([]);

  const currentLevel = BRIDGE_LEVELS[levelIdx];
  const slotCount = currentLevel.slots.length;
  const isLongBridge = slotCount > 7;
  const plankWidth = isLongBridge ? 69 : 98;

  // Exact center X of each plank in the 992px scene (used for suspender ropes, struts, and Sezy)
  const plankCenters = currentLevel.slots.map((_, i) =>
    DECK_LEFT + plankWidth / 2 + i * ((DECK_WIDTH - plankWidth) / (slotCount - 1))
  );

  const clearWalkTimers = useCallback(() => {
    walkTimersRef.current.forEach((id) => window.clearTimeout(id));
    walkTimersRef.current = [];
  }, []);

  // Hide corner MascotCompanion so only Page 6's bridge Sezy renders
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearWalkTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearWalkTimers]);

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

  // Teacher Mode "Reveal Answers" toggle shows the Answer ribbon (without overriding student planks)
  useEffect(() => {
    if (!revealAnswers) return;
    if (stage === 'play') {
      setShowHint(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage, currentLevel]);

  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-6');
    }
  }, [stage, markCompleted]);

  const placedValuesSet = new Set(Object.values(placed));
  const availableTrayNumbers = currentLevel.trayNumbers.filter((n) => !placedValuesSet.has(n));
  const blankSlots = currentLevel.slots.filter((s) => s.fixedValue === null);
  const allBlanksFilled = blankSlots.every((s) => placed[s.index] !== undefined);
  const answerSequenceText = blankSlots.map((s) => formatNumber(s.expectedValue)).join(' , ');

  // Core state mutation for moving / placing / swapping / removing tiles
  const applyMove = useCallback(
    (origin: DragOrigin, destination: 'tray' | number) => {
      if (walkState === 'crossing' || walkState === 'crossed') return;

      setWrongSlotIndices([]);
      setFeedbackMsg('');
      if (walkState === 'failed') {
        setWalkState('idle');
        setSezyStep(-1);
      }

      if (destination === 'tray') {
        if (origin.source === 'slot' && origin.slotIndex !== undefined) {
          setPlaced((prev) => {
            const next = { ...prev };
            delete next[origin.slotIndex!];
            return next;
          });
        }
        return;
      }

      const targetSlotDef = currentLevel.slots[destination];
      if (!targetSlotDef || targetSlotDef.fixedValue !== null) return;

      if (origin.source === 'tray') {
        setPlaced((prev) => ({
          ...prev,
          [destination]: origin.value,
        }));
      } else if (origin.source === 'slot' && origin.slotIndex !== undefined) {
        if (origin.slotIndex === destination) return;
        setPlaced((prev) => {
          const next = { ...prev };
          const existingAtTarget = prev[destination];
          next[destination] = origin.value;
          if (existingAtTarget !== undefined) {
            next[origin.slotIndex!] = existingAtTarget;
          } else {
            delete next[origin.slotIndex!];
          }
          return next;
        });
      }
    },
    [currentLevel, walkState]
  );

  // Hit-test viewport pointer coordinates against blank slots and tray
  const hitTestTarget = useCallback(
    (clientX: number, clientY: number): 'tray' | number | null => {
      const pad = isLongBridge ? 6 : 12;
      for (const slot of currentLevel.slots) {
        if (slot.fixedValue !== null) continue;
        const el = slotRefs.current[slot.index];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          return slot.index;
        }
      }

      const trayEl = trayRef.current;
      if (trayEl) {
        const rect = trayEl.getBoundingClientRect();
        if (
          clientX >= rect.left - 8 &&
          clientX <= rect.right + 8 &&
          clientY >= rect.top - 8 &&
          clientY <= rect.bottom + 8
        ) {
          return 'tray';
        }
      }

      return null;
    },
    [currentLevel, isLongBridge]
  );

  // Global pointermove & pointerup listeners during an active drag
  useEffect(() => {
    if (!activeDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      const moved = activeDrag.hasMoved || Math.hypot(dx, dy) > 6;

      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved: moved,
            }
          : null
      );

      if (moved) {
        setHoverTarget(hitTestTarget(e.clientX, e.clientY));
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (activeDrag.hasMoved) {
        const target = hitTestTarget(e.clientX, e.clientY);
        if (typeof target === 'number') {
          applyMove(activeDrag, target);
        } else if (target === 'tray' || activeDrag.source === 'slot') {
          applyMove(activeDrag, 'tray');
        }
        setSelectedOrigin(null);
      } else {
        // Short click/tap without dragging -> tap-to-select / tap-to-swap
        if (!selectedOrigin) {
          setSelectedOrigin({
            source: activeDrag.source,
            slotIndex: activeDrag.slotIndex,
            value: activeDrag.value,
          });
        } else if (
          selectedOrigin.source === activeDrag.source &&
          selectedOrigin.slotIndex === activeDrag.slotIndex &&
          selectedOrigin.value === activeDrag.value
        ) {
          setSelectedOrigin(null);
        } else if (activeDrag.source === 'slot' && activeDrag.slotIndex !== undefined) {
          applyMove(selectedOrigin, activeDrag.slotIndex);
          setSelectedOrigin(null);
        } else {
          setSelectedOrigin({
            source: activeDrag.source,
            slotIndex: activeDrag.slotIndex,
            value: activeDrag.value,
          });
        }
      }

      setActiveDrag(null);
      setHoverTarget(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeDrag, hitTestTarget, applyMove, selectedOrigin]);

  const startDrag = (e: React.PointerEvent, origin: DragOrigin) => {
    if (walkState === 'crossing' || walkState === 'crossed') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    setActiveDrag({
      ...origin,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
  };

  const handleEmptySlotClick = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (walkState === 'crossing' || walkState === 'crossed') return;
    if (!selectedOrigin) return;
    applyMove(selectedOrigin, slotIndex);
    setSelectedOrigin(null);
  };

  const handleTrayAreaClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (walkState === 'crossing' || walkState === 'crossed') return;
    if (selectedOrigin && selectedOrigin.source === 'slot') {
      applyMove(selectedOrigin, 'tray');
      setSelectedOrigin(null);
    }
  };

  const handleRemoveFromSlot = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (walkState === 'crossing' || walkState === 'crossed') return;
    setSelectedOrigin(null);
    applyMove({ source: 'slot', slotIndex, value: placed[slotIndex] }, 'tray');
  };

  // Run Sezy's bridge crossing animation and validate the number chain
  const handleStartCrossing = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!allBlanksFilled || walkState === 'crossing' || walkState === 'crossed') return;

    clearWalkTimers();
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setWalkState('crossing');

    const wrongSlots = currentLevel.slots
      .filter((s) => s.fixedValue === null && placed[s.index] !== s.expectedValue)
      .map((s) => s.index);

    if (wrongSlots.length === 0) {
      const stepDelay = isLongBridge ? 190 : 240;
      for (let step = 0; step <= slotCount; step++) {
        const timerId = window.setTimeout(() => {
          setSezyStep(step);
          if (step === slotCount) {
            setWalkState('crossed');
            setFeedbackMsg(`Awesome! Sezy crossed Bridge (${currentLevel.letter})! (${currentLevel.ruleText})`);
          }
        }, step * stepDelay + 60);
        walkTimersRef.current.push(timerId);
      }
    } else {
      const firstWrong = wrongSlots[0];
      const stepDelay = isLongBridge ? 175 : 210;
      for (let step = 0; step <= firstWrong; step++) {
        const timerId = window.setTimeout(() => {
          setSezyStep(step);
          if (step === firstWrong) {
            setWrongSlotIndices(wrongSlots);
            setWalkState('failed');
            setFeedbackMsg(
              wrongSlots.length === 1
                ? 'That red plank wobbles! Drag it out or swap it to fix the pattern.'
                : `${wrongSlots.length} red planks wobble! Drag them out or swap them to fix the pattern.`
            );
            const returnTimer = window.setTimeout(() => {
              setSezyStep(-1);
            }, 650);
            walkTimersRef.current.push(returnTimer);
          }
        }, step * stepDelay + 60);
        walkTimersRef.current.push(timerId);
      }
    }
  };

  const handleResetBridge = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearWalkTimers();
    setPlaced({});
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setWalkState('idle');
    setSezyStep(-1);
  };

  const selectBridgeLevel = (targetIdx: number) => {
    clearWalkTimers();
    slotRefs.current = {};
    setLevelIdx(targetIdx);
    setPlaced({});
    setSelectedOrigin(null);
    setWrongSlotIndices([]);
    setFeedbackMsg('');
    setShowHint(false);
    setShowAnswer(false);
    setWalkState('idle');
    setSezyStep(-1);
  };

  const handleNextBridge = () => {
    if (levelIdx < BRIDGE_LEVELS.length - 1) {
      selectBridgeLevel(levelIdx + 1);
    } else {
      clearWalkTimers();
      setStage('complete');
    }
  };

  const handleReplayAll = () => {
    selectBridgeLevel(0);
    setStage('intro');
  };

  // Tap anywhere on intro or open sky background during play to advance/skip
  const handleStageTap = () => {
    if (stage === 'intro') {
      setStage('play');
    } else if (stage === 'play') {
      handleNextBridge();
    } else if (stage === 'complete') {
      nextTopic();
    }
  };

  const handleStageBack = () => {
    if (stage === 'complete') {
      setStage('play');
    } else if (stage === 'play') {
      if (levelIdx > 0) {
        selectBridgeLevel(levelIdx - 1);
      } else {
        clearWalkTimers();
        setStage('intro');
      }
    } else if (stage === 'intro') {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleStageTap, handleStageBack);

  const sezyX =
    sezyStep < 0
      ? SEZY_LEFT_X
      : sezyStep >= slotCount
      ? SEZY_RIGHT_X
      : plankCenters[sezyStep] - SEZY_WIDTH / 2;

  const sezyMood: MascotMood =
    walkState === 'crossed'
      ? 'dance'
      : walkState === 'failed'
      ? 'sad'
      : walkState === 'crossing' || allBlanksFilled
      ? 'happy'
      : 'curious';

  const fixedPlankTheme = FIXED_PLANK_THEMES[currentLevel.accent];

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#F4FAFF] ${
        stage !== 'complete' ? 'cursor-pointer' : ''
      }`}
    >
      {/* FULL-BLEED SKY, CLOUDS & DISTANT HILLS WORLD BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-12 right-16 w-48 h-48 rounded-full bg-amber-100/70 blur-2xl" />

        {/* Layered Daylight Clouds */}
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="xMidYMin slice"
          className="absolute top-0 left-0 w-full h-[46%]"
        >
          <g fill="#FFFFFF" fillOpacity="0.88">
            <rect x="90" y="54" width="110" height="28" rx="14" />
            <circle cx="126" cy="54" r="22" />
            <circle cx="158" cy="48" r="26" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.72">
            <rect x="470" y="34" width="90" height="22" rx="11" />
            <circle cx="502" cy="34" r="18" />
            <circle cx="528" cy="30" r="20" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.86">
            <rect x="1140" y="62" width="128" height="30" rx="15" />
            <circle cx="1178" cy="60" r="24" />
            <circle cx="1216" cy="54" r="28" />
          </g>
        </svg>

        {/* Distant Soft Horizon Hills (+ River on Intro/Complete; Play renders river aligned with cliffs) */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-[58%]"
        >
          <path
            d="M 0 125 Q 240 52 490 112 T 1020 104 T 1440 120 L 1440 240 L 0 240 Z"
            fill="#BBF7D0"
            fillOpacity="0.6"
          />
          <path
            d="M 0 156 Q 320 98 660 148 T 1260 134 L 1440 152 L 1440 250 L 0 250 Z"
            fill="#86EFAC"
            fillOpacity="0.52"
          />
          {stage !== 'play' && (
            <>
              <rect x="0" y="210" width="1440" height="210" fill="#7DD3FC" fillOpacity="0.56" />
              <rect x="0" y="256" width="1440" height="164" fill="#38BDF8" fillOpacity="0.34" />
              <path
                d="M 110 246 Q 155 238 200 246 T 290 246 T 380 246"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />
              <path
                d="M 960 252 Q 1005 244 1050 252 T 1140 252 T 1230 252"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeOpacity="0.6"
              />
            </>
          )}
        </svg>
      </div>

      <AnimatePresence mode="wait">
        {/* STAGE 1: SEZY BRIDGE INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="bridge-intro"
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
              Help Sezy cross the{' '}
              <span className="text-blue-600">Number Bridge</span>!
            </h1>

            <p className="text-base sm:text-xl text-slate-700 max-w-xl">
              Drag missing numbers from the tray to complete all {BRIDGE_LEVELS.length} bridge patterns, then watch Sezy walk safely to the other side.
            </p>
          </motion.div>
        )}

        {/* STAGE 2: OPEN-SKY INTERACTIVE NUMBER BRIDGE GAME */}
        {stage === 'play' && (
          <motion.div
            key={`bridge-level-${currentLevel.id}`}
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
              className="absolute top-0 left-0 flex flex-col justify-between px-6 py-3"
            >
              {/* TOP FLOATING SKY HUD */}
              <div className="relative z-30 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2.5 mb-0.5">
                    <p className="text-sm font-semibold text-blue-700">
                      Bridge {levelIdx + 1} of {BRIDGE_LEVELS.length} · Pattern ({currentLevel.letter})
                    </p>
                    {/* Compact Bridge Selector (a–q) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 cursor-default"
                    >
                      {BRIDGE_LEVELS.map((lvl, idx) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectBridgeLevel(idx);
                          }}
                          className={`w-5 h-5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            idx === levelIdx
                              ? 'bg-blue-600 text-white'
                              : 'bg-white/80 hover:bg-white text-slate-600 border border-sky-200'
                          }`}
                          title={`Jump to Pattern (${lvl.letter})`}
                        >
                          {lvl.letter}
                        </button>
                      ))}
                    </div>
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                    {currentLevel.title}
                  </h1>
                </div>

                {/* Pattern Clue, Answer (shows numbers in sky ribbon like Clue) & Clear Actions */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 cursor-default pt-0.5"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHint((prev) => {
                        const next = !prev;
                        if (next) setShowAnswer(false);
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showHint
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                    }`}
                  >
                    <Lightbulb size={14} />
                    <span>{showHint ? 'Hide Clue' : 'Pattern Clue'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAnswer((prev) => {
                        const next = !prev;
                        if (next) setShowHint(false);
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

                  {Object.keys(placed).length > 0 && walkState !== 'crossed' && (
                    <button
                      type="button"
                      onClick={handleResetBridge}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-sky-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* MIDDLE OPEN-AIR ARCHITECTURAL BRIDGE OVER RIVER (EXACT 992×320 COORDINATE SPACE) */}
              <div className="relative h-[320px] shrink-0 w-full">
                {/* Floating Sky Ribbon: Pattern Clue OR Answer Numbers (never auto-fills planks) */}
                <AnimatePresence mode="wait">
                  {showHint && (
                    <motion.div
                      key="sky-clue"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-1 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs font-semibold whitespace-nowrap cursor-default"
                    >
                      {currentLevel.ruleHint}
                    </motion.div>
                  )}

                  {showAnswer && (
                    <motion.div
                      key="sky-answer"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-1 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-emerald-50/95 border border-emerald-300 text-emerald-950 text-xs font-semibold whitespace-nowrap tabular-nums cursor-default"
                    >
                      Answer ({currentLevel.ruleText}):{' '}
                      <span className="font-bold text-emerald-800">{answerSequenceText}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Crisp Architectural Suspension Bridge, River & Edge-to-Edge Grassy Cliffs SVG */}
                <svg
                  viewBox="0 0 992 320"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  {/* Wooden Suspension Towers on Left & Right Cliffs */}
                  <g>
                    <rect x="76" y="64" width="14" height="162" rx="4" fill="#78350F" />
                    <rect x="80" y="64" width="4" height="162" fill="#B45309" opacity="0.5" />
                    <rect x="70" y="58" width="26" height="10" rx="3" fill="#92400E" />
                  </g>
                  <g>
                    <rect x="902" y="64" width="14" height="162" rx="4" fill="#78350F" />
                    <rect x="906" y="64" width="4" height="162" fill="#B45309" opacity="0.5" />
                    <rect x="896" y="58" width="26" height="10" rx="3" fill="#92400E" />
                  </g>

                  {/* Twin Sweeping Suspension Cables */}
                  <path
                    d="M 83 72 Q 496 158 909 72"
                    fill="none"
                    stroke="#92400E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.72"
                  />
                  <path
                    d="M 83 84 Q 496 168 909 84"
                    fill="none"
                    stroke="#B45309"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.4"
                  />

                  {/* Dynamic Vertical Suspender Ropes Connecting Cable Exactly to Every Plank */}
                  {plankCenters.map((cx, i) => {
                    const t = (cx - 83) / (909 - 83);
                    const cableY = 72 + 172 * t * (1 - t);
                    return (
                      <line
                        key={i}
                        x1={cx}
                        y1={cableY}
                        x2={cx}
                        y2={166}
                        stroke="#92400E"
                        strokeWidth="1.5"
                        strokeOpacity="0.34"
                      />
                    );
                  })}

                  {/* Main Structural Wooden Deck Beam Supporting All Planks */}
                  <rect x="82" y="220" width="828" height="16" rx="5" fill="#78350F" />
                  <rect x="82" y="220" width="828" height="5" rx="2" fill="#B45309" opacity="0.85" />
                  {/* Dynamic Deck Truss Struts */}
                  {plankCenters.map((cx, i) => (
                    <rect
                      key={i}
                      x={cx - 3}
                      y="234"
                      width="6"
                      height="14"
                      rx="2"
                      fill="#78350F"
                      opacity="0.7"
                    />
                  ))}

                  {/* Full-Bleed River Water Flowing Directly Beneath the Bridge & Extending Edge-to-Edge */}
                  <g>
                    <rect x="-1800" y="262" width="4600" height="720" fill="#7DD3FC" />
                    <rect x="-1800" y="302" width="4600" height="680" fill="#38BDF8" opacity="0.48" />
                    <rect x="110" y="274" width="772" height="8" rx="4" fill="#0369A1" opacity="0.16" />
                    <path
                      d="M 160 296 Q 200 290 240 296 T 320 296 T 400 296"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeOpacity="0.65"
                    />
                    <path
                      d="M 580 292 Q 620 286 660 292 T 740 292 T 820 292"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeOpacity="0.6"
                    />
                    <path
                      d="M 350 326 Q 395 320 440 326 T 530 326 T 620 326"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeOpacity="0.45"
                    />
                  </g>

                  {/* Left Cliff Bank (Grass + Soil Connected Seamlessly to Left Edge) */}
                  <g>
                    <path
                      d="M -1800 184 L 82 184 Q 94 184 94 202 L 94 308 Q 94 318 80 318 L -1800 318 Z"
                      fill="#8B5324"
                    />
                    <rect x="-1800" y="266" width="1894" height="52" rx="6" fill="#78350F" opacity="0.45" />
                    <path
                      d="M -1800 184 L 82 184 Q 94 184 94 202 L 94 224 Q 70 232 44 225 Q 16 218 -14 226 Q -55 232 -110 224 L -1800 224 Z"
                      fill="#22C55E"
                    />
                    <path
                      d="M -1800 184 L 82 184 Q 94 184 94 198 L 94 201 L -1800 201 Z"
                      fill="#16A34A"
                      opacity="0.34"
                    />
                    <path
                      d="M -1800 316 L 86 316 Q 98 316 102 312"
                      fill="none"
                      stroke="#E0F2FE"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeOpacity="0.8"
                    />
                  </g>

                  {/* Right Cliff Bank (Grass + Soil Connected Seamlessly to Right Edge) */}
                  <g>
                    <path
                      d="M 910 184 L 2800 184 L 2800 318 L 912 318 Q 898 318 898 308 L 898 202 Q 898 184 910 184 Z"
                      fill="#8B5324"
                    />
                    <rect x="898" y="266" width="1902" height="52" rx="6" fill="#78350F" opacity="0.45" />
                    <path
                      d="M 910 184 L 2800 184 L 2800 224 L 1100 224 Q 1040 232 990 225 Q 948 218 922 226 Q 908 230 898 224 L 898 202 Q 898 184 910 184 Z"
                      fill="#22C55E"
                    />
                    <path
                      d="M 910 184 L 2800 184 L 2800 201 L 898 201 L 898 198 Q 898 184 910 184 Z"
                      fill="#16A34A"
                      opacity="0.34"
                    />
                    <path
                      d="M 890 312 Q 894 316 906 316 L 2800 316"
                      fill="none"
                      stroke="#E0F2FE"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeOpacity="0.8"
                    />
                  </g>
                </svg>

                {/* Start & Finish Bank Labels */}
                <div className="pointer-events-none absolute left-2 top-[238px] text-xs font-semibold text-amber-100">
                  Start
                </div>
                <div className="pointer-events-none absolute right-2 top-[238px] text-xs font-semibold text-amber-100">
                  Finish
                </div>

                {/* Goal Flag on Right Cliff */}
                <div className="pointer-events-none absolute right-3 top-[134px] z-10 flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center shadow-xs transition-colors ${
                      walkState === 'crossed'
                        ? 'bg-amber-300 border-amber-500 text-amber-950'
                        : 'bg-white border-emerald-500 text-emerald-700'
                    }`}
                  >
                    <Flag size={16} />
                  </div>
                  <div className="w-1 h-5 bg-emerald-800 rounded-b-sm" />
                </div>

                {/* Animated Sezy Walking Across the Bridge */}
                <motion.div
                  animate={{
                    x: sezyX,
                    y:
                      walkState === 'crossing'
                        ? [-12, -26, -12]
                        : sezyStep >= 0 && sezyStep < slotCount
                        ? -12
                        : 0,
                  }}
                  transition={{
                    x: { type: 'spring', stiffness: 220, damping: 24 },
                    y: { duration: 0.2, ease: 'easeOut' },
                  }}
                  className="pointer-events-none absolute top-[110px] left-0 z-20"
                >
                  <Mascot3D mood={sezyMood} width={SEZY_WIDTH} height={74} />
                </motion.div>

                {/* DYNAMIC 7-PLANK OR 10-PLANK NUMBER PATTERN CHAIN SEATED ON THE BRIDGE DECK */}
                <div
                  onClick={(e) => {
                    if (walkState !== 'crossed') e.stopPropagation();
                  }}
                  style={{ left: DECK_LEFT, width: DECK_WIDTH }}
                  className="absolute top-[164px] z-20 flex items-center justify-between cursor-default"
                >
                  {currentLevel.slots.map((slot, idx) => {
                    const isFixed = slot.fixedValue !== null;
                    const placedVal = placed[slot.index];
                    const isOccupied = !isFixed && placedVal !== undefined;
                    const isWrong = wrongSlotIndices.includes(slot.index);
                    const isStepped =
                      walkState === 'crossed' || (walkState === 'crossing' && sezyStep >= idx);
                    const isHoveredDrop = hoverTarget === slot.index && activeDrag?.hasMoved;
                    const isBeingDragged =
                      activeDrag?.hasMoved &&
                      activeDrag.source === 'slot' &&
                      activeDrag.slotIndex === slot.index;
                    const isSelected =
                      selectedOrigin?.source === 'slot' &&
                      selectedOrigin.slotIndex === slot.index;

                    return (
                      <React.Fragment key={slot.index}>
                        <motion.div
                          ref={(el) => {
                            slotRefs.current[slot.index] = el;
                          }}
                          animate={isWrong ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                          transition={{ duration: 0.34 }}
                          onClick={(e) => {
                            if (!isFixed && !isOccupied) {
                              handleEmptySlotClick(e, slot.index);
                            }
                          }}
                          style={{ width: plankWidth }}
                          className={`relative h-[60px] shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                            isFixed
                              ? isStepped
                                ? 'bg-emerald-50 border-2 border-emerald-500 border-b-4 border-b-emerald-600 text-emerald-900 shadow-xs'
                                : `border-2 border-b-4 shadow-xs ${fixedPlankTheme}`
                              : isWrong
                              ? 'bg-rose-50 border-2 border-rose-500 border-b-4 border-b-rose-600 text-rose-700 shadow-xs'
                              : isStepped
                              ? 'bg-emerald-50 border-2 border-emerald-500 border-b-4 border-b-emerald-600 text-emerald-900 shadow-xs'
                              : isHoveredDrop
                              ? 'bg-blue-100/90 border-2 border-dashed border-blue-600 ring-2 ring-blue-300'
                              : isOccupied
                              ? isSelected
                                ? 'bg-indigo-50 border-2 border-indigo-500 border-b-4 border-b-indigo-600 ring-2 ring-indigo-300 text-indigo-900 shadow-xs'
                                : 'bg-white border-2 border-blue-400 border-b-4 border-b-blue-600 hover:border-blue-500 hover:bg-blue-50/40 text-blue-950 shadow-xs'
                              : selectedOrigin
                              ? 'bg-white/75 border-2 border-dashed border-blue-500 cursor-pointer'
                              : 'bg-sky-50/80 hover:bg-white/95 border-2 border-dashed border-amber-700/45 hover:border-blue-500'
                          }`}
                        >
                          {isFixed ? (
                            <span
                              className={`font-bold tabular-nums tracking-tight ${
                                isLongBridge ? 'text-[15px]' : 'text-xl'
                              }`}
                            >
                              {formatNumber(slot.fixedValue!)}
                            </span>
                          ) : isOccupied ? (
                            <div
                              onPointerDown={(e) =>
                                startDrag(e, {
                                  source: 'slot',
                                  slotIndex: slot.index,
                                  value: placedVal,
                                })
                              }
                              style={{ touchAction: 'none' }}
                              className={`w-full h-full flex flex-col items-center justify-center rounded-lg ${
                                walkState === 'crossing' || walkState === 'crossed'
                                  ? 'cursor-default'
                                  : 'cursor-grab active:cursor-grabbing'
                              } ${isBeingDragged ? 'opacity-25' : 'opacity-100'}`}
                            >
                              <span
                                className={`font-bold tabular-nums leading-none tracking-tight ${
                                  isLongBridge ? 'text-[15px]' : 'text-xl'
                                }`}
                              >
                                {formatNumber(placedVal)}
                              </span>
                              {walkState !== 'crossing' && walkState !== 'crossed' && (
                                <GripHorizontal
                                  size={isLongBridge ? 11 : 12}
                                  className="text-blue-400/80 mt-1"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          ) : (
                            <span
                              className={`font-semibold ${
                                isLongBridge ? 'text-xs' : 'text-sm'
                              } ${isHoveredDrop ? 'text-blue-700' : 'text-amber-900/50'}`}
                            >
                              {isHoveredDrop ? 'Drop' : '?'}
                            </span>
                          )}

                          {/* Quick Return-to-Tray Corner Button */}
                          {isOccupied &&
                            walkState !== 'crossing' &&
                            walkState !== 'crossed' &&
                            !isBeingDragged && (
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => handleRemoveFromSlot(e, slot.index)}
                                aria-label={`Remove ${formatNumber(placedVal)} from bridge`}
                                title="Return to tray"
                                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-400 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <X size={10} />
                              </button>
                            )}
                        </motion.div>

                        {/* Chain Arrow Connector */}
                        {idx < slotCount - 1 && (
                          <div
                            className={`rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              isLongBridge ? 'w-[12px] h-[12px]' : 'w-[18px] h-[18px]'
                            } ${
                              isStepped
                                ? 'bg-emerald-500 text-white'
                                : 'bg-white/90 text-amber-900 border border-amber-900/20'
                            }`}
                          >
                            <ArrowRight
                              size={isLongBridge ? 8 : 11}
                              strokeWidth={2.75}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* BOTTOM FLOATING NUMBER TRAY DOCK */}
              <div
                ref={trayRef}
                onClick={handleTrayAreaClick}
                className={`relative z-30 shrink-0 rounded-2xl border-2 px-5 py-3.5 shadow-sm transition-colors cursor-default ${
                  hoverTarget === 'tray' && activeDrag?.source === 'slot'
                    ? 'bg-blue-50/95 border-blue-400 border-dashed'
                    : 'bg-white/95 border-sky-200/90'
                }`}
              >
                {/* Tray Header + Live Feedback + Let Sezy Cross CTA */}
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <AnimatePresence mode="wait">
                      {walkState === 'failed' && feedbackMsg ? (
                        <motion.div
                          key="bridge-fail"
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="alert"
                          className="inline-flex items-center gap-2 text-rose-700 font-semibold text-sm"
                        >
                          <XCircle size={17} className="shrink-0" />
                          <span>{feedbackMsg}</span>
                        </motion.div>
                      ) : walkState === 'crossed' ? (
                        <motion.div
                          key="bridge-win"
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          role="status"
                          className="inline-flex items-center gap-2 text-emerald-700 font-bold text-sm"
                        >
                          <CheckCircle2 size={17} className="shrink-0" />
                          <span>{feedbackMsg}</span>
                        </motion.div>
                      ) : walkState === 'crossing' ? (
                        <motion.p
                          key="bridge-walking"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-semibold text-blue-700"
                        >
                          Sezy is walking across your bridge...
                        </motion.p>
                      ) : (
                        <motion.div
                          key="bridge-tip"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3"
                        >
                          <span className="text-sm font-semibold text-slate-800">
                            Number Tray
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            Drag planks onto the bridge · drag placed planks to swap or remove ({Object.keys(placed).length}/{blankSlots.length} filled)
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Primary Action Button */}
                  <div className="shrink-0">
                    {walkState === 'crossed' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNextBridge();
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>
                          {levelIdx < BRIDGE_LEVELS.length - 1
                            ? `Next: Bridge (${BRIDGE_LEVELS[levelIdx + 1].letter})`
                            : 'Finish'}
                        </span>
                        <ArrowRight size={15} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!allBlanksFilled || walkState === 'crossing'}
                        onClick={handleStartCrossing}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Play size={14} />
                        <span>Let Sezy Cross</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Draggable Number Plank Tiles (adapts cleanly for 6 or 8 tiles in a single crisp row) */}
                <div
                  className={`min-h-[58px] flex flex-wrap items-center justify-center ${
                    currentLevel.trayNumbers.length > 6 ? 'gap-2.5' : 'gap-3'
                  }`}
                >
                  {availableTrayNumbers.map((num) => {
                    const isDraggingThis =
                      activeDrag?.hasMoved &&
                      activeDrag.source === 'tray' &&
                      activeDrag.value === num;
                    const isSelectedThis =
                      selectedOrigin?.source === 'tray' &&
                      selectedOrigin.value === num;

                    return (
                      <div
                        key={num}
                        onPointerDown={(e) =>
                          startDrag(e, { source: 'tray', value: num })
                        }
                        style={{ touchAction: 'none' }}
                        className={`${
                          currentLevel.trayNumbers.length > 6
                            ? 'min-w-[100px] px-3 py-2.5 text-base'
                            : 'min-w-[108px] px-4 py-3 text-xl'
                        } rounded-xl border-2 border-b-4 flex items-center justify-center gap-1.5 font-bold tabular-nums transition-colors ${
                          walkState === 'crossing' || walkState === 'crossed'
                            ? 'bg-slate-100 border-slate-200 border-b-slate-300 text-slate-400 cursor-default'
                            : isSelectedThis
                            ? 'bg-indigo-50 border-indigo-500 border-b-indigo-600 text-indigo-900 ring-2 ring-indigo-300 cursor-grab'
                            : 'bg-slate-50 hover:bg-blue-50 border-slate-300 border-b-slate-400 hover:border-blue-400 hover:border-b-blue-500 text-slate-900 cursor-grab active:cursor-grabbing'
                        } ${isDraggingThis ? 'opacity-25' : 'opacity-100'}`}
                      >
                        <GripHorizontal size={13} className="text-slate-400 shrink-0" />
                        <span>{formatNumber(num)}</span>
                      </div>
                    );
                  })}

                  {availableTrayNumbers.length === 0 && (
                    <span className="text-xs font-medium text-slate-400">
                      Drop any bridge tile here to return it to the tray
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: CLEAN MINIMAL VICTORY SCREEN */}
        {stage === 'complete' && (
          <motion.div
            key="bridge-complete"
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
              Great! Sezy crossed all{' '}
              <span className="text-blue-600">{BRIDGE_LEVELS.length} Number Bridges</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 mb-8 max-w-md">
              You mastered every number pattern from{' '}
              <strong className="text-slate-900">(a)</strong> to{' '}
              <strong className="text-slate-900">({BRIDGE_LEVELS[BRIDGE_LEVELS.length - 1].letter})</strong>!
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={nextTopic}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Next: Number Express</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={handleReplayAll}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-sky-200 hover:border-sky-300 font-medium text-sm transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
                <span>Play Again</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING DRAG TILE OVERLAY (SMOOTH VIEWPORT-SPACE DRAG) */}
      {activeDrag && activeDrag.hasMoved && (
        <div
          style={{
            position: 'fixed',
            left: activeDrag.currentX,
            top: activeDrag.currentY,
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
          }}
          className="pointer-events-none px-4 py-2.5 rounded-xl border-2 border-blue-500 border-b-4 border-b-blue-600 bg-white text-blue-950 font-bold text-lg tabular-nums shadow-lg flex items-center gap-1.5"
        >
          <GripHorizontal size={14} className="text-blue-400" />
          <span>{formatNumber(activeDrag.value)}</span>
        </div>
      )}
    </div>
  );
};
