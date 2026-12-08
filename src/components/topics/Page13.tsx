import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Circle,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page13Stage = 'intro' | 'play' | 'complete';

const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

interface RoundingView {
  low: number;
  mid: number;
  high: number;
  result: number;
  startPct: number;
  endPct: number;
  decidingLabel: string;
}

interface CandidateNumber {
  num: number;
  isCorrect: boolean;
  vijay: RoundingView;
  suma: RoundingView;
}

const fmt = (n: number) => n.toLocaleString('en-IN');

const buildRoundingView = (num: number, step: 100 | 1000): RoundingView => {
  const low = Math.floor(num / step) * step;
  const high = low + step;
  const mid = low + step / 2;
  const digits = String(num).padStart(4, '0').split('').map(Number);
  const decidingDigit = step === 100 ? digits[2] : digits[1];
  const decidingPlace = step === 100 ? 'Tens' : 'Hundreds';
  const roundUp = decidingDigit >= 5;
  const result = roundUp ? high : low;
  const startPct = ((num - low) / step) * 100;
  const endPct = roundUp ? 100 : 0;

  return {
    low,
    mid,
    high,
    result,
    startPct,
    endPct,
    decidingLabel: `${decidingPlace} digit is ${decidingDigit} (${roundUp ? '≥ 5 → UP' : '< 5 → DOWN'})`,
  };
};

const CANDIDATE_NUMS = [7126, 7835, 7030, 6999] as const;

const CANDIDATES: CandidateNumber[] = CANDIDATE_NUMS.map((num) => {
  const vijay = buildRoundingView(num, 100);
  const suma = buildRoundingView(num, 1000);
  return {
    num,
    isCorrect: vijay.result === suma.result,
    vijay,
    suma,
  };
});

// Large, vibrant Side-by-Side Rounding Card for Vijay or Suma
interface RoundingPanelProps {
  person: string;
  roleLabel: string;
  pronoun: 'he' | 'she';
  accent: 'blue' | 'indigo';
  num: number;
  view: RoundingView;
  revealed: boolean;
  onReveal: () => void;
}

