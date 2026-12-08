import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page14Stage = 'play' | 'complete';

interface PairLineSpec {
  option: string;
  start: number;
  mid: number;
  end: number;
  points: [number, number];
  correctTarget?: number;
}

interface RoundingQnaItem {
  id: '2a' | '2b' | '2c' | '3a' | '3b' | '3c';
  tag: string;
  promptPrefix: string;
  highlight: string;
  promptSuffix: string;
  options: string[];
  correctAnswer: string;
  successNote: string;
  pairLines?: PairLineSpec[];
}

const QNA_QUESTIONS: RoundingQnaItem[] = [
  {
    id: '2a',
    tag: 'Q2 (a)',
    promptPrefix: 'Which two numbers have the same ',
    highlight: 'nearest ten',
    promptSuffix: '?',
    options: ['42 and 44', '42 and 47', '34 and 38', '51 and 56'],
    correctAnswer: '42 and 44',
    successNote: 'Both 42 and 44 have 40 as their nearest ten!',
    pairLines: [
      { option: '42 and 44', start: 40, mid: 45, end: 50, points: [42, 44], correctTarget: 40 },
      { option: '42 and 47', start: 40, mid: 45, end: 50, points: [42, 47] },
      { option: '34 and 38', start: 30, mid: 35, end: 40, points: [34, 38] },
      { option: '51 and 56', start: 50, mid: 55, end: 60, points: [51, 56] },
    ],
  },
  {
    id: '2b',
    tag: 'Q2 (b)',
    promptPrefix: 'Which two numbers have the same ',
    highlight: 'nearest hundred',
    promptSuffix: '?',
    options: ['230 and 270', '315 and 342', '445 and 465', '620 and 680'],
    correctAnswer: '315 and 342',
    successNote: 'Both 315 and 342 have 300 as their nearest hundred!',
    pairLines: [
      { option: '230 and 270', start: 200, mid: 250, end: 300, points: [230, 270] },
      { option: '315 and 342', start: 300, mid: 350, end: 400, points: [315, 342], correctTarget: 300 },
      { option: '445 and 465', start: 400, mid: 450, end: 500, points: [445, 465] },
      { option: '620 and 680', start: 600, mid: 650, end: 700, points: [620, 680] },
    ],
  },
  {
    id: '2c',
    tag: 'Q2 (c)',
    promptPrefix: 'Which two numbers have the same ',
    highlight: 'nearest thousand',
    promptSuffix: '?',
    options: ['2,300 and 2,700', '4,400 and 4,600', '5,120 and 5,480', '7,250 and 7,890'],
    correctAnswer: '5,120 and 5,480',
    successNote: 'Both 5,120 and 5,480 have 5,000 as their nearest thousand!',
    pairLines: [
      { option: '2,300 and 2,700', start: 2000, mid: 2500, end: 3000, points: [2300, 2700] },
      { option: '4,400 and 4,600', start: 4000, mid: 4500, end: 5000, points: [4400, 4600] },
      { option: '5,120 and 5,480', start: 5000, mid: 5500, end: 6000, points: [5120, 5480], correctTarget: 5000 },
      { option: '7,250 and 7,890', start: 7000, mid: 7500, end: 8000, points: [7250, 7890] },
    ],
  },
  {
    id: '3a',
    tag: 'Q3 (a)',
    promptPrefix: 'Which number has the same ',
    highlight: 'nearest\u00A0ten and nearest\u00A0hundred',
    promptSuffix: '?',
    options: ['426', '438', '402', '463'],
    correctAnswer: '402',
    successNote: 'For 402, the nearest ten is 400 and the nearest hundred is also 400!',
  },
  {
    id: '3b',
    tag: 'Q3 (b)',
    promptPrefix: 'Which number has the same ',
    highlight: 'nearest\u00A0hundred and nearest\u00A0thousand',
    promptSuffix: '?',
    options: ['3,025', '3,140', '3,620', '4,310'],
    correctAnswer: '3,025',
    successNote: 'For 3,025, the nearest hundred is 3,000 and the nearest thousand is also 3,000!',
  },
  {
    id: '3c',
    tag: 'Q3 (c)',
    promptPrefix: 'Which number has the same ',
    highlight: 'nearest\u00A0ten, hundred and thousand',
    promptSuffix: '?',
    options: ['2,030', '2,104', '2,003', '2,498'],
    correctAnswer: '2,003',
    successNote: 'For 2,003, the nearest ten, hundred, and thousand are all 2,000!',
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

// Bare Number Line SVG (zero container boxes — just clean lines, ticks & numbers)
interface BareRulerProps {
  caption?: string;
  start: number;
  end: number;
  step: number;
  mid?: number;
  markers: Array<{
    value: number;
    label: string;
    optKey: string;
    labelOffsetY?: number;
  }>;
  hoveredOpt: string | null;
  solved: boolean;
  correctOpt: string;
}

const BareNumberLine: React.FC<BareRulerProps> = ({
  caption,
  start,
  end,
  step,
  mid,
  markers,
  hoveredOpt,
  solved,
  correctOpt,
}) => {
  const leftX = 36;
  const rightX = 444;
  const span = rightX - leftX;
  const lineY = 58;
  const toX = (val: number) => leftX + ((val - start) / (end - start)) * span;

  const ticks: number[] = [];
  for (let v = start; v <= end; v += step) {
    ticks.push(v);
  }

  return (
    <div className="w-full">
      {caption && (
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 pl-2">
          {caption}
        </div>
      )}
      <svg viewBox="0 0 480 98" className="w-full h-auto overflow-visible">
        {/* Horizontal axis line */}
        <line
          x1={leftX - 8}
          y1={lineY}
          x2={rightX + 8}
          y2={lineY}
          stroke="#475569"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Ticks & benchmark labels below line */}
        {ticks.map((v) => {
          const x = toX(v);
          const isEnd = v === start || v === end;
          const isMid = mid !== undefined && v === mid;
          const isMain = isEnd || isMid;

          return (
            <g key={v}>
              <line
                x1={x}
                y1={lineY - (isMain ? 7 : 4)}
                x2={x}
                y2={lineY + (isMain ? 10 : 6)}
                stroke={isMid ? '#94A3B8' : isEnd ? '#1E293B' : '#94A3B8'}
                strokeWidth={isMain ? '2' : '1.4'}
                strokeDasharray={isMid ? '3 2' : undefined}
              />
              {isMain && (
                <text
                  x={x}
                  y={lineY + 26}
                  textAnchor="middle"
                  fontSize={isEnd ? '13' : '11.5'}
                  fontWeight={isEnd ? '800' : '600'}
                  fill={isEnd ? '#0F172A' : '#64748B'}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmt(v)}
                </text>
              )}
            </g>
          );
        })}

        {/* Option Dots & Number Labels Above Line */}
        {markers.map((m) => {
          const x = toX(m.value);
          const isCorrect = m.optKey === correctOpt;
          const isHovered = hoveredOpt === m.optKey;
          const dotColor =
            solved && isCorrect
              ? '#059669'
              : isHovered
              ? '#2563EB'
              : solved
              ? '#CBD5E1'
              : '#1D4ED8';
          const textColor =
            solved && isCorrect
              ? '#065F46'
              : isHovered
              ? '#1D4ED8'
              : solved
              ? '#94A3B8'
              : '#1E293B';
          const dy = m.labelOffsetY ?? 0;

          return (
            <g key={`${m.optKey}-${m.value}`}>
              <line
                x1={x}
                y1={lineY}
                x2={x}
                y2={lineY - 14 + dy}
                stroke={dotColor}
                strokeWidth={isHovered || (solved && isCorrect) ? '2' : '1.4'}
              />
              <circle
                cx={x}
                cy={lineY}
                r={isHovered || (solved && isCorrect) ? 6.5 : 5}
                fill={dotColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={x}
                y={lineY - 20 + dy}
                textAnchor="middle"
                fontSize={isHovered || (solved && isCorrect) ? '14' : '12.5'}
                fontWeight="800"
                fill={textColor}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// Left-column bare visualization tailored to each question (NO boxes/borders)
const LeftNumberLineViz: React.FC<{
  item: RoundingQnaItem;
  hoveredOpt: string | null;
  solved: boolean;
}> = ({ item, hoveredOpt, solved }) => {
  // Q2(a), Q2(b), Q2(c): 4 stacked bare number lines showing each pair's positions around the halfway mark
  if (item.pairLines) {
    return (
      <div className="w-full flex flex-col gap-1.5 py-2">
        {item.pairLines.map((line) => (
          <BareNumberLine
            key={line.option}
            start={line.start}
            end={line.end}
            step={(line.end - line.start) / 10}
            mid={line.mid}
            markers={[
              { value: line.points[0], label: fmt(line.points[0]), optKey: line.option },
              { value: line.points[1], label: fmt(line.points[1]), optKey: line.option },
            ]}
            hoveredOpt={hoveredOpt}
            solved={solved}
            correctOpt={item.correctAnswer}
          />
        ))}
      </div>
    );
  }

  // Q3(a): Nearest ten AND nearest hundred (400..500 with every 10 ticked)
  if (item.id === '3a') {
    return (
      <div className="w-full flex flex-col gap-5 py-2">
        <BareNumberLine
          caption="Between 400 and 500 (tens ticked)"
          start={400}
          end={500}
          step={10}
          mid={450}
          markers={[
            { value: 402, label: '402', optKey: '402' },
            { value: 426, label: '426', optKey: '426', labelOffsetY: -12 },
            { value: 438, label: '438', optKey: '438' },
            { value: 463, label: '463', optKey: '463' },
          ]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
        <BareNumberLine
          caption="Zoom in on 400 to 410 (nearest ten check)"
          start={400}
          end={410}
          step={1}
          mid={405}
          markers={[{ value: 402, label: '402', optKey: '402' }]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
      </div>
    );
  }

  // Q3(b): Nearest hundred AND nearest thousand (3,000..4,000 & 4,000..5,000)
  if (item.id === '3b') {
    return (
      <div className="w-full flex flex-col gap-5 py-2">
        <BareNumberLine
          caption="From 3,000 to 4,000 (hundreds ticked)"
          start={3000}
          end={4000}
          step={100}
          mid={3500}
          markers={[
            { value: 3025, label: '3,025', optKey: '3,025' },
            { value: 3140, label: '3,140', optKey: '3,140', labelOffsetY: -14 },
            { value: 3620, label: '3,620', optKey: '3,620' },
          ]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
        <BareNumberLine
          caption="From 4,000 to 5,000 (hundreds ticked)"
          start={4000}
          end={5000}
          step={100}
          mid={4500}
          markers={[{ value: 4310, label: '4,310', optKey: '4,310' }]}
          hoveredOpt={hoveredOpt}
          solved={solved}
          correctOpt={item.correctAnswer}
        />
      </div>
    );
  }

  // Q3(c): Nearest ten, hundred AND thousand (2,000..3,000 + zoomed 2,000..2,100)
  return (
    <div className="w-full flex flex-col gap-5 py-2">
      <BareNumberLine
        caption="Thousands & Hundreds (2,000 to 3,000)"
        start={2000}
        end={3000}
        step={100}
        mid={2500}
        markers={[
          { value: 2003, label: '2,003', optKey: '2,003', labelOffsetY: -14 },
          { value: 2030, label: '2,030', optKey: '2,030', labelOffsetY: 2 },
          { value: 2104, label: '2,104', optKey: '2,104', labelOffsetY: -14 },
          { value: 2498, label: '2,498', optKey: '2,498' },
        ]}
        hoveredOpt={hoveredOpt}
        solved={solved}
        correctOpt={item.correctAnswer}
      />
      <BareNumberLine
        caption="Zoomed Tens Scale (2,000 to 2,050)"
        start={2000}
        end={2050}
        step={5}
        mid={2025}
        markers={[
          { value: 2003, label: '2,003', optKey: '2,003' },
          { value: 2030, label: '2,030', optKey: '2,030' },
        ]}
        hoveredOpt={hoveredOpt}
        solved={solved}
        correctOpt={item.correctAnswer}
      />
    </div>
  );
};

export const Page14: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page14Stage>('play');
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [solved, setSolved] = useState<boolean>(false);
  const [wrongOpt, setWrongOpt] = useState<string | null>(null);
  const [hoveredOpt, setHoveredOpt] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const currentQ = QNA_QUESTIONS[questionIdx];
  const isLast = questionIdx === QNA_QUESTIONS.length - 1;

  useEffect(() => {
    setMascotVisible(stage === 'play');
    stopTimer();
    if (stage === 'play') {
      setMascot('curious');
    }
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  // Teacher Mode "Reveal Answers" support
  useEffect(() => {
    if (revealAnswers && stage === 'play') {
      setSolved(true);
      setWrongOpt(null);
      setMascot('dance');
    }
  }, [revealAnswers, stage, setMascot]);

  const handleOptionPick = (opt: string) => {
    if (solved) return;

    if (opt === currentQ.correctAnswer) {
      setSolved(true);
      setWrongOpt(null);
      setMascot('dance');
      if (isLast) {
        markCompleted('page-14');
      }
    } else {
      setWrongOpt(opt);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setWrongOpt(null);
      }, 1400);
    }
  };

  const handleNext = () => {
    if (isLast) {
      markCompleted('page-14');
      setStage('complete');
    } else {
      setQuestionIdx((i) => i + 1);
      setSolved(false);
      setWrongOpt(null);
      setHoveredOpt(null);
      setMascot('curious');
    }
  };

  const handleRestart = () => {
    setQuestionIdx(0);
    setSolved(false);
    setWrongOpt(null);
    setHoveredOpt(null);
    setStage('play');
    setMascot('curious');
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'play' && solved) {
        handleNext();
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        if (questionIdx > 0) {
          setQuestionIdx((i) => i - 1);
          setSolved(false);
          setWrongOpt(null);
          setHoveredOpt(null);
          setMascot('curious');
        } else {
          prevTopic();
        }
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-4 sm:px-8 py-6 ${
        (stage === 'play' && solved) || stage === 'complete' ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <AnimatePresence mode="wait">
        {stage === 'play' && (
          <motion.div
            key={`p14-qna-${currentQ.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12 items-center"
          >
            {/* LEFT SIDE: BARE NUMBER LINE VISUALIZATION (NO BOX/BORDER) */}
            <div className="w-full flex flex-col items-start">
              <LeftNumberLineViz item={currentQ} hoveredOpt={hoveredOpt} solved={solved} />
            </div>

            {/* RIGHT SIDE: QUESTION & OPTIONS */}
            <div className="w-full flex flex-col items-center lg:items-start text-center lg:text-left">
              {/* Question Progress Pill */}
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  {currentQ.tag}
                </span>
                <span className="text-xs font-semibold text-gray-500 tabular-nums">
                  Question {questionIdx + 1} of {QNA_QUESTIONS.length}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight leading-snug mb-2 text-balance">
                {currentQ.promptPrefix}
                <span
                  className={`text-blue-600 ${
                    currentQ.highlight.length <= 20 ? 'whitespace-nowrap' : ''
                  }`}
                >
                  {currentQ.highlight}
                </span>
                {currentQ.promptSuffix}
              </h1>
              <p className="text-sm text-gray-500 mb-6">
                Check the number line on the left and tap the right answer.
              </p>

              <div
                data-no-tap="true"
                onClick={(e) => {
                  if (!solved) e.stopPropagation();
                }}
                className={`w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 ${
                  solved ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {currentQ.options.map((opt) => {
                  const isCorrect = opt === currentQ.correctAnswer;
                  const isWrong = wrongOpt === opt;

                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      disabled={solved}
                      onMouseEnter={() => setHoveredOpt(opt)}
                      onMouseLeave={() => setHoveredOpt(null)}
                      onClick={(e) => {
                        if (!solved) {
                          e.stopPropagation();
                          handleOptionPick(opt);
                        }
                      }}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`px-4 py-3.5 rounded-2xl border-2 text-lg sm:text-xl font-bold tabular-nums transition-colors ${
                        solved && isCorrect
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                          : solved
                          ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-default'
                          : 'bg-white hover:bg-blue-50 border-gray-200 hover:border-blue-400 text-gray-900 cursor-pointer'
                      }`}
                    >
                      {opt}
                    </motion.button>
                  );
                })}
              </div>

              <div className="min-h-[60px] w-full flex flex-col items-center lg:items-start justify-center gap-3">
                <AnimatePresence mode="wait">
                  {wrongOpt && !solved && (
                    <motion.div
                      key="p14-wrong"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="alert"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
                    >
                      <XCircle size={17} className="shrink-0" />
                      <span>Wrong answer, try again!</span>
                    </motion.div>
                  )}

                  {solved && (
                    <motion.div
                      key="p14-solved"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="status"
                      className="w-full flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                        <span>{currentQ.successNote}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNext();
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        <span>{isLast ? 'Finish' : 'Next'}</span>
                        <ArrowRight size={16} />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {stage === 'complete' && (
          <motion.div
            key="p14-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={128} height={136} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-tight mb-2">
              All <span className="text-emerald-600 whitespace-nowrap">6 Questions</span> Solved!
            </h1>

            <p className="text-sm sm:text-base text-gray-600 mb-6">
              You mastered rounding pairs and numbers across tens, hundreds, and thousands.
            </p>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6 text-left">
              {QNA_QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="text-[11px] font-bold text-blue-600">{q.tag}</span>
                    <div className="text-xs text-gray-600 capitalize">{q.highlight}</div>
                  </div>
                  <span className="text-base font-extrabold text-emerald-700 tabular-nums shrink-0">
                    {q.correctAnswer}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-900 border border-gray-200 hover:border-gray-300 font-semibold text-sm transition-colors cursor-pointer"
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