const RoundingVisualCard: React.FC<RoundingPanelProps> = ({
  person,
  roleLabel,
  pronoun,
  accent,
  num,
  view,
  revealed,
  onReveal,
}) => {
  const isBlue = accent === 'blue';
  const mainHex = isBlue ? '#2563EB' : '#4F46E5';
  const softBg = isBlue ? 'bg-blue-50/70 border-blue-200' : 'bg-indigo-50/70 border-indigo-200';
  const pillStyle = isBlue
    ? 'bg-blue-600 text-white'
    : 'bg-indigo-600 text-white';

  // Rich SVG coordinates inside 440x124
  const leftX = 44;
  const rightX = 396;
  const span = rightX - leftX;
  const lineY = 74;
  const startX = leftX + (view.startPct / 100) * span;
  const endX = leftX + (view.endPct / 100) * span;
  const midX = (leftX + rightX) / 2;
  const arcCtrlX = (startX + endX) / 2;
  const arcCtrlY = lineY - 46;

  return (
    <div
      data-no-tap="true"
      className={`rounded-3xl border-2 bg-white shadow-xs p-5 flex flex-col justify-between h-full ${
        revealed
          ? isBlue
            ? 'border-blue-300'
            : 'border-indigo-300'
          : 'border-slate-200'
      }`}
    >
      {/* Top Identity & Explicit Question Sentence */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold tracking-wide ${pillStyle}`}>
            {person} · {roleLabel}
          </span>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {view.decidingLabel}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 leading-snug tabular-nums">
          If {person} rounds{' '}
          <span className={isBlue ? 'text-blue-600' : 'text-indigo-600'}>{fmt(num)}</span> to the{' '}
          {roleLabel.toLowerCase()}, what will {pronoun} get?
        </h3>
      </div>

      {/* Big Clear Number Line SVG */}
      <div className={`my-3 rounded-2xl border px-3 py-2 ${softBg}`}>
        <svg viewBox="0 0 440 122" className="w-full h-auto overflow-visible">
          {/* Axis track */}
          <line
            x1={leftX}
            y1={lineY}
            x2={rightX}
            y2={lineY}
            stroke="#CBD5E1"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Halfway dashed tick */}
          <line
            x1={midX}
            y1={lineY - 12}
            x2={midX}
            y2={lineY + 14}
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
          <text
            x={midX}
            y={lineY + 32}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#B45309"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            Half: {fmt(view.mid)}
          </text>

          {/* Left endpoint */}
          <circle
            cx={leftX}
            cy={lineY}
            r={revealed && view.result === view.low ? 6.5 : 5}
            fill={revealed && view.result === view.low ? mainHex : '#94A3B8'}
          />
          <text
            x={leftX}
            y={lineY + 32}
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fill={revealed && view.result === view.low ? mainHex : '#334155'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(view.low)}
          </text>

          {/* Right endpoint */}
          <circle
            cx={rightX}
            cy={lineY}
            r={revealed && view.result === view.high ? 6.5 : 5}
            fill={revealed && view.result === view.high ? mainHex : '#94A3B8'}
          />
          <text
            x={rightX}
            y={lineY + 32}
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fill={revealed && view.result === view.high ? mainHex : '#334155'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(view.high)}
          </text>

          {/* Animated Jump Arc once '?' box is tapped */}
          {revealed && (
            <motion.path
              key={`arc-${num}-${person}`}
              d={`M ${startX} ${lineY - 6} Q ${arcCtrlX} ${arcCtrlY} ${endX} ${lineY - 8}`}
              fill="none"
              stroke={mainHex}
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
          )}

          {/* Starting Number Pin + Pill */}
          <circle cx={startX} cy={lineY} r="7.5" fill={mainHex} stroke="#FFFFFF" strokeWidth="2.5" />
          <rect
            x={Math.min(Math.max(startX - 31, 6), 440 - 68)}
            y={lineY - 46}
            width="62"
            height="25"
            rx="12.5"
            fill="#FFFFFF"
            stroke={mainHex}
            strokeWidth="2"
          />
          <text
            x={Math.min(Math.max(startX, 37), 440 - 37)}
            y={lineY - 29}
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="800"
            fill={mainHex}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(num)}
          </text>
        </svg>
      </div>

      {/* Bottom Interactive '?' Box */}
      <button
        type="button"
        onClick={onReveal}
        className={`w-full h-14 rounded-2xl border-2 flex items-center justify-center gap-3 transition-all tabular-nums ${
          revealed
            ? isBlue
              ? 'bg-blue-50 border-blue-400 text-blue-800 cursor-default'
              : 'bg-indigo-50 border-indigo-400 text-indigo-800 cursor-default'
            : 'bg-amber-50 hover:bg-amber-100 border-dashed border-amber-500 text-amber-800 cursor-pointer shadow-xs active:scale-[0.98]'
        }`}
      >
        {revealed ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-2 text-2xl font-black"
          >
            <span>{person}&apos;s Answer:</span>
            <span>{fmt(view.result)}</span>
          </motion.div>
        ) : (
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <span className="w-8 h-8 rounded-xl bg-amber-400 text-white flex items-center justify-center text-xl font-black">
              ?
            </span>
            <span>Tap to reveal {person}&apos;s answer</span>
          </div>
        )}
      </button>
    </div>
  );
};

export const Page13: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page13Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [vijayRevealed, setVijayRevealed] = useState<Record<number, boolean>>({});
  const [sumaRevealed, setSumaRevealed] = useState<Record<number, boolean>>({});
  const [verdictMap, setVerdictMap] = useState<Record<number, 'same' | 'different'>>({});
  const [wrongVerdict, setWrongVerdict] = useState<string | null>(null);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const wrongTimerRef = useRef<number | null>(null);

  const current = CANDIDATES[activeIdx];
  const isVijayOpen = !!vijayRevealed[current.num];
  const isSumaOpen = !!sumaRevealed[current.num];
  const bothOpen = isVijayOpen && isSumaOpen;
  const verdict = verdictMap[current.num] ?? null;
  const allChecked = CANDIDATES.every((c) => verdictMap[c.num] !== undefined);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      setBoardScale(Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.18));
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

  // Teacher "Reveal Answers" support
  useEffect(() => {
    if (!revealAnswers || stage !== 'play') return;
    setVijayRevealed((prev) => ({ ...prev, [current.num]: true }));
    setSumaRevealed((prev) => ({ ...prev, [current.num]: true }));
    setVerdictMap((prev) => ({
      ...prev,
      [current.num]: current.isCorrect ? 'same' : 'different',
    }));
    setWrongVerdict(null);
  }, [revealAnswers, stage, current]);

  useEffect(() => {
    if (allChecked) {
      markCompleted('page-13');
    }
  }, [allChecked, markCompleted]);

  const handleVerdictPick = (pick: 'same' | 'different') => {
    if (!bothOpen || verdict !== null) return;
    const expected = current.isCorrect ? 'same' : 'different';

    if (pick === expected) {
      setWrongVerdict(null);
      setVerdictMap((prev) => ({ ...prev, [current.num]: expected }));
    } else {
      setWrongVerdict(
        current.isCorrect
          ? `Look! Both got ${fmt(current.vijay.result)} — tap "Same — Circle It!"`
          : `Look closely: ${fmt(current.vijay.result)} ≠ ${fmt(
              current.suma.result
            )}. They are DIFFERENT!`
      );
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongVerdict(null), 2600);
    }
  };

  const handleNextCandidate = () => {
    setWrongVerdict(null);
    setShowClue(false);
    setShowAnswer(false);
    if (activeIdx < CANDIDATES.length - 1) {
      setActiveIdx((i) => i + 1);
    } else {
      markCompleted('page-13');
      setStage('complete');
    }
  };

  const handleReset = () => {
    setActiveIdx(0);
    setVijayRevealed({});
    setSumaRevealed({});
    setVerdictMap({});
    setWrongVerdict(null);
    setShowClue(false);
    setShowAnswer(false);
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('play');
      } else if (stage === 'play' && verdict !== null) {
        handleNextCandidate();
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        if (activeIdx > 0) {
          setActiveIdx((i) => i - 1);
          setWrongVerdict(null);
        } else {
          setStage('intro');
        }
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  const sezyMood: MascotMood =
    verdict === 'same'
      ? 'dance'
      : verdict === 'different' || wrongVerdict
      ? 'sad'
      : bothOpen
      ? 'happy'
      : 'curious';

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden px-4"
    >
      <AnimatePresence mode="wait">
        {/* ================= STAGE 1: BIG FULL-SCREEN QUESTION INTRO ================= */}
        {stage === 'intro' && (
          <motion.div
            key="p13-intro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-4xl mx-auto my-auto flex flex-col items-center text-center px-6"
          >
            <div className="mb-3">
              <Mascot3D mood="wave" width={128} height={136} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-snug mb-5 text-balance">
              <span className="text-blue-600">Vijay</span> rounds to the{' '}
              <span className="text-blue-600 whitespace-nowrap">nearest 100</span>.{' '}
              <span className="text-indigo-600">Suma</span> rounds the same number to the{' '}
              <span className="text-indigo-600 whitespace-nowrap">nearest 1,000</span> — and both get the{' '}
              <span className="text-emerald-600 whitespace-nowrap">same result</span>!
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-slate-600 mb-5">
              Which of these numbers could they have used?
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
              {CANDIDATE_NUMS.map((num) => (
                <span
                  key={num}
                  className="px-6 py-3 rounded-2xl bg-white border-2 border-slate-200 text-2xl sm:text-3xl font-black text-slate-900 tabular-nums shadow-xs"
                >
                  {fmt(num)}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStage('play')}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg transition-colors cursor-pointer shadow-sm"
            >
              <Play size={19} />
              <span>Let&apos;s Check 1 by 1</span>
            </button>
          </motion.div>
        )}

        {/* ================= STAGE 2: FULL-SCREEN SCALED 1040x590 COMPARISON STAGE ================= */}
        {stage === 'play' && (
          <motion.div
            key={`p13-play-${current.num}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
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
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3"
            >
              {/* TOP HUD + SINGLE FEATURED NUMBER */}
              <div className="flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      activeIdx > 0 ? setActiveIdx((i) => i - 1) : setStage('intro')
                    }
                    className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-blue-50 border border-blue-200 text-blue-700">
                    Number {activeIdx + 1} of {CANDIDATES.length}
                  </span>
                </div>

                {/* BIG CENTERED CURRENT NUMBER BADGE */}
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-500">Testing Number:</span>
                  <div
                    className={`relative px-6 py-1.5 rounded-2xl border-2 transition-colors ${
                      verdict === 'same'
                        ? 'bg-emerald-50 border-emerald-400'
                        : verdict === 'different'
                        ? 'bg-rose-50 border-rose-200'
                        : 'bg-white border-blue-300 shadow-xs'
                    }`}
                  >
                    {verdict === 'same' && (
                      <svg
                        viewBox="0 0 130 48"
                        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                      >
                        <motion.ellipse
                          cx="65"
                          cy="24"
                          rx="60"
                          ry="21"
                          fill="none"
                          stroke="#059669"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: 0.45 }}
                        />
                      </svg>
                    )}
                    <span
                      className={`text-3xl font-black tabular-nums ${
                        verdict === 'same'
                          ? 'text-emerald-800'
                          : verdict === 'different'
                          ? 'text-rose-700 line-through decoration-2'
                          : 'text-slate-900'
                      }`}
                    >
                      {fmt(current.num)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClue((v) => !v);
                      setShowAnswer(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      showClue
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Lightbulb size={14} className="text-amber-500" />
                    <span>Clue</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer((v) => !v);
                      setShowClue(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      showAnswer
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Eye size={14} className="text-emerald-600" />
                    <span>Answer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>

                  {showClue && (
                    <div className="absolute top-12 right-0 z-40 w-[390px] px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold shadow-md text-right">
                      Tap both <strong>?</strong> boxes below to see Vijay&apos;s nearest 100 and
                      Suma&apos;s nearest 1,000, then check if they match!
                    </div>
                  )}

                  {showAnswer && (
                    <div className="absolute top-12 right-0 z-40 w-[390px] px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-bold shadow-md text-right tabular-nums">
                      7,030 and 6,999 give 7,000 for BOTH! (7,126 and 7,835 give different answers.)
                    </div>
                  )}
                </div>
              </div>

              {/* MAIN 2-COLUMN SIDE-BY-SIDE VISUAL ROUNDING CARDS */}
              <div className="flex-1 grid grid-cols-2 gap-6 my-3 min-h-0">
                <RoundingVisualCard
                  person="Vijay"
                  roleLabel="Nearest 100"
                  pronoun="he"
                  accent="blue"
                  num={current.num}
                  view={current.vijay}
                  revealed={isVijayOpen}
                  onReveal={() => setVijayRevealed((prev) => ({ ...prev, [current.num]: true }))}
                />

                <RoundingVisualCard
                  person="Suma"
                  roleLabel="Nearest 1,000"
                  pronoun="she"
                  accent="indigo"
                  num={current.num}
                  view={current.suma}
                  revealed={isSumaOpen}
                  onReveal={() => setSumaRevealed((prev) => ({ ...prev, [current.num]: true }))}
                />
              </div>

              {/* BOTTOM COMPARISON & VERDICT DOCK */}
              <div
                data-no-tap="true"
                className={`shrink-0 rounded-2xl border-2 px-5 py-3 flex items-center justify-between gap-4 min-h-[82px] shadow-xs transition-colors ${
                  verdict === 'same'
                    ? 'bg-emerald-50 border-emerald-300'
                    : verdict === 'different'
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Mascot3D mood={sezyMood} width={52} height={56} />
                  {wrongVerdict ? (
                    <p className="text-sm font-bold text-amber-900 tabular-nums">{wrongVerdict}</p>
                  ) : verdict === 'same' ? (
                    <div className="flex items-center gap-2 text-base font-extrabold text-emerald-900 tabular-nums">
                      <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                      <span>
                        Same Result! Both Vijay &amp; Suma got {fmt(current.vijay.result)} —{' '}
                        {fmt(current.num)} is circled!
                      </span>
                    </div>
                  ) : verdict === 'different' ? (
                    <div className="flex items-center gap-2 text-base font-extrabold text-rose-900 tabular-nums">
                      <XCircle size={20} className="text-rose-600 shrink-0" />
                      <span>
                        Different Result! Vijay got {fmt(current.vijay.result)} ≠ Suma got{' '}
                        {fmt(current.suma.result)} — NOT {fmt(current.num)}!
                      </span>
                    </div>
                  ) : bothOpen ? (
                    <p className="text-base font-bold text-slate-800 tabular-nums">
                      Vijay got <span className="text-blue-700">{fmt(current.vijay.result)}</span>{' '}
                      and Suma got{' '}
                      <span className="text-indigo-700">{fmt(current.suma.result)}</span> — are
                      they the same?
                    </p>
                  ) : (
                    <p className="text-base font-semibold text-slate-600 tabular-nums">
                      Tap both <strong className="text-amber-600">?</strong> boxes above to see what
                      happens to <strong className="text-slate-900">{fmt(current.num)}</strong>!
                    </p>
                  )}
                </div>

                {/* Right Action Buttons */}
                <div className="flex items-center gap-3 shrink-0">
                  {bothOpen && verdict === null && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleVerdictPick('same')}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 border-2 border-slate-300 hover:border-emerald-400 text-slate-800 hover:text-emerald-800 text-sm font-bold cursor-pointer transition-colors"
                      >
                        <Circle size={15} />
                        <span>Same — Circle It!</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleVerdictPick('different')}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white hover:bg-rose-50 border-2 border-slate-300 hover:border-rose-400 text-slate-800 hover:text-rose-700 text-sm font-bold cursor-pointer transition-colors"
                      >
                        <XCircle size={15} />
                        <span>Different Results</span>
                      </button>
                    </>
                  )}

                  {verdict !== null && (
                    <button
                      type="button"
                      onClick={handleNextCandidate}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer shadow-xs"
                    >
                      <span>
                        {activeIdx < CANDIDATES.length - 1
                          ? `Next: ${fmt(CANDIDATES[activeIdx + 1].num)}`
                          : 'See Final Result'}
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ================= STAGE 3: SUMMARY ================= */}
        {stage === 'complete' && (
          <motion.div
            key="p13-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto my-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={128} height={136} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-2">
              You Found <span className="text-emerald-600">Both Numbers</span>!
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mb-5 max-w-md tabular-nums">
              For <strong className="text-slate-900 whitespace-nowrap">7,030</strong> and{' '}
              <strong className="text-slate-900 whitespace-nowrap">6,999</strong>, both Vijay (<span className="whitespace-nowrap">nearest 100</span>) and Suma
              (<span className="whitespace-nowrap">nearest 1,000</span>) get <strong className="text-emerald-700 whitespace-nowrap">7,000</strong>.
            </p>

            <div className="w-full grid grid-cols-2 gap-3 mb-6">
              {CANDIDATES.map((c) => (
                <div
                  key={c.num}
                  className={`rounded-xl border p-3.5 text-left ${
                    c.isCorrect
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-white border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                      {fmt(c.num)}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        c.isCorrect
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {c.isCorrect ? 'Match' : 'Different'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    Vijay: <strong>{fmt(c.vijay.result)}</strong> · Suma:{' '}
                    <strong>{fmt(c.suma.result)}</strong>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                handleReset();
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
